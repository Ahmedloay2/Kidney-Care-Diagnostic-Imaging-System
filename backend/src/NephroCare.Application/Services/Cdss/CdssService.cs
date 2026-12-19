using Microsoft.Extensions.Configuration;
using NephroCare.Application.DTOs.Cdss.Responses;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Cdss;

public class CdssService : ICdssService
{
    private const decimal TumorThresholdMl = 1m;
    private readonly IRepository<ImagingStudy> _studies;
    private readonly IRepository<CdssResult> _results;
    private readonly IRepository<MedicalReport> _reports;
    private readonly IUnitOfWork _uow;
    private readonly IAuditService _audit;
    private readonly IAiSegmentationClient _ai;
    private readonly string _version;

    public CdssService(IRepository<ImagingStudy> studies, IRepository<CdssResult> results,
        IRepository<MedicalReport> reports, IUnitOfWork uow, IAuditService audit,
        IAiSegmentationClient ai, IConfiguration config)
    {
        _studies = studies;
        _results = results;
        _reports = reports;
        _uow = uow;
        _audit = audit;
        _ai = ai;
        _version = config["AiService:ModelVersion"] ?? "segresnet-v1";
    }

    public async Task<(CdssResponse Result, bool Started)> StartAsync(string studyUid, CancellationToken ct)
    {
        var study = await GetStudy(studyUid, ct);
        var row = await FindResult(study.Id, ct);
        if (row != null) return (Map(row, null), false);

        row = new CdssResult { StudyId = study.Id, ModelVersion = _version, CreatedAt = DateTime.UtcNow };
        Reset(row);
        await _results.AddAsync(row, ct);
        await _uow.SaveChangesAsync(ct);
        await Launch(row, studyUid, ct);
        return (Map(row, null), true);
    }

    public async Task<CdssResponse> GetAsync(string studyUid, CancellationToken ct)
    {
        var study = await GetStudy(studyUid, ct);
        var row = await GetResult(study.Id, ct);
        if (row.Status != CdssStatus.Running) return Map(row, null);

        var job = await _ai.GetAsync(JobId(row), ct);
        if (job == null)
            await Apply(row, new AiJob { Status = "failed", Error = "Job lost, please rerun" }, ct);
        else if (job.Status == "done" || job.Status == "failed")
            await Apply(row, job, ct); // covers a lost callback
        return Map(row, job);
    }

    public async Task<CdssResponse> RerunAsync(string studyUid, CancellationToken ct)
    {
        var study = await GetStudy(studyUid, ct);
        var row = await GetResult(study.Id, ct);
        await EnsureNotFrozen(study.Id, ct);
        if (row.Status == CdssStatus.Running) throw new ConflictException("A run is already in progress");

        await _audit.LogAsync(null, "cdss_rerun", "cdss_result", row.Id, new
        {
            row.LeftKidneyVolumeMl,
            row.RightKidneyVolumeMl,
            row.TumorVolumeMl,
            ReviewStatus = row.ReviewStatus.ToString(),
            row.ReviewedBy,
            row.ReviewedAt
        }, ct);
        Reset(row);
        await _uow.SaveChangesAsync(ct);
        await Launch(row, studyUid, ct);
        return Map(row, null);
    }

    public async Task<CdssResponse> ReviewAsync(string studyUid, string decision, CancellationToken ct)
    {
        ReviewStatus value;
        if (decision == "accepted") value = ReviewStatus.Accepted;
        else if (decision == "rejected") value = ReviewStatus.Rejected;
        else throw new ValidationException("decision", "Must be accepted or rejected");

        var study = await GetStudy(studyUid, ct);
        var row = await GetResult(study.Id, ct);
        await EnsureNotFrozen(study.Id, ct);
        if (row.Status != CdssStatus.Done) throw new ConflictException("The result is not done");

        row.ReviewStatus = value;
        row.ReviewedAt = row.UpdatedAt = DateTime.UtcNow;
        await _audit.LogAsync(null, "cdss_review", "cdss_result", row.Id, new { decision }, ct);
        await _uow.SaveChangesAsync(ct);
        return Map(row, null);
    }

    public async Task<string> GetMaskPathAsync(string studyUid, CancellationToken ct)
    {
        var study = await GetStudy(studyUid, ct);
        var row = await GetResult(study.Id, ct);
        if (row.Status != CdssStatus.Done || row.MaskPath == null || !File.Exists(row.MaskPath))
            throw new NotFoundException("No mask yet");
        return row.MaskPath;
    }

    public async Task HandleCallbackAsync(string jobId, AiJob job, CancellationToken ct)
    {
        if (!int.TryParse(jobId.Split('-')[0], out var id)) throw new NotFoundException("Unknown job");
        var row = await _results.GetByAsync(x => x.Id == id, ct);
        if (row == null || JobId(row) != jobId) throw new NotFoundException("Unknown job");
        if (job.Status != "done" && job.Status != "failed")
            throw new ValidationException("status", "Must be done or failed");
        if (row.Status == CdssStatus.Running) await Apply(row, job, ct);
    }

    // job id = row id + start time, so no extra column is needed
    private static string JobId(CdssResult r) =>
        $"{r.Id}-{new DateTimeOffset(DateTime.SpecifyKind(r.StartedAt, DateTimeKind.Utc)).ToUnixTimeMilliseconds()}";

    private static void Reset(CdssResult r)
    {
        var now = DateTimeOffset.FromUnixTimeMilliseconds(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()).UtcDateTime;
        r.Status = CdssStatus.Running;
        r.StartedAt = r.UpdatedAt = now;
        r.FinishedAt = null;
        r.Error = r.MaskPath = null;
        r.LeftKidneyVolumeMl = r.RightKidneyVolumeMl = r.TumorVolumeMl = null;
        r.TumorDetected = null;
        r.ReviewStatus = ReviewStatus.Pending;
        r.ReviewedBy = null;
        r.ReviewedAt = null;
    }

    private async Task Launch(CdssResult row, string studyUid, CancellationToken ct)
    {
        try { await _ai.StartAsync(JobId(row), studyUid, ct); }
        catch (ExternalServiceException e)
        {
            await Apply(row, new AiJob { Status = "failed", Error = e.Message }, CancellationToken.None);
            throw;
        }
    }

    private async Task Apply(CdssResult row, AiJob job, CancellationToken ct)
    {
        row.FinishedAt = row.UpdatedAt = DateTime.UtcNow;
        if (job.Status == "done")
        {
            row.Status = CdssStatus.Done;
            row.LeftKidneyVolumeMl = job.LeftKidneyMl;
            row.RightKidneyVolumeMl = job.RightKidneyMl;
            row.TumorVolumeMl = job.TumorMl;
            row.TumorDetected = job.TumorMl >= TumorThresholdMl;
            row.MaskPath = job.MaskPath;
            var study = await _studies.GetByAsync(x => x.Id == row.StudyId, ct);
            if (study != null && study.Status == StudyStatus.Received) study.Status = StudyStatus.AiProcessed;
        }
        else
        {
            row.Status = CdssStatus.Failed;
            row.Error = job.Error;
        }
        await _uow.SaveChangesAsync(ct);
    }

    private async Task EnsureNotFrozen(int studyId, CancellationToken ct)
    {
        var signed = await _reports.ExistByAsync(x => x.StudyId == studyId
            && x.Type == ReportType.Radiology && x.Status == ReportStatus.Signed, ct);
        if (signed) throw new ConflictException("Frozen by a signed radiology report");
    }

    private async Task<ImagingStudy> GetStudy(string uid, CancellationToken ct) =>
        await _studies.GetByAsync(x => x.StudyInstanceUid == uid, ct)
        ?? throw new NotFoundException("Study not found");

    private async Task<CdssResult> GetResult(int studyId, CancellationToken ct) =>
        await FindResult(studyId, ct) ?? throw new NotFoundException("No result yet");

    private Task<CdssResult?> FindResult(int studyId, CancellationToken ct) =>
        _results.GetByAsync(x => x.StudyId == studyId && x.ModelVersion == _version, ct);

    private static CdssResponse Map(CdssResult r, AiJob? job) => new()
    {
        Status = r.Status.ToString().ToLowerInvariant(),
        ModelVersion = r.ModelVersion,
        Error = r.Error,
        StartedAt = r.StartedAt,
        FinishedAt = r.FinishedAt,
        LeftKidneyVolumeMl = r.LeftKidneyVolumeMl,
        RightKidneyVolumeMl = r.RightKidneyVolumeMl,
        TumorDetected = r.TumorDetected,
        TumorVolumeMl = r.TumorVolumeMl,
        ReviewStatus = r.ReviewStatus.ToString().ToLowerInvariant(),
        ReviewedAt = r.ReviewedAt,
        Stage = r.Status == CdssStatus.Running ? job?.Stage ?? "queued" : r.Status.ToString().ToLowerInvariant(),
        Percent = r.Status == CdssStatus.Done ? 100 : job?.Percent ?? 0
    };
}