using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Patients;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Patients;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class PatientsService(
    IRepository<Patient> patients,
    IRepository<AppUser> users,
    IRepository<RefreshToken> refreshTokens,
    IRepository<Appointment> appointments,
    IRepository<DialysisPlan> plans,
    IPatientRecordsReader records,
    IInfectionStatusChangeHandler infectionStatusChanged,
    IUnitOfWork unitOfWork,
    IPasswordHasher passwordHasher,
    ICurrentUserService currentUser,
    IAuditService audit,
    IPatientMapper patientMapper,
    IUserMapper userMapper,
    IOptions<AuthSettings> authOptions) : IPatientsService
{
    private const string PhoneError = "A valid Egyptian mobile phone is required.";
    private const string VascularAccessError = "Vascular access must be AVF, AVG or CVC.";
    private const string InfectionStatusError = "Infection status must be unknown, none, HBV or HCV.";
    private const int ChartSectionLimit = 50;

    private static readonly Func<IQueryable<Patient>, IIncludableQueryable<Patient, object>> WithUser =
        q => q.Include(p => p.User);

    // ------------------------------------------------------------------ register

    public async Task<PatientResponse> RegisterAsync(CreatePatientRequest request, CancellationToken ct = default) =>
        await RegisterCoreAsync(request, async () => await GetCurrentUserIdAsync(ct), source: null, ct);

    /// <summary>
    /// Registration from an inbound HL7 ADT^A04 (HL7-02): same rules, no signed-in user, so the audit row has no
    /// actor and records the source and the message control ID.
    /// </summary>
    public async Task<PatientResponse> RegisterFromHl7Async(CreatePatientRequest request, string messageControlId,
        CancellationToken ct = default) =>
        await RegisterCoreAsync(request, () => Task.FromResult<int?>(null), source: messageControlId, ct);

    private async Task<PatientResponse> RegisterCoreAsync(CreatePatientRequest request, Func<Task<int?>> actor,
        string? source, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();

        if (!NationalId.TryParse(request.NationalId, CairoToday(), out var nationalId, out var idError))
            errors["national_id"] = [idError];

        var fullName = request.FullName?.Trim() ?? string.Empty;
        if (fullName.Length == 0) errors["full_name"] = ["Full name is required."];

        if (!PhoneNumber.TryNormalize(request.Phone, out var phone))
            errors["phone"] = [PhoneError];

        VascularAccess? access = null;
        if (!string.IsNullOrWhiteSpace(request.VascularAccess))
        {
            if (patientMapper.TryParseVascularAccess(request.VascularAccess, out var parsed)) access = parsed;
            else errors["vascular_access"] = [VascularAccessError];
        }

        if (errors.Count > 0) throw new ValidationException(errors);

        var nid = nationalId!;
        if (await patients.ExistByAsync(p => p.NationalId == nid.Value, ct))
            throw new ConflictException("A patient with this national ID already exists.");
        if (await users.ExistByAsync(u => u.Phone == phone, ct))
            throw new ConflictException("A user with this phone already exists.");

        var actorId = await actor();

        var patient = new Patient
        {
            NationalId = nid.Value,
            FullName = fullName,
            DateOfBirth = nid.DateOfBirth,                 // derived, never taken from the request
            Gender = nid.Gender,
            VascularAccess = access,
            InfectionStatus = InfectionStatus.Unknown,     // only a doctor sets it later
            InsuranceProvider = NullIfBlank(request.InsuranceProvider)
        };
        var user = new AppUser
        {
            Phone = phone,
            HashedPassword = passwordHasher.Hash(authOptions.Value.DefaultPassword),
            MustChangePassword = true,
            Role = Role.Patient,
            IsActive = true,
            Patient = patient
        };

        // login + patient row in one transaction; the audit row needs the generated id
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await users.AddAsync(user, ct);
            await unitOfWork.SaveChangesAsync(ct);
            await audit.LogAsync(actorId, "patient_create", "patient", patient.Id,
                source is null
                    ? (object)new { user_id = user.Guid }
                    : new { user_id = user.Guid, source = "hl7", message_control_id = source }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        patient.User = user;
        return patientMapper.ToResponse(patient);
    }

    // ------------------------------------------------------------------ search / read

    public async Task<PagedResult<PatientResponse>> SearchAsync(PatientListQuery query, CancellationToken ct = default)
    {
        var term = string.IsNullOrWhiteSpace(query.Q) ? null : query.Q.Trim();

        string? nationalId = null, phone = null, namePattern = null;
        if (term is not null)
        {
            if (term.Length == 14 && term.All(char.IsDigit))
                nationalId = new string(term.Select(c => (char)('0' + (int)char.GetNumericValue(c))).ToArray());
            if (PhoneNumber.TryNormalize(term, out var p)) phone = p;

            var normalized = NameSearch.Normalize(term);
            if (normalized.Length > 0) namePattern = NameSearch.ToContainsPattern(normalized);
        }

        var (items, total) = await patients.GetPageAsync(
            p => term == null
                 || (nationalId != null && p.NationalId == nationalId)
                 || (phone != null && p.User.Phone == phone)
                 || (namePattern != null && EF.Functions.Like(NameSearch.Normalize(p.FullName), namePattern, "\\")),
            q => q.OrderByDescending(p => p.Id),
            query.Page, query.PageSize, WithUser, ct);

        return new PagedResult<PatientResponse>(items.Select(patientMapper.ToResponse).ToList(), total);
    }

    public async Task<PatientResponse> GetAsync(Guid userId, CancellationToken ct = default) =>
        patientMapper.ToResponse(await FindVisiblePatientAsync(userId, ct));

    // ------------------------------------------------------------------ patch

    public async Task<PatchPatientResponse> PatchAsync(Guid userId, PatchPatientRequest request, CancellationToken ct = default)
    {
        var immutable = new Dictionary<string, string[]>();
        if (request.NationalId is not null) immutable["national_id"] = ["National ID cannot be changed."];
        if (request.DateOfBirth is not null) immutable["date_of_birth"] = ["Date of birth cannot be changed."];
        if (request.Gender is not null) immutable["gender"] = ["Gender cannot be changed."];
        if (immutable.Count > 0) throw new ValidationException(immutable);

        var clinicalFieldsSent = request.VascularAccess is not null || request.InfectionStatus is not null;
        if (clinicalFieldsSent && CurrentRole() != Role.Doctor)
            throw new ForbiddenException("Only a doctor can change vascular access or infection status.");

        var errors = new Dictionary<string, string[]>();

        string? fullName = null;
        if (request.FullName is not null)
        {
            fullName = request.FullName.Trim();
            if (fullName.Length == 0) errors["full_name"] = ["Full name cannot be empty."];
        }

        string? phone = null;
        if (request.Phone is not null && !PhoneNumber.TryNormalize(request.Phone, out phone))
            errors["phone"] = [PhoneError];

        VascularAccess? access = null;
        if (request.VascularAccess is not null)
        {
            if (patientMapper.TryParseVascularAccess(request.VascularAccess, out var a)) access = a;
            else errors["vascular_access"] = [VascularAccessError];
        }

        InfectionStatus? infection = null;
        if (request.InfectionStatus is not null)
        {
            if (patientMapper.TryParseInfectionStatus(request.InfectionStatus, out var s)) infection = s;
            else errors["infection_status"] = [InfectionStatusError];
        }

        if (errors.Count > 0) throw new ValidationException(errors);

        var patient = await FindPatientAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);
        var changed = new List<string>();
        var result = InfectionStatusChangeResult.None;
        InfectionStatus? previousInfection = null;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (phone is not null && phone != patient.User.Phone)
            {
                if (await users.ExistByAsync(u => u.Id != patient.UserId && u.Phone == phone, ct))
                    throw new ConflictException("A user with this phone already exists.");
                patient.User.Phone = phone;
                await RevokeRefreshTokensAsync(patient.UserId, ct);     // phone change revokes all tokens
                changed.Add("phone");
            }

            if (fullName is not null && fullName != patient.FullName)
            {
                patient.FullName = fullName;
                changed.Add("full_name");
            }

            if (request.InsuranceProvider is not null)
            {
                var insurance = NullIfBlank(request.InsuranceProvider);    // "" clears it
                if (insurance != patient.InsuranceProvider)
                {
                    patient.InsuranceProvider = insurance;
                    changed.Add("insurance_provider");
                }
            }

            if (access is not null && access != patient.VascularAccess)
            {
                patient.VascularAccess = access;
                changed.Add("vascular_access");
            }

            if (infection is not null && infection != patient.InfectionStatus)
            {
                previousInfection = patient.InfectionStatus;
                patient.InfectionStatus = infection.Value;
                changed.Add("infection_status");
                // re-place or flag future dialysis sessions for the new isolation type
                result = await infectionStatusChanged.HandleAsync(patient.Id, infection.Value, ct);
            }

            if (changed.Count > 0)
            {
                await audit.LogAsync(actorId, "patient_update", "patient", patient.Id, new
                {
                    fields = changed,
                    infection_status = previousInfection is null ? null : new
                    {
                        from = patientMapper.ToApiName(previousInfection.Value),
                        to = patientMapper.ToApiName(patient.InfectionStatus)
                    },
                    moved_sessions = result.MovedSessions,
                    flagged_sessions = result.FlaggedSessions
                }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }
        }, ct);

        return patientMapper.ToPatchResponse(patient, result.MovedSessions, result.FlaggedSessions);
    }

    // ------------------------------------------------------------------ account actions (receptionist)

    public async Task<PasswordResetResponse> ResetPasswordAsync(Guid userId, CancellationToken ct = default)
    {
        var patient = await FindPatientAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        patient.User.HashedPassword = passwordHasher.Hash(authOptions.Value.DefaultPassword);
        patient.User.MustChangePassword = true;
        await RevokeRefreshTokensAsync(patient.UserId, ct);             // reset revokes all tokens
        await audit.LogAsync(actorId, "password_reset", "app_user", patient.UserId, null, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return userMapper.ToPasswordResetResponse(patient.User);
    }

    public async Task<PatientStatusResponse> DeactivateAsync(Guid userId, CancellationToken ct = default)
    {
        var patient = await FindPatientAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        var reasons = new List<string>();

        var activePlan = await plans.GetByAsync(p => p.PatientId == patient.Id && p.Status == PlanStatus.Active, ct);
        if (activePlan is not null)
            reasons.Add($"Patient has an active dialysis plan: {activePlan.Guid}");

        var open = await appointments.GetAllAsync(
            a => a.PatientId == patient.Id &&
                 (a.Status == AppointmentStatus.Booked || a.Status == AppointmentStatus.CheckedIn),
            cancellationToken: ct);
        if (open.Count > 0)
            reasons.Add($"Patient has open appointments: {string.Join(", ", open.Take(10).Select(a => a.Guid))}"
                        + (open.Count > 10 ? $" (+{open.Count - 10} more)" : ""));

        if (reasons.Count > 0)
            throw new ConflictException("Patient cannot be deactivated.", reasons);

        patient.User.IsActive = false;
        await RevokeRefreshTokensAsync(patient.UserId, ct);
        await audit.LogAsync(actorId, "patient_deactivate", "patient", patient.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return new PatientStatusResponse { Id = patient.User.Guid, IsActive = false };
    }

    public async Task<PatientStatusResponse> ReactivateAsync(Guid userId, CancellationToken ct = default)
    {
        var patient = await FindPatientAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        patient.User.IsActive = true;
        await audit.LogAsync(actorId, "patient_reactivate", "patient", patient.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return new PatientStatusResponse { Id = patient.User.Guid, IsActive = true };
    }

    // ------------------------------------------------------------------ chart

    public async Task<PatientChartResponse> GetChartAsync(Guid userId, CancellationToken ct = default)
    {
        var patient = await FindVisiblePatientAsync(userId, ct);
        var role = CurrentRole();
        var id = patient.Id;
        const int n = ChartSectionLimit;

        var chart = new PatientChartResponse { Patient = patientMapper.ToResponse(patient) };

        // Sections per role (PAT-04). Queries run one after another: one DbContext per request.
        var seesDialysis = role is Role.Doctor or Role.Nurse or Role.Patient;
        var seesPrescriptions = role is Role.Doctor or Role.Nurse or Role.Patient;
        var seesAppointments = role is Role.Doctor or Role.Receptionist or Role.Patient;
        var seesStudies = role is Role.Doctor or Role.Receptionist or Role.Patient;
        var seesInvoices = role is Role.Doctor or Role.Receptionist or Role.Patient;
        var seesReports = role is Role.Doctor or Role.Patient;
        var isPatient = role == Role.Patient;

        if (seesDialysis)
        {
            chart.AutoStopBanner = await records.AutoStopBannerAsync(id, ct);
            chart.ActivePlan = await records.ActivePlanAsync(id, ct);
            chart.DialysisSessions = (await records.SessionsAsync(id, 1, n, ct)).Items;
        }
        if (seesPrescriptions) chart.Prescriptions = (await records.PrescriptionsAsync(id, 1, n, ct)).Items;
        if (seesAppointments) chart.Appointments = (await records.AppointmentsAsync(id, 1, n, ct)).Items;
        if (seesStudies) chart.Studies = (await records.StudiesAsync(id, reportedOnly: isPatient, 1, n, ct)).Items;
        if (seesReports) chart.Reports = (await records.ReportsAsync(id, signedOnly: isPatient, 1, n, ct)).Items;
        if (seesInvoices) chart.Invoices = (await records.InvoicesAsync(id, 1, n, ct)).Items;

        var actorId = await GetCurrentUserIdAsync(ct);
        await audit.LogAsync(actorId, "chart_read", "patient", id, new { role = role.ToApiName() }, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return chart;
    }

    // ------------------------------------------------------------------ helpers

    private async Task<Patient> FindPatientAsync(Guid userGuid, CancellationToken ct) =>
        await patients.GetByAsync(p => p.User.Guid == userGuid, WithUser, ct)
        ?? throw new NotFoundException("Patient not found.");

    /// <summary>A patient may only open their own record; any other id is reported as not found.</summary>
    private async Task<Patient> FindVisiblePatientAsync(Guid userGuid, CancellationToken ct)
    {
        if (CurrentRole() == Role.Patient && currentUser.UserGuid != userGuid)
            throw new NotFoundException("Patient not found.");
        return await FindPatientAsync(userGuid, ct);
    }

    private Role CurrentRole() =>
        Enum.TryParse<Role>(currentUser.Role, ignoreCase: true, out var role)
            ? role
            : throw new UnauthorizedException("Account role is missing.");

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }

    private async Task RevokeRefreshTokensAsync(int userId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var tokens = await refreshTokens.GetAllAsync(t => t.UserId == userId && t.RevokedAt == null, cancellationToken: ct);
        foreach (var token in tokens) token.RevokedAt = now;            // saved by the caller's SaveChanges
    }

    private static string? NullIfBlank(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static readonly TimeZoneInfo Cairo = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");

    private static DateOnly CairoToday() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Cairo));
}
