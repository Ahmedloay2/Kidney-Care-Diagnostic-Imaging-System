using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NephroCare.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Invoice numbers are generated per year by InvoiceStore (highest number of the year + 1, under an
    /// advisory lock), so they continue after seeded rows and restart every January. The single global
    /// sequence from Initial was never used and would have collided with the seeded INV-2026-000001.
    /// </summary>
    public partial class DropUnusedInvoiceNumberSequence : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP SEQUENCE IF EXISTS invoice_number_seq;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("CREATE SEQUENCE IF NOT EXISTS invoice_number_seq;");
        }
    }
}
