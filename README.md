# NephroCare

[![.NET](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=222222)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Orthanc](https://img.shields.io/badge/PACS-Orthanc-6A5ACD)](https://www.orthanc-server.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)

NephroCare is an end-to-end nephrology and hemodialysis Healthcare Information System (HCIS). It combines clinical records, appointments, dialysis planning and floor operations, DICOM/PACS imaging, 3D AI kidney/tumor segmentation, reports, billing, audit, and HL7 v2.5 interoperability.

The repository targets **.NET 10**, although the domain brief describes an earlier .NET 8 baseline. Docker and CI both use the actual .NET 10 SDK/runtime.

## System Architecture

### Runtime topology

```mermaid
flowchart LR
    Browser["React SPA<br/>Vite :5173"] -->|REST /api/v1<br/>JWT + refresh| API["NephroCare.Api<br/>ASP.NET Core :8080"]

    Scanner["DICOM C-STORE scanner"] -->|DICOM port :4242| Orthanc["Orthanc PACS<br/>DICOM C-STORE"]
    Orthanc -->|stable-study webhook| API
    API -->|GET-only DICOMweb proxy| Orthanc
    Browser -->|WADO-RS through /api/v1/dicomweb| API

    API -->|EF Core / Npgsql| Postgres[("PostgreSQL 16")]
    API -->|start/poll/review job| AI["ai-service<br/>FastAPI :8000 internal"]
    AI -->|read CT series| Orthanc
    AI -->|NIfTI rw| Masks[("Docker volume: masks")]
    API -->|NIfTI ro| Masks

    API -.->|signed report / appointment outbox| Worker["NephroCare.Hl7Worker<br/>MLLP :2575"]
    Worker <-->|ADT^A04 inbound| External["External HL7 host"]
    Worker -->|ORU^R01 / SIU^S12 S13 S15| External

    subgraph Docker["Docker Compose network"]
        Browser
        API
        Orthanc
        Postgres
        AI
        Worker
        Masks
    end
```

Docker Compose has six application/data services: `postgres`, `orthanc`, `api`, `ai-service`, `hl7-listener`, and `frontend`. A simulated external scanner and external HL7 host are not Compose services.

### Repository and solution structure

| Path | Responsibility |
|---|---|
| [`backend/NephroCare.sln`](backend/NephroCare.sln) | Visual Studio solution containing API, worker, clean-architecture projects, and unit tests |
| [`backend/src/NephroCare.Domain/`](backend/src/NephroCare.Domain/) | Entities and enums: users, patients, appointments, dialysis, studies, CDSS, reports, billing, and HL7 |
| [`backend/src/NephroCare.Application/`](backend/src/NephroCare.Application/) | Application DTOs, interfaces, workflows/services, validation, and domain settings |
| [`backend/src/NephroCare.Infrastructure/`](backend/src/NephroCare.Infrastructure/) | EF Core/PostgreSQL, migrations and seed data, JWT, audit, Orthanc, PDF, NHapi/MLLP, and hosted jobs |
| [`backend/src/NephroCare.Api/`](backend/src/NephroCare.Api/) | ASP.NET Core presentation layer, controllers, middleware, exception handling, Swagger, and pipeline |
| [`backend/src/NephroCare.Hl7Worker/`](backend/src/NephroCare.Hl7Worker/) | Standalone NHapi MLLP listener and outbound HL7 transactional-outbox dispatcher |
| [`backend/tests/NephroCare.UnitTests/`](backend/tests/NephroCare.UnitTests/) | xUnit tests for MLLP framing, MSH headers, ADT mapping, and HL7 message building |
| [`ai-service/`](ai-service/) | Python FastAPI segmentation service, MONAI/PyTorch pipeline, and bundled model weights |
| [`frontend/`](frontend/) | React 19 + Vite SPA, role-based routes, Cornerstone3D imaging, and NIfTI mask overlay |
| [`orthanc/notify.lua`](orthanc/notify.lua) | Orthanc stable-study Lua webhook that notifies the API |
| [`docker-compose.yml`](docker-compose.yml) | Local six-service topology and shared volumes |
| [`.env.example`](.env.example) | Tracked local-development environment template; copy to `.env` and replace the example secrets |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Backend build/tests/migrations, Docker API build, and frontend build |

## Tech Stack

### Backend

- C# and ASP.NET Core on .NET 10
- Clean Architecture: Domain → Application → Infrastructure → API
- Entity Framework Core 10 with Npgsql/PostgreSQL
- EF Core snake-case naming convention
- JWT bearer authentication and SHA-256-hashed refresh tokens
- Serilog console/file logging
- Custom `ProblemDetails`-style error responses and HTTP 422 validation/conflict details
- QuestPDF report rendering

### AI and medical imaging

- Python 3.11, FastAPI, Uvicorn
- PyTorch and MONAI with a two-stage segmentation pipeline
- SimpleITK and NIfTI (`.nii.gz`) mask output
- Orthanc PACS and DICOM C-STORE
- Cornerstone3D Core, Tools, DICOM Image Loader, MPR/3D volume rendering
- `nifti-reader-js` and browser-side NIfTI labelmap loading

### Database and jobs

- PostgreSQL 16
- EF Core migrations applied automatically by `NephroCare.Api` at startup
- Transactional audit fields and seeded reference data
- Hosted jobs for appointment no-show, 14-day dialysis top-up, and CDSS startup recovery

### Interoperability

- NHapi 3.2
- HL7 v2.5 MLLP/TCP
- Inbound `ADT^A04`
- Outbound `ORU^R01` and `SIU^S12/S13/S15`
- Idempotent control IDs and a database-backed transactional outbox

### Frontend

- React 19, React Router 7
- Vite 8
- Axios
- Tailwind CSS 4
- Recharts and Lucide
- VITE API/mock configuration

### Infrastructure

- Docker Compose
- PostgreSQL and Orthanc named volumes
- Shared `masks` volume (`rw` for AI, `ro` for API)
- GitHub Actions CI

## Core Modules and Engineering Highlights

### Auth and audit

- Five roles are defined in [`Role.cs`](backend/src/NephroCare.Domain/Enums/Role.cs): `Admin`, `Doctor`, `Nurse`, `Receptionist`, and `Patient`.
- Login canonicalization and password/refresh workflows are in [`AuthController.cs`](backend/src/NephroCare.Api/Controllers/AuthController.cs).
- `PasswordGateMiddleware` blocks every authenticated API route except password change, logout, and `/auth/me` until the forced password change is complete.
- Refresh tokens are generated as random values, stored as SHA-256 hashes, and rotated by the auth service.
- Staff cannot be deactivated while records or work restrictions require them; patient and staff deactivation/reactivation are guarded by application services.
- Audit operations cover reads and writes according to the `AuditService` and audit-log entities/controllers.

### Patients and Egyptian identifiers

- Registration validates 14-digit Egyptian National IDs and derives birth date and gender.
- [`PatientNameSearch.cs`](backend/src/NephroCare.Infrastructure/Persistence/Migrations/20261120185321_PatientNameSearch.cs) creates a PostgreSQL trigram index and an immutable Arabic-normalizing SQL function.
- Infection status supports `none`, `HBV`, `HCV`, and `unknown`.
- Patient charts expose role-scoped records; `/api/v1/me/*` endpoints expose only the current patient's data.
- Signed reports and reported imaging studies are the patient-facing imaging/reporting scope.

### Appointments and clinical records

- Consultation and CT-read bookings use a clinic slot grid, closure/off-day checks, doctor/patient activity checks, and database uniqueness protection.
- Check-in, cancellation, no-show, and rescheduling transitions are implemented as guarded application workflows.
- `AppointmentNoShowJob` performs midnight/no-show processing.
- Examinations support ICD-10 diagnosis, findings, impressions, edit guards, and signed-report freeze rules.
- Prescriptions are linked to appointments or patients and have date/range validation.

### Hemodialysis

- Stations have `none`, `HBV`, or `HCV` isolation and operating/maintenance status.
- Plans support `SMW` and `STT` patterns, morning/afternoon/evening shifts, and station matching.
- `DialysisTopUpJob` and plan APIs generate sessions up to a 14-day horizon.
- Session start/complete/missed/move flows enforce isolation compatibility, appointment dates, range-valid vitals, and station status.
- Three consecutive unresolved missed sessions can auto-stop a dialysis plan.
- The nurse floor board, today worklist, session detail, and plan detail pages are implemented in the React SPA.

### Imaging and DICOMweb

- Orthanc stable-study notifications arrive at `POST /api/v1/internal/orthanc/stable-study` and are protected by `ORTHANC_SHARED_SECRET`.
- CT imports match Orthanc `PatientID` to the Egyptian National ID and require an open CT-read appointment.
- [`DicomWebController.cs`](backend/src/NephroCare.Api/Controllers/DicomWebController.cs) acts as an authenticated proxy to Orthanc.
- The proxy is restricted to `GET` and includes role and patient ownership checks for non-Doctor/Receptionist/Admin callers.
- Studies can be reassigned by a Doctor, subject to CT-read and signed-report safeguards.
- The viewer initializes Cornerstone3D, exposes MPR/3D operations, window presets, and real NIfTI labelmap overlays.

### AI CDSS

- The API starts or reuses a CDSS job and proxies live stage/percentage status.
- AI jobs are locked; invalid or duplicate transitions are rejected.
- Review is restricted to `accepted` or `rejected`.
- The result panel reports a tumor when its computed volume is at or above the configured threshold of 1.0 mL.
- The frontend presents the AI output as decision support and requires clinician judgment; it does not place a diagnosis in the report automatically.
- Re-run is audit logged and blocked when a signed radiology report has frozen the study.
- Startup recovery reprocesses interrupted jobs.
- The FastAPI service uses one Uvicorn worker and one in-memory queue/active job.
- The pipeline reads CT from Orthanc, builds a resampled volume, runs two-stage MONAI sliding-window inference, computes kidney/tumor mL, and writes a partial mask atomically as NIfTI.
- The model Docker setup uses CPU. No NVIDIA runtime or GPU reservation is configured in `docker-compose.yml`.

### Reports

- Reports support examination, radiology, and dialysis-summary types.
- Draft reports can be edited and signed; signed reports are frozen for editing.
- Signed radiology reports atomically complete the linked CT-read appointment, mark the study as reported, and create an outbound HL7 outbox row.
- Voiding a signed radiology report reverses the study/report state and lifts the AI freeze, but it is not sent over HL7.
- QuestPDF endpoints render report PDFs.

### Billing

- Admin-managed EGP service catalog entries are billable.
- The API finds completed, unbilled visits and dialysis sessions for a patient.
- Invoice creation requires a UUID `Idempotency-Key`.
- Reusing a key for the same request returns the existing invoice; reuse for a different request returns a conflict.
- Invoice generation uses PostgreSQL advisory locking and row locking; numbers follow `INV-YYYY-NNNNNN`.
- Mock payments and cancellation are implemented with state and audit guards.

### HL7 interoperability

- The worker listens on IPv4/IPv6 MLLP and closes connections whose remote host is not the configured allowed host.
- Inbound `ADT^A04` is processed into patient registration using NHapi.
- ACK generation covers `AA`, `AE`, and `AR` control outcomes.
- Outbound ORU/SIU deliveries use `Hl7Message`, database outbox, idempotent control IDs, attempts, and dispatch state.
- The outbox sender polls in batches and dispatches to `Hl7:ExternalHost`/`Hl7:ExternalPort`.
- Admins can monitor stored traffic and manually resend an outbound message.

## API Conventions and Role-Based Access Control

### HTTP API

- Public API base path: `/api/v1`
- Frontend default: `http://localhost:8000/api/v1`
- JSON property names use `snake_case_lower`; enum JSON values use lowercase strings
- Success responses use:

```json
{
  "success": true,
  "status_code": 200,
  "message": "Optional message",
  "data": {}
}
```

- Validation and application failures use a custom `ProblemDetails`-style JSON object with `title`, `status`, `detail`, `instance`, `trace_id`, `timestamp`, and optional `errors`.
- Validation failures return HTTP 422; authorization returns 401/403; missing resources return 404; conflicts use 409.
- Invoice creation requires `Idempotency-Key: <UUID>`.
- JWT bearer tokens use the `Authorization: Bearer <token>` header.
- Refresh/logout use `/api/v1/auth/refresh` and `/api/v1/auth/logout`.
- Swagger UI is enabled in the API Development environment.

### Role permissions

| Capability | Admin | Doctor | Nurse | Receptionist | Patient |
|---|:---:|:---:|:---:|:---:|:---:|
| User/staff management | Yes | - | - | - | - |
| Audit and HL7 monitoring | Yes | - | - | - | - |
| Stations and service catalog | Stations Yes; catalog Admin | Read stations | Read stations | Read stations | - |
| Patient registration/edit | No patient chart access | Clinical fields | Limited chart view | Yes | Own profile/portal only |
| Appointments | Read controllers | Create/read/clinical | Limited worklist | Create/check-in/cancel | Own appointments |
| Examinations/prescriptions | - | Yes | - | - | Own read-only records |
| Dialysis plans/sessions | Read floor board | Create/manage plans; read sessions | Record/run sessions | Read plans/floor board | Own dialysis read-only |
| Imaging and DICOMweb | Read/operational | Full study/CDSS/report flow | - | Sync/study and read scope | Own reported studies |
| AI review/rerun | - | Yes | - | - | - |
| Reports | - | Draft/sign/void | - | - | Own signed reports |
| Billing | Catalog; invoice operations Admin/Receptionist | Read service scope | - | Yes | Own invoices |

The authoritative route-level authorization is in the ASP.NET controllers and React `ProtectedRoute` declarations.

### Repository boundaries and demo limitations

- The repository targets a demo/development deployment on one machine; it does not include a rate limiter or login lockout.
- One API worker hosts the scheduler, and one AI worker processes one job at a time.
- Only one ICD-10 diagnosis is supported per examination.
- Co-infection (HBV + HCV together) and foreign patients without a 14-digit Egyptian National ID are not supported.
- No DICOM C-STORE scanner executable or `storescu` script is included; a CT study must be pushed with an external DICOM client.
- Services cannot be retired or removed; existing invoice prices remain snapshotted.
- Voiding a report does not create an HL7 message, and failed outbound HL7 deliveries do not retry automatically.
- There is no reverse-proxy, production TLS, or production secret management in the supplied Compose file.

## How to Run with Docker

### Prerequisites

- Docker Desktop or Docker Engine
- Docker Compose v2
- .NET 10 SDK only if running backend projects outside Docker
- Node.js 20 for frontend local scripts
- Python 3.11 only if running `ai-service` outside Docker
- The AI service uses CPU in the supplied Dockerfile; no NVIDIA Container Toolkit configuration is required for the current Compose file

### 1. Configure environment

Clone the repository and start in the repository root. Copy [`.env.example`](.env.example) to `.env` if you do not already have a local `.env`, then replace the development-only passwords and secrets with your own values. The actual `.env` is ignored by Git; do not commit it or use the example values outside local development.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

The example file contains Compose inputs and .NET hierarchical configuration keys used by the API and HL7 worker. Compose supplies service URLs and connection-string settings internally.

### 2. Build and start

```powershell
docker compose up --build
```

For a detached run:

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f api ai-service hl7-listener
```

Stop the stack:

```powershell
docker compose down
```

Stopping does not remove PostgreSQL, Orthanc, or mask volumes. Remove them only with:

```powershell
docker compose down -v
```

### 3. Service URLs and ports

| Service | Host URL / port | Exposure |
|---|---|---|
| React SPA | `http://localhost:5173` | Published |
| ASP.NET Core API | `http://localhost:8000` | Host port 8000 → container 8080 |
| Swagger UI | `http://localhost:8000/swagger` | Development only |
| PostgreSQL | `localhost:5433` | Host port 5433 → container 5432 |
| Orthanc DICOM C-STORE | `localhost:4242` | DICOM port |
| Orthanc web API | Not published | Internal Compose URL `http://orthanc:8042` |
| FastAPI AI | Not published | Internal Compose URL `http://ai-service:8000` |
| HL7 MLLP listener | `localhost:2575` | Published |

The AI service has no `ports` entry and is reachable only from the Docker network.

### 4. Database migrations and seed data

The API calls `Database.MigrateAsync()` at startup. It will create/migrate the database before serving requests. The migrations are:

- `20261118164550_Initial`
- `20261120185321_PatientNameSearch`
- `20261122071642_DropUnusedInvoiceNumberSequence`

To apply/update manually from the repository root:

```powershell
cd backend
dotnet restore
dotnet ef database update --project src/NephroCare.Infrastructure --startup-project src/NephroCare.Api
dotnet ef migrations has-pending-model-changes --project src/NephroCare.Infrastructure --startup-project src/NephroCare.Api
```

The first migration seeds users, staff, patients, stations, services, appointments, dialysis plans/sessions, examinations, ICD-10 codes, prescriptions, reports, and invoice data through EF Core `HasData` configurations. The API migration startup and GitHub Actions both exercise migration application.

### 5. Local backend/frontend commands

```powershell
cd backend
dotnet restore
dotnet build
dotnet test

cd ..\frontend
npm ci
npm run dev
npm run build
npm run lint
```

There is currently no pytest suite or frontend unit-test script in `package.json`. Frontend validation in CI is `npm ci && npm run build`; backend CI runs `dotnet test`.

## How to Use the System

### Seeded login

EF Core seeds these accounts:

| Role | Phone |
|---|---|
| Admin | `+201200032134` |
| Doctor | `+201011111101` |
| Doctor | `+201011111102` |
| Nurse | `+201022222201` |
| Nurse | `+201022222202` |
| Receptionist | `+201033333301` |
| Patient | `+201155555501` through `+201155555505` |

The fixed seeded password documented in [`SeedValues.cs`](backend/src/NephroCare.Infrastructure/Persistence/Seed/SeedValues.cs) is `Password@123`. Every seeded account is marked `MustChangePassword=true`, so the first login must use `/change-password` before other routes become available. Newly created users and patient password resets use the configured default password.

Use the canonical Egyptian phone format as stored, for example `+201200032134`. The login service also canonicalizes accepted local `01x` phone input.

### End-to-end walkthrough

1. **Admin setup**
   - Open `http://localhost:5173/login` and change the seeded admin password.
   - Use `/admin/users` to create accounts for a doctor, nurse, and receptionist.
   - Use `/stations` to create dialysis stations and isolation types.
   - Use `/billing/services` to create or review EGP-priced services.
   - Use `/admin/audit-log` and `/admin/hl7` to monitor audit and outbound traffic.

2. **Reception and appointment**
   - Register a patient with a valid 14-digit Egyptian National ID.
   - Confirm that derived DOB/gender and normalized Arabic search are shown consistently.
   - Set infection status only according to the clinic's verified clinical information.
   - In `/appointments/new`, book a consultation and a CT-read appointment using future time slots in the configured clinic grid.

3. **Clinical and dialysis**
   - As a Doctor, open the patient chart and create an examination with an ICD-10 diagnosis, findings, and prescription.
   - Set or confirm infection status and create an `SMW` or `STT` dialysis plan for a compatible shift.
   - As a Nurse, open `/dialysis/floor-board` or `/dialysis/today`, start a generated session, record BP/weight/vitals, and complete or miss it.
   - The station and infection-isolation rules prevent incompatible placement; maintenance/retired stations are excluded from normal assignment.

4. **PACS, viewer, and AI**
   - Send a CT study to Orthanc over DICOM C-STORE on host port `4242`. The repository does not include a `storescu` script or a simulated scanner executable, so use an external DICOM C-STORE client or workflow.
   - The CT DICOM `PatientID` must match the patient's Egyptian National ID.
   - The Orthanc stable-study webhook should notify `/api/v1/internal/orthanc/stable-study`; the API then matches the study to an open CT-read appointment.
   - Open **Studies**, then the Cornerstone3D viewer.
   - Start CDSS from the AI panel. The API will queue the FastAPI job and the UI polls stage/percentage until completion.
   - Review computed kidney/tumor volumes, stream the NIfTI mask overlay, and accept or reject the result as a Doctor.

5. **Report, billing, and patient portal**
   - Create a radiology report, add the clinical impression, and sign it.
   - Signing completes the CT-read appointment, marks the study reported, and creates an `ORU^R01` entry in the HL7 outbox.
   - Confirm that re-run/reassignment/edit operations are then blocked by report freeze rules.
   - As Receptionist, open the patient's unbilled items, generate an invoice with a UUID `Idempotency-Key`, and record mock payment.
   - Repeat the exact invoice request with the same key to verify idempotent reuse.
   - Sign out, log in with a patient account, change its password if needed, and verify `/me` shows only that patient's appointments, reports, studies, invoices, dialysis, and prescriptions.