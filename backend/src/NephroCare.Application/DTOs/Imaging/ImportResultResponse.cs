namespace NephroCare.Application.DTOs.Imaging;

public class ImportResultResponse
{
    public string Result { get; set; } = string.Empty;     // imported | already_imported | ignored
    public string? Reason { get; set; }
}

public class SyncStudiesResponse
{
    public int Imported { get; set; }
    public int Skipped { get; set; }
}