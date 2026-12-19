using System.Net.Http.Headers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.IServices;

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
    IDicomWebService dicomWebService) : ControllerBase
{
    [HttpGet("studies/{studyUid}/{**rest}")]
    public async Task ProxyStudySubpath(string studyUid, string? rest, CancellationToken ct)
    {
        var targetPath = await dicomWebService.GetAuthorizedStudyPathAsync(
            studyUid, rest, Request.QueryString.Value, ct);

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