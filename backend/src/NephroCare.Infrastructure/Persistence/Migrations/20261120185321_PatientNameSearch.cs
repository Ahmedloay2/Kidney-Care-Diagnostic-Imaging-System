using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NephroCare.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Patient name search (PAT-02): an IMMUTABLE normalization function with the same rules as
    /// NameSearch.Normalize in C#, and a trigram index on its result so LIKE '%term%' is indexed.
    /// </summary>
    public partial class PatientNameSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("CREATE EXTENSION IF NOT EXISTS pg_trgm;");

            // lower case; drop harakat (064B-0652), dagger alef (0670) and tatweel (0640);
            // أ إ آ ٱ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي; collapse whitespace and trim.
            migrationBuilder.Sql(@"
CREATE OR REPLACE FUNCTION public.nc_normalize_name(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
RETURNS NULL ON NULL INPUT
AS $$
    SELECT btrim(regexp_replace(
        translate(
            regexp_replace(lower(value), '[ً-ْٰـ]', '', 'g'),
            U&'\0623\0625\0622\0671\0649\0629\0624\0626',
            U&'\0627\0627\0627\0627\064A\0647\0648\064A'),
        '\s+', ' ', 'g'));
$$;");

            // Replaces the placeholder btree index from Initial (lower + whitespace only, no Arabic
            // rules, and a btree cannot serve a contains search).
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_patient_full_name_normalized;");
            migrationBuilder.Sql(
                "CREATE INDEX ix_patient_full_name_normalized_trgm ON patient " +
                "USING gin (public.nc_normalize_name(full_name) gin_trgm_ops);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_patient_full_name_normalized_trgm;");
            migrationBuilder.Sql("DROP FUNCTION IF EXISTS public.nc_normalize_name(text);");
            migrationBuilder.Sql(
                "CREATE INDEX IF NOT EXISTS ix_patient_full_name_normalized " +
                "ON patient (lower(regexp_replace(full_name, '[[:space:]]+', ' ', 'g')));");
        }
    }
}
