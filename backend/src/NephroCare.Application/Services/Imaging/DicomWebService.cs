using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public sealed class DicomWebService(
    IRepository<ImagingStudy> studies,
    IRepository<Patient> patients,
    ICurrentActor actor) : IDicomWebService
{
    public async Task<string> GetAuthorizedStudyPathAsync(
        string studyUid, string? rest, string? queryString, CancellationToken ct = default)
    {
        if (!string.IsNullOrEmpty(rest) && (rest.Contains("..") || rest.Contains('\\')))
            throw new NotFoundException("Invalid DICOMweb path.");

        var matched = await studies.GetAllAsync(
            s => s.StudyInstanceUid == studyUid,
            include: q => q.Include(s => s.Patient),
            cancellationToken: ct);

        var study = matched.FirstOrDefault()
            ?? throw new NotFoundException("Imaging study not found.");

        var callerId = await actor.GetUserIdAsync(ct);
        var callerPatient = await patients.GetByAsync(p => p.UserId == callerId, ct);
        if (callerPatient is not null && (study.PatientId != callerPatient.Id || study.Status != StudyStatus.Reported))
            throw new NotFoundException("Study is not available or not yet reported.");

        var targetPath = string.IsNullOrEmpty(rest)
            ? $"dicom-web/studies/{Uri.EscapeDataString(studyUid)}"
            : $"dicom-web/studies/{Uri.EscapeDataString(studyUid)}/{rest}";

        return string.IsNullOrEmpty(queryString) ? targetPath : targetPath + queryString;
    }
}
