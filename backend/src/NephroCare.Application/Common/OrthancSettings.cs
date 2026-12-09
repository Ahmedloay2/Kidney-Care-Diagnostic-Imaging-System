namespace NephroCare.Application.Common;

public class OrthancSettings
{
    public string BaseUrl { get; set; } = "http://orthanc:8042";
    public string User { get; set; } = "orthanc";
    public string Password { get; set; } = "";
    public string SharedSecret { get; set; } = "";     // Orthanc -> API notification header
}