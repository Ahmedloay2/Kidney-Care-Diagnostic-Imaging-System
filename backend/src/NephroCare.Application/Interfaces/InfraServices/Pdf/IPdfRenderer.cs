using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.DTOs.Reports;

namespace NephroCare.Application.Interfaces;

/// <summary>Patient header printed on a report PDF.</summary>
public record ReportPdfPatient(string FullName, string NationalId, DateOnly DateOfBirth, string Gender);

public interface IPdfRenderer
{
    byte[] RenderReport(ReportResponse report, ReportPdfPatient patient);

    byte[] RenderInvoice(InvoiceResponse invoice);
}
