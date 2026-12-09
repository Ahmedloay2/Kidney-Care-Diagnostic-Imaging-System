using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Services;
using NephroCare.Application.Services.Auth;
using NephroCare.Application.Services.Appointments;
using NephroCare.Application.Services.Patients;
using NephroCare.Application.Services.Hemodialysis;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Enums;
using NephroCare.Application.Services.Cdss;


namespace NephroCare.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AuthSettings>()
            .BindConfiguration(AuthSettings.SectionName)
            .Validate(s => s.DefaultPassword.Length >= 8
                        && System.Text.Encoding.UTF8.GetByteCount(s.DefaultPassword) <= 72,
                      "Auth:DefaultPassword must be set (8 to 72 bytes).")
            .ValidateOnStart();

        services.AddOptions<ClinicSettings>()
            .BindConfiguration(ClinicSettings.SectionName)
            .Validate(s => s.SlotMinutes is >= 5 and <= 120, "Clinic:SlotMinutes must be 5 to 120.")
            .Validate(s => s.WorkDayStart < s.WorkDayEnd, "Clinic:WorkDayStart must be before WorkDayEnd.")
            .Validate(s => Enum.GetValues<Shift>().All(s.ShiftStarts.ContainsKey), "Clinic:ShiftStarts must define every shift.")
            .ValidateOnStart();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUsersService, UsersService>();
        services.AddScoped<IIcd10Service, Icd10Service>();
        services.AddScoped<IClinicCalendar, ClinicCalendar>();
        services.AddScoped<IDoctorsService, DoctorsService>();
        services.AddScoped<IAppointmentsService, AppointmentsService>();
        services.AddScoped<IExaminationsService, ExaminationsService>();
        services.AddScoped<IPrescriptionsService, PrescriptionsService>();
        services.AddScoped<IAppointmentNoShowService, AppointmentNoShowService>();

        services.AddScoped<PatientRecordsReader>();
        services.AddScoped<IPatientsService, PatientsService>();
        services.AddScoped<IPatientPortalService, PatientPortalService>();

        services.AddScoped<IInfectionStatusChangeHandler, InfectionStatusChangeHandler>();
        services.AddScoped<ICurrentActor, CurrentActor>();
        services.AddSingleton<ISessionPlacementService, SessionPlacementService>();
        services.AddScoped<IStationsService, StationsService>();
        services.AddScoped<IDialysisScheduler, DialysisScheduler>();
        services.AddScoped<IDialysisPlansService, DialysisPlansService>();
        services.AddScoped<IDialysisTopUpService, DialysisTopUpService>();
        services.AddScoped<IDialysisSessionsService, DialysisSessionsService>();
        services.AddScoped<IFloorBoardService, FloorBoardService>();

        services.AddScoped<IReportsService, ReportsService>();

        services.AddScoped<IPriceListService, PriceListService>();
        services.AddScoped<IInvoicesService, InvoicesService>();

        services.AddScoped<ICdssService, CdssService>();

        services.AddScoped<IStudyImportService, StudyImportService>();
        services.AddScoped<IHl7MessagesService, Hl7MessagesService>();

        return services;
    }
}