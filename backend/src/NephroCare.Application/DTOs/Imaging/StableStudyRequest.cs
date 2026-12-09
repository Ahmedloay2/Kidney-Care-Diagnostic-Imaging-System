using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace NephroCare.Application.DTOs.Imaging;

public class StableStudyRequest
{
    [Required, StringLength(64)]
    [JsonPropertyName("orthanc_id")]
    public string OrthancId { get; set; } = string.Empty;
}