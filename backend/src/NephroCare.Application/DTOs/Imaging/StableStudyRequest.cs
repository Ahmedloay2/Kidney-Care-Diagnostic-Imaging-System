using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Imaging;

public class StableStudyRequest
{
    [Required, StringLength(64)] public string OrthancId { get; set; } = string.Empty;
}