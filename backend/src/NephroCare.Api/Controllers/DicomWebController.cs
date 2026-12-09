using System.Net.Http.Headers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Controllers;

/// <summary>Authenticated WADO-RS / DICOMweb proxy to Orthanc for Cornerstone3D.</summary>
[ApiController]
[Route("api/v1/dicomweb")]
[Authorize(Roles = "Doctor,Receptionist,Admin,Patient")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status404NotFound)]
[ProducesResponseType(StatusCodes.Status502BadGateway)]
public class DicomWebController(
    IHttpClientFactory httpClientFactory,
    IRepository<ImagingStudy> studies,
    IRepository<Patient> patients,
    ICurrentActor actor) : ControllerBase
{
    [HttpGet("studies/{studyUid}/{**rest}")]
    public async Task ProxyStudySubpath(string studyUid, string? rest, CancellationToken ct)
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

        if (Request.QueryString.HasValue)
            targetPath += Request.QueryString.Value;

        using var forwardReq = new HttpRequestMessage(HttpMethod.Get, targetPath);

        if (Request.Headers.TryGetValue("Accept", out var acceptValues))
        {
            foreach (var val in acceptValues)
            {
                if (!string.IsNullOrWhiteSpace(val))
                    forwardReq.Headers.TryAddWithoutValidation("Accept", val);
            }
        }

        var client = httpClientFactory.CreateClient("Orthanc");
        HttpResponseMessage orthancRes;
        try
        {
            orthancRes = await client.SendAsync(forwardReq, HttpCompletionOption.ResponseHeadersRead, ct);
        }
        catch (HttpRequestException)
        {
            throw new ExternalServiceException("Orthanc is unreachable.");
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new ExternalServiceException("Orthanc did not answer in time.");
        }

        using (orthancRes)
        {
            if ((int)orthancRes.StatusCode >= 500)
                throw new ExternalServiceException($"Orthanc returned {(int)orthancRes.StatusCode}.");

            Response.StatusCode = (int)orthancRes.StatusCode;

            if (orthancRes.Content.Headers.ContentType is MediaTypeHeaderValue contentType)
                Response.ContentType = contentType.ToString();

            if (orthancRes.Content.Headers.ContentLength is long contentLength)
                Response.ContentLength = contentLength;

            await using var stream = await orthancRes.Content.ReadAsStreamAsync(ct);
            await stream.CopyToAsync(Response.Body, ct);
        }
    }
}