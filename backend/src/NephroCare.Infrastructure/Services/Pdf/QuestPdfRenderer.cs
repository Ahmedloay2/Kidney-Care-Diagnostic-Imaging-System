using System.Globalization;
using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace NephroCare.Infrastructure.Services.Pdf;

public class QuestPdfRenderer : IPdfRenderer
{
    static QuestPdfRenderer()
    {
        QuestPDF.Settings.License = LicenseType.Community;     // free for this project's use
    }

    public byte[] RenderReport(ReportResponse report, ReportPdfPatient patient)
    {
        var inv = CultureInfo.InvariantCulture;
        var title = report.Type switch
        {
            ReportType.Examination => "Examination Report",
            ReportType.Radiology => "Radiology Report",
            _ => "Dialysis Summary"
        };

        return Document.Create(container => container.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(2, Unit.Centimetre);
            page.DefaultTextStyle(t => t.FontSize(11));

            page.Header().Column(col =>
            {
                col.Item().Text("NephroCare").FontSize(18).Bold().FontColor(Colors.Blue.Darken2);
                col.Item().Text(title).FontSize(14).SemiBold();
                if (report.Status != ReportStatus.Signed)
                    col.Item().Text(report.Status == ReportStatus.Voided ? "VOIDED" : "DRAFT - NOT SIGNED")
                        .FontSize(12).Bold().FontColor(Colors.Red.Medium);
                col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
            });

            page.Content().PaddingVertical(10).Column(col =>
            {
                col.Spacing(6);

                col.Item().Table(table =>
                {
                    table.ColumnsDefinition(c => { c.ConstantColumn(130); c.RelativeColumn(); });
                    void Row(string label, string value)
                    {
                        table.Cell().Text(label).SemiBold();
                        table.Cell().Text(value);
                    }

                    Row("Patient", patient.FullName);
                    Row("National ID", patient.NationalId);
                    Row("Date of birth", patient.DateOfBirth.ToString("yyyy-MM-dd", inv));
                    Row("Gender", patient.Gender);
                    Row("Author", report.Author.FullName);
                    if (report.Study is not null)
                        Row("Study", $"{report.Study.StudyUid} ({report.Study.StudyDate.ToString("yyyy-MM-dd", inv)})");
                    if (report.Examination is not null)
                        Row("Diagnosis (ICD-10)", report.Examination.Icd10Code);
                    Row("Signed", report.SignedAt is DateTime s ? s.ToString("yyyy-MM-dd HH:mm 'UTC'", inv) : "-");
                    Row("Report ID", report.Id.ToString());
                });

                if (report.AiVolumes is { } ai)
                {
                    col.Item().PaddingTop(8).Text("AI segmentation (accepted by the doctor)").SemiBold();
                    col.Item().Text(string.Create(inv,
                        $"Left kidney {Ml(ai.LeftKidneyVolumeMl)}, right kidney {Ml(ai.RightKidneyVolumeMl)}, " +
                        $"tumor {(ai.TumorDetected == true ? "detected" : "not detected")} ({Ml(ai.TumorVolumeMl)}). " +
                        $"Model {ai.ModelVersion}."));
                    col.Item().Text("AI results support, and do not replace, the doctor's judgment.")
                        .FontSize(9).Italic().FontColor(Colors.Grey.Darken1);
                }

                col.Item().PaddingTop(8).Text("Impression").SemiBold();
                col.Item().Text(report.Impression);
            });

            page.Footer().AlignCenter().Text(t =>
            {
                t.Span("Page ");
                t.CurrentPageNumber();
                t.Span(" of ");
                t.TotalPages();
            });
        })).GeneratePdf();

        static string Ml(decimal? v) => v is decimal d ? d.ToString("0.0", CultureInfo.InvariantCulture) + " ml" : "n/a";
    }
}
