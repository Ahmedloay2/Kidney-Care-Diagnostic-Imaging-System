using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace NephroCare.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class Initial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "app_user",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guid = table.Column<Guid>(type: "uuid", nullable: false),
                    phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hashed_password = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    must_change_password = table.Column<bool>(type: "boolean", nullable: false),
                    role = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_app_user", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "icd10_code",
                columns: table => new
                {
                    code = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    description = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_icd10_code", x => x.code);
                });

            migrationBuilder.CreateTable(
                name: "service",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    category = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    price_egp = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_service", x => x.id);
                    table.CheckConstraint("ck_service_price", "price_egp > 0");
                });

            migrationBuilder.CreateTable(
                name: "station",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    machine_serial = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    isolation = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_station", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "audit_log",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: true),
                    action = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    entity = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    entity_id = table.Column<int>(type: "integer", nullable: true),
                    details = table.Column<string>(type: "jsonb", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_audit_log", x => x.id);
                    table.ForeignKey(
                        name: "fk_audit_log_app_user_user_id",
                        column: x => x.user_id,
                        principalTable: "app_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "patient",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    national_id = table.Column<string>(type: "char(14)", nullable: false),
                    full_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    date_of_birth = table.Column<DateOnly>(type: "date", nullable: false),
                    gender = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    vascular_access = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: true),
                    infection_status = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    insurance_provider = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_patient", x => x.id);
                    table.ForeignKey(
                        name: "fk_patient_app_user_user_id",
                        column: x => x.user_id,
                        principalTable: "app_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "refresh_token",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    token_hash = table.Column<string>(type: "char(64)", nullable: false),
                    expires_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    revoked_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_refresh_token", x => x.id);
                    table.ForeignKey(
                        name: "fk_refresh_token_app_user_user_id",
                        column: x => x.user_id,
                        principalTable: "app_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "staff",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    full_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    staff_type = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_staff", x => x.id);
                    table.ForeignKey(
                        name: "fk_staff_app_user_user_id",
                        column: x => x.user_id,
                        principalTable: "app_user",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "hl7_message",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    patient_id = table.Column<int>(type: "integer", nullable: true),
                    message_control_id = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    message_type = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    direction = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    processing_status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    ack_code = table.Column<string>(type: "character(2)", fixedLength: true, maxLength: 2, nullable: true),
                    error_detail = table.Column<string>(type: "text", nullable: true),
                    raw_payload = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_hl7_message", x => x.id);
                    table.ForeignKey(
                        name: "fk_hl7_message_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "invoice",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    invoice_number = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    issued_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    total_egp = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    idempotency_key = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    payment_method = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: true),
                    payment_reference = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    paid_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_invoice", x => x.id);
                    table.CheckConstraint("ck_invoice_total", "total_egp >= 0");
                    table.ForeignKey(
                        name: "fk_invoice_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "appointment",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guid = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    doctor_id = table.Column<int>(type: "integer", nullable: false),
                    type = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    scheduled_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_appointment", x => x.id);
                    table.ForeignKey(
                        name: "fk_appointment_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_appointment_staff_doctor_id",
                        column: x => x.doctor_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "dialysis_plan",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guid = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    doctor_id = table.Column<int>(type: "integer", nullable: false),
                    day_pattern = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    shift = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    duration_min = table.Column<short>(type: "smallint", nullable: false),
                    target_uf_ml = table.Column<int>(type: "integer", nullable: false),
                    dry_weight_kg = table.Column<decimal>(type: "numeric(4,1)", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dialysis_plan", x => x.id);
                    table.ForeignKey(
                        name: "fk_dialysis_plan_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_dialysis_plan_staff_doctor_id",
                        column: x => x.doctor_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "examination",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    appointment_id = table.Column<int>(type: "integer", nullable: false),
                    findings = table.Column<string>(type: "text", nullable: false),
                    icd10code = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    examined_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_examination", x => x.id);
                    table.ForeignKey(
                        name: "fk_examination_appointment_appointment_id",
                        column: x => x.appointment_id,
                        principalTable: "appointment",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_examination_icd10_code_icd10code",
                        column: x => x.icd10code,
                        principalTable: "icd10_code",
                        principalColumn: "code",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "imaging_study",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    appointment_id = table.Column<int>(type: "integer", nullable: false),
                    study_instance_uid = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    orthanc_id = table.Column<string>(type: "character varying(44)", maxLength: 44, nullable: false),
                    study_date = table.Column<DateOnly>(type: "date", nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_imaging_study", x => x.id);
                    table.ForeignKey(
                        name: "fk_imaging_study_appointment_appointment_id",
                        column: x => x.appointment_id,
                        principalTable: "appointment",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_imaging_study_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "dialysis_session",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guid = table.Column<Guid>(type: "uuid", nullable: false),
                    plan_id = table.Column<int>(type: "integer", nullable: false),
                    station_id = table.Column<int>(type: "integer", nullable: false),
                    nurse_id = table.Column<int>(type: "integer", nullable: true),
                    session_date = table.Column<DateOnly>(type: "date", nullable: false),
                    shift = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    pre_weight_kg = table.Column<decimal>(type: "numeric(5,1)", nullable: true),
                    post_weight_kg = table.Column<decimal>(type: "numeric(5,1)", nullable: true),
                    pre_bp_sys = table.Column<short>(type: "smallint", nullable: true),
                    pre_bp_dia = table.Column<short>(type: "smallint", nullable: true),
                    post_bp_sys = table.Column<short>(type: "smallint", nullable: true),
                    post_bp_dia = table.Column<short>(type: "smallint", nullable: true),
                    missed_reason = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dialysis_session", x => x.id);
                    table.CheckConstraint("ck_session_post_bp", "(post_bp_sys IS NULL OR post_bp_sys BETWEEN 50 AND 260) AND (post_bp_dia IS NULL OR post_bp_dia BETWEEN 30 AND 160) AND (post_bp_sys IS NULL OR post_bp_dia IS NULL OR post_bp_sys > post_bp_dia)");
                    table.CheckConstraint("ck_session_post_weight", "post_weight_kg IS NULL OR post_weight_kg BETWEEN 20 AND 300");
                    table.CheckConstraint("ck_session_pre_bp", "(pre_bp_sys IS NULL OR pre_bp_sys BETWEEN 50 AND 260) AND (pre_bp_dia IS NULL OR pre_bp_dia BETWEEN 30 AND 160) AND (pre_bp_sys IS NULL OR pre_bp_dia IS NULL OR pre_bp_sys > pre_bp_dia)");
                    table.CheckConstraint("ck_session_pre_weight", "pre_weight_kg IS NULL OR pre_weight_kg BETWEEN 20 AND 300");
                    table.ForeignKey(
                        name: "fk_dialysis_session_dialysis_plan_plan_id",
                        column: x => x.plan_id,
                        principalTable: "dialysis_plan",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_dialysis_session_staff_nurse_id",
                        column: x => x.nurse_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_dialysis_session_station_station_id",
                        column: x => x.station_id,
                        principalTable: "station",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "prescription",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    doctor_id = table.Column<int>(type: "integer", nullable: false),
                    examination_id = table.Column<int>(type: "integer", nullable: true),
                    drug_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    dose = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    frequency = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_prescription", x => x.id);
                    table.ForeignKey(
                        name: "fk_prescription_examination_examination_id",
                        column: x => x.examination_id,
                        principalTable: "examination",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_prescription_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_prescription_staff_doctor_id",
                        column: x => x.doctor_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "cdss_result",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    study_id = table.Column<int>(type: "integer", nullable: false),
                    model_version = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    error = table.Column<string>(type: "text", nullable: true),
                    started_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    finished_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    left_kidney_volume_ml = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    right_kidney_volume_ml = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    tumor_detected = table.Column<bool>(type: "boolean", nullable: true),
                    tumor_volume_ml = table.Column<decimal>(type: "numeric(10,2)", nullable: true),
                    mask_path = table.Column<string>(type: "text", nullable: true),
                    mask_format = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    review_status = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    reviewed_by = table.Column<int>(type: "integer", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_cdss_result", x => x.id);
                    table.ForeignKey(
                        name: "fk_cdss_result_imaging_study_study_id",
                        column: x => x.study_id,
                        principalTable: "imaging_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_cdss_result_staff_reviewed_by",
                        column: x => x.reviewed_by,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "medical_report",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    guid = table.Column<Guid>(type: "uuid", nullable: false),
                    patient_id = table.Column<int>(type: "integer", nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: false),
                    study_id = table.Column<int>(type: "integer", nullable: true),
                    examination_id = table.Column<int>(type: "integer", nullable: true),
                    type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    impression = table.Column<string>(type: "text", nullable: false),
                    status = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    signed_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_medical_report", x => x.id);
                    table.CheckConstraint("ck_report_type_links", "(type = 'Examination' AND examination_id IS NOT NULL AND study_id IS NULL) OR (type = 'Radiology' AND study_id IS NOT NULL AND examination_id IS NULL) OR (type = 'DialysisSummary' AND study_id IS NULL AND examination_id IS NULL)");
                    table.ForeignKey(
                        name: "fk_medical_report_examination_examination_id",
                        column: x => x.examination_id,
                        principalTable: "examination",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_medical_report_imaging_study_study_id",
                        column: x => x.study_id,
                        principalTable: "imaging_study",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_medical_report_patient_patient_id",
                        column: x => x.patient_id,
                        principalTable: "patient",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_medical_report_staff_author_id",
                        column: x => x.author_id,
                        principalTable: "staff",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "invoice_item",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    invoice_id = table.Column<int>(type: "integer", nullable: false),
                    service_id = table.Column<int>(type: "integer", nullable: false),
                    icd10code = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    appointment_id = table.Column<int>(type: "integer", nullable: true),
                    session_id = table.Column<int>(type: "integer", nullable: true),
                    quantity = table.Column<short>(type: "smallint", nullable: false),
                    unit_price_egp = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    amount_egp = table.Column<decimal>(type: "numeric(10,2)", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_invoice_item", x => x.id);
                    table.CheckConstraint("ck_item_amount", "amount_egp = quantity * unit_price_egp");
                    table.CheckConstraint("ck_item_one_source", "(appointment_id IS NULL) <> (session_id IS NULL)");
                    table.CheckConstraint("ck_item_quantity", "quantity = 1");
                    table.ForeignKey(
                        name: "fk_invoice_item_appointment_appointment_id",
                        column: x => x.appointment_id,
                        principalTable: "appointment",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_invoice_item_dialysis_session_session_id",
                        column: x => x.session_id,
                        principalTable: "dialysis_session",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_invoice_item_icd10_code_icd10code",
                        column: x => x.icd10code,
                        principalTable: "icd10_code",
                        principalColumn: "code",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_invoice_item_invoice_invoice_id",
                        column: x => x.invoice_id,
                        principalTable: "invoice",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_invoice_item_service_service_id",
                        column: x => x.service_id,
                        principalTable: "service",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "app_user",
                columns: new[] { "id", "created_at", "guid", "hashed_password", "is_active", "must_change_password", "phone", "role", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000001"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201200032134", "Admin", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000002"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201011111101", "Doctor", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000003"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201011111102", "Doctor", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000004"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201022222201", "Nurse", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000005"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201022222202", "Nurse", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 6, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000006"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201033333301", "Receptionist", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 7, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000007"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201155555501", "Patient", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 8, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000008"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201155555502", "Patient", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 9, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000009"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201155555503", "Patient", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 10, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000010"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201155555504", "Patient", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 11, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000001-0000-0000-0000-000000000011"), "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6", true, true, "+201155555505", "Patient", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "icd10_code",
                columns: new[] { "code", "created_at", "description", "updated_at" },
                values: new object[,]
                {
                    { "C64", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Malignant neoplasm of kidney, except renal pelvis", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "D63.1", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Anaemia in chronic kidney disease", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "E11.2", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Type 2 diabetes mellitus with renal complications", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "I12.0", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Hypertensive renal disease with renal failure", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N17.9", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Acute kidney failure, unspecified", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N18.3", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Chronic kidney disease, stage 3", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N18.4", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Chronic kidney disease, stage 4", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N18.5", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Chronic kidney disease, stage 5", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N18.6", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "End stage renal disease", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N20.0", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Calculus of kidney", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N28.1", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Cyst of kidney, acquired", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { "N39.0", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Urinary tract infection, site not specified", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "service",
                columns: new[] { "id", "category", "created_at", "name", "price_egp", "updated_at" },
                values: new object[,]
                {
                    { 1, "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Nephrology Consultation", 300m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Follow-up Consultation", 200m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, "CtRead", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "CT Abdomen Report", 800m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, "CtRead", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "CT Kidney Protocol Report", 1000m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5, "Dialysis", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Hemodialysis Session - Standard", 1200m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 6, "Dialysis", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Hemodialysis Session - Isolation", 1500m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "station",
                columns: new[] { "id", "code", "created_at", "isolation", "machine_serial", "status", "updated_at" },
                values: new object[,]
                {
                    { 1, "S01", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "None", "NX-1001", "Available", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, "S02", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "None", "NX-1002", "Available", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, "S03", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "None", "NX-1003", "Available", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, "S04", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "None", "NX-1004", "Maintenance", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5, "S05", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "HBV", "NX-1005", "Available", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 6, "S06", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "HCV", "NX-1006", "Available", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "patient",
                columns: new[] { "id", "created_at", "date_of_birth", "full_name", "gender", "infection_status", "insurance_provider", "national_id", "updated_at", "user_id", "vascular_access" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateOnly(1990, 1, 1), "Mahmoud Ali Hassan", "Male", "None", "Misr Insurance", "29001010100011", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 7, "AVF" },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateOnly(1985, 5, 15), "Fatma Ibrahim Salem", "Female", "HBV", "Allianz Egypt", "28505150200022", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 8, "AVG" },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateOnly(1978, 11, 20), "Khaled Mohamed Nour", "Male", "None", "AXA Egypt", "27811200100031", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 9, "AVF" },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateOnly(1992, 7, 8), "Nadia Samir Fouad", "Female", "HCV", "Misr Insurance", "29207082100042", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 10, "CVC" },
                    { 5, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateOnly(1965, 3, 12), "Youssef Adel Mansour", "Male", "Unknown", null, "26503120100051", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 11, null }
                });

            migrationBuilder.InsertData(
                table: "staff",
                columns: new[] { "id", "created_at", "full_name", "staff_type", "updated_at", "user_id" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Admin User", "Admin", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 1 },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Dr. Ahmed Hassan", "Doctor", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2 },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Dr. Mona Khaled", "Doctor", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 3 },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Salma Ibrahim", "Nurse", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 4 },
                    { 5, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Omar Fathy", "Nurse", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 5 },
                    { 6, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Hana Mostafa", "Receptionist", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 6 }
                });

            migrationBuilder.InsertData(
                table: "appointment",
                columns: new[] { "id", "created_at", "doctor_id", "guid", "patient_id", "scheduled_at", "status", "type", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, new Guid("00000002-0000-0000-0000-000000000001"), 1, new DateTime(2026, 11, 10, 7, 0, 0, 0, DateTimeKind.Utc), "Completed", "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, new Guid("00000002-0000-0000-0000-000000000002"), 2, new DateTime(2026, 11, 10, 7, 30, 0, 0, DateTimeKind.Utc), "Completed", "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 3, new Guid("00000002-0000-0000-0000-000000000003"), 3, new DateTime(2026, 11, 25, 8, 0, 0, 0, DateTimeKind.Utc), "Booked", "CtRead", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 3, new Guid("00000002-0000-0000-0000-000000000004"), 4, new DateTime(2026, 11, 19, 8, 0, 0, 0, DateTimeKind.Utc), "Booked", "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, new Guid("00000002-0000-0000-0000-000000000005"), 5, new DateTime(2026, 11, 12, 7, 0, 0, 0, DateTimeKind.Utc), "NoShow", "Consultation", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "dialysis_plan",
                columns: new[] { "id", "created_at", "day_pattern", "doctor_id", "dry_weight_kg", "duration_min", "end_date", "guid", "patient_id", "shift", "start_date", "status", "target_uf_ml", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "SMW", 2, 72.5m, (short)240, null, new Guid("00000003-0000-0000-0000-000000000001"), 1, "Morning", new DateOnly(2026, 11, 1), "Active", 2500, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "STT", 2, 63.0m, (short)240, null, new Guid("00000003-0000-0000-0000-000000000002"), 2, "Afternoon", new DateOnly(2026, 11, 1), "Active", 2000, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "SMW", 2, 58.5m, (short)210, null, new Guid("00000003-0000-0000-0000-000000000003"), 4, "Evening", new DateOnly(2026, 11, 1), "Active", 2200, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "invoice",
                columns: new[] { "id", "created_at", "idempotency_key", "invoice_number", "issued_at", "paid_at", "patient_id", "payment_method", "payment_reference", "status", "total_egp", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000005-0000-0000-0000-000000000001"), "INV-2026-000001", new DateTime(2026, 11, 10, 9, 0, 0, 0, DateTimeKind.Utc), new DateTime(2026, 11, 10, 9, 5, 0, 0, DateTimeKind.Utc), 1, "Cash", "PAY-20261110-0001", "Paid", 300m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000005-0000-0000-0000-000000000002"), "INV-2026-000002", new DateTime(2026, 11, 17, 10, 0, 0, 0, DateTimeKind.Utc), null, 2, null, null, "Unpaid", 1800m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "dialysis_session",
                columns: new[] { "id", "created_at", "guid", "missed_reason", "nurse_id", "plan_id", "post_bp_dia", "post_bp_sys", "post_weight_kg", "pre_bp_dia", "pre_bp_sys", "pre_weight_kg", "session_date", "shift", "station_id", "status", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000001"), null, 4, 1, (short)80, (short)135, 72.7m, (short)90, (short)150, 74.8m, new DateOnly(2026, 11, 9), "Morning", 1, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000002"), null, 4, 1, (short)78, (short)132, 72.6m, (short)88, (short)148, 75.1m, new DateOnly(2026, 11, 11), "Morning", 1, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000003"), null, 4, 1, (short)82, (short)136, 72.5m, (short)92, (short)152, 75.6m, new DateOnly(2026, 11, 14), "Morning", 1, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000004"), null, 4, 1, (short)78, (short)130, 72.4m, (short)86, (short)146, 74.9m, new DateOnly(2026, 11, 16), "Morning", 1, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000005"), null, null, 1, null, null, null, null, null, null, new DateOnly(2026, 11, 18), "Morning", 1, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 6, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000006"), null, null, 1, null, null, null, null, null, null, new DateOnly(2026, 11, 21), "Morning", 1, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 7, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000007"), null, 5, 2, (short)76, (short)128, 63.1m, (short)85, (short)140, 65.2m, new DateOnly(2026, 11, 15), "Afternoon", 5, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 8, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000008"), null, 5, 2, (short)76, (short)126, 62.9m, (short)84, (short)138, 65.0m, new DateOnly(2026, 11, 17), "Afternoon", 5, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 9, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000009"), null, null, 2, null, null, null, null, null, null, new DateOnly(2026, 11, 19), "Afternoon", 5, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 10, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000010"), null, null, 2, null, null, null, null, null, null, new DateOnly(2026, 11, 22), "Afternoon", 5, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 11, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000011"), "Patient had a fever and could not attend", 5, 3, null, null, null, null, null, null, new DateOnly(2026, 11, 14), "Evening", 6, "Missed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 12, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000012"), null, 5, 3, (short)74, (short)126, 58.6m, (short)84, (short)138, 60.8m, new DateOnly(2026, 11, 16), "Evening", 6, "Completed", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 13, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000013"), null, null, 3, null, null, null, null, null, null, new DateOnly(2026, 11, 18), "Evening", 6, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 14, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new Guid("00000004-0000-0000-0000-000000000014"), null, null, 3, null, null, null, null, null, null, new DateOnly(2026, 11, 21), "Evening", 6, "Scheduled", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "examination",
                columns: new[] { "id", "appointment_id", "created_at", "examined_at", "findings", "icd10code", "updated_at" },
                values: new object[,]
                {
                    { 1, 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateTime(2026, 11, 10, 7, 20, 0, 0, DateTimeKind.Utc), "Chronic kidney disease stage 5, hypertension, mild leg edema. Dialysis plan recommended.", "N18.5", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), new DateTime(2026, 11, 10, 7, 50, 0, 0, DateTimeKind.Utc), "End-stage renal disease on hemodialysis, HBV positive, anemia. Continue isolation protocol.", "N18.6", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "invoice_item",
                columns: new[] { "id", "amount_egp", "appointment_id", "created_at", "icd10code", "invoice_id", "quantity", "service_id", "session_id", "unit_price_egp", "updated_at" },
                values: new object[,]
                {
                    { 1, 300m, 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "N18.5", 1, (short)1, 1, null, 300m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, 300m, 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "N18.6", 2, (short)1, 1, null, 300m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, 1500m, null, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "N18.6", 2, (short)1, 6, 7, 1500m, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "prescription",
                columns: new[] { "id", "created_at", "doctor_id", "dose", "drug_name", "end_date", "examination_id", "frequency", "patient_id", "start_date", "updated_at" },
                values: new object[,]
                {
                    { 1, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, "5 mg", "Amlodipine", null, 1, "Once daily", 1, new DateOnly(2026, 11, 10), new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, "500 mg", "Calcium carbonate", null, 1, "Three times daily with meals", 1, new DateOnly(2026, 11, 10), new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, "4000 IU", "Epoetin alfa", null, 2, "Three times weekly after dialysis", 2, new DateOnly(2026, 11, 10), new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4, new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, "0.5 mg", "Entecavir", null, 2, "Once daily", 2, new DateOnly(2026, 11, 10), new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.CreateIndex(
                name: "ix_app_user_guid",
                table: "app_user",
                column: "guid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_app_user_phone",
                table: "app_user",
                column: "phone",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_appointment_guid",
                table: "appointment",
                column: "guid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_appointment_patient_id_scheduled_at",
                table: "appointment",
                columns: new[] { "patient_id", "scheduled_at" });

            migrationBuilder.CreateIndex(
                name: "ux_appointment_doctor_time_live",
                table: "appointment",
                columns: new[] { "doctor_id", "scheduled_at" },
                unique: true,
                filter: "status IN ('Booked','CheckedIn','Completed')");

            migrationBuilder.CreateIndex(
                name: "ix_audit_log_created_at",
                table: "audit_log",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_audit_log_entity_entity_id",
                table: "audit_log",
                columns: new[] { "entity", "entity_id" });

            migrationBuilder.CreateIndex(
                name: "ix_audit_log_user_id",
                table: "audit_log",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_cdss_result_reviewed_by",
                table: "cdss_result",
                column: "reviewed_by");

            migrationBuilder.CreateIndex(
                name: "ix_cdss_result_study_id_model_version",
                table: "cdss_result",
                columns: new[] { "study_id", "model_version" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_dialysis_plan_doctor_id",
                table: "dialysis_plan",
                column: "doctor_id");

            migrationBuilder.CreateIndex(
                name: "ix_dialysis_plan_guid",
                table: "dialysis_plan",
                column: "guid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_plan_patient_active",
                table: "dialysis_plan",
                column: "patient_id",
                unique: true,
                filter: "status = 'Active'");

            migrationBuilder.CreateIndex(
                name: "ix_dialysis_session_guid",
                table: "dialysis_session",
                column: "guid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_dialysis_session_nurse_id",
                table: "dialysis_session",
                column: "nurse_id");

            migrationBuilder.CreateIndex(
                name: "ux_session_plan_date",
                table: "dialysis_session",
                columns: new[] { "plan_id", "session_date" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ux_session_station_date_shift_live",
                table: "dialysis_session",
                columns: new[] { "station_id", "session_date", "shift" },
                unique: true,
                filter: "status IN ('Scheduled','InProgress','Completed')");

            migrationBuilder.CreateIndex(
                name: "ix_examination_appointment_id",
                table: "examination",
                column: "appointment_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_examination_icd10code",
                table: "examination",
                column: "icd10code");

            migrationBuilder.CreateIndex(
                name: "ix_hl7_message_direction_processing_status",
                table: "hl7_message",
                columns: new[] { "direction", "processing_status" });

            migrationBuilder.CreateIndex(
                name: "ix_hl7_message_message_control_id",
                table: "hl7_message",
                column: "message_control_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_hl7_message_patient_id",
                table: "hl7_message",
                column: "patient_id");

            migrationBuilder.CreateIndex(
                name: "ix_imaging_study_appointment_id",
                table: "imaging_study",
                column: "appointment_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_imaging_study_patient_id",
                table: "imaging_study",
                column: "patient_id");

            migrationBuilder.CreateIndex(
                name: "ix_imaging_study_study_instance_uid",
                table: "imaging_study",
                column: "study_instance_uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_invoice_idempotency_key",
                table: "invoice",
                column: "idempotency_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_invoice_invoice_number",
                table: "invoice",
                column: "invoice_number",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_invoice_patient_id",
                table: "invoice",
                column: "patient_id");

            migrationBuilder.CreateIndex(
                name: "ix_invoice_item_appointment_id",
                table: "invoice_item",
                column: "appointment_id");

            migrationBuilder.CreateIndex(
                name: "ix_invoice_item_icd10code",
                table: "invoice_item",
                column: "icd10code");

            migrationBuilder.CreateIndex(
                name: "ix_invoice_item_invoice_id",
                table: "invoice_item",
                column: "invoice_id");

            migrationBuilder.CreateIndex(
                name: "ix_invoice_item_service_id",
                table: "invoice_item",
                column: "service_id");

            migrationBuilder.CreateIndex(
                name: "ix_invoice_item_session_id",
                table: "invoice_item",
                column: "session_id");

            migrationBuilder.CreateIndex(
                name: "ix_medical_report_author_id",
                table: "medical_report",
                column: "author_id");

            migrationBuilder.CreateIndex(
                name: "ix_medical_report_guid",
                table: "medical_report",
                column: "guid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_medical_report_patient_id",
                table: "medical_report",
                column: "patient_id");

            migrationBuilder.CreateIndex(
                name: "ux_report_examination_live",
                table: "medical_report",
                column: "examination_id",
                unique: true,
                filter: "examination_id IS NOT NULL AND status IN ('Draft','Signed')");

            migrationBuilder.CreateIndex(
                name: "ux_report_study_live",
                table: "medical_report",
                column: "study_id",
                unique: true,
                filter: "study_id IS NOT NULL AND status IN ('Draft','Signed')");

            migrationBuilder.CreateIndex(
                name: "ix_patient_national_id",
                table: "patient",
                column: "national_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_patient_user_id",
                table: "patient",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_prescription_doctor_id",
                table: "prescription",
                column: "doctor_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_examination_id",
                table: "prescription",
                column: "examination_id");

            migrationBuilder.CreateIndex(
                name: "ix_prescription_patient_id",
                table: "prescription",
                column: "patient_id");

            migrationBuilder.CreateIndex(
                name: "ix_refresh_token_token_hash",
                table: "refresh_token",
                column: "token_hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_refresh_token_user_id",
                table: "refresh_token",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_service_category_name",
                table: "service",
                columns: new[] { "category", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_staff_user_id",
                table: "staff",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_station_code",
                table: "station",
                column: "code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_station_machine_serial",
                table: "station",
                column: "machine_serial",
                unique: true);

            migrationBuilder.Sql(
                "CREATE INDEX IF NOT EXISTS ix_patient_full_name_normalized " +
                "ON patient ((lower(regexp_replace(full_name, '[[:space:]]+', ' ', 'g'))));");
            migrationBuilder.Sql("CREATE SEQUENCE IF NOT EXISTS invoice_number_seq;");
            migrationBuilder.Sql(
                "ALTER TABLE invoice_item ADD CONSTRAINT ck_item_unit_price_positive " +
                "CHECK (unit_price_egp > 0);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE invoice_item DROP CONSTRAINT IF EXISTS ck_item_unit_price_positive;");
            migrationBuilder.Sql("DROP SEQUENCE IF EXISTS invoice_number_seq;");
            migrationBuilder.Sql("DROP INDEX IF EXISTS ix_patient_full_name_normalized;");

            migrationBuilder.DropTable(
                name: "audit_log");

            migrationBuilder.DropTable(
                name: "cdss_result");

            migrationBuilder.DropTable(
                name: "hl7_message");

            migrationBuilder.DropTable(
                name: "invoice_item");

            migrationBuilder.DropTable(
                name: "medical_report");

            migrationBuilder.DropTable(
                name: "prescription");

            migrationBuilder.DropTable(
                name: "refresh_token");

            migrationBuilder.DropTable(
                name: "dialysis_session");

            migrationBuilder.DropTable(
                name: "invoice");

            migrationBuilder.DropTable(
                name: "service");

            migrationBuilder.DropTable(
                name: "imaging_study");

            migrationBuilder.DropTable(
                name: "examination");

            migrationBuilder.DropTable(
                name: "dialysis_plan");

            migrationBuilder.DropTable(
                name: "station");

            migrationBuilder.DropTable(
                name: "appointment");

            migrationBuilder.DropTable(
                name: "icd10_code");

            migrationBuilder.DropTable(
                name: "patient");

            migrationBuilder.DropTable(
                name: "staff");

            migrationBuilder.DropTable(
                name: "app_user");
        }
    }
}
