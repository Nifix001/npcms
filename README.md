
# National Principal Cup Management System (NPCMS)

![Project Status](https://img.shields.io/badge/Status-Active%20Development-blue)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)
![Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-black)
![Version](https://img.shields.io/badge/Version-Pre--release-orange)

## Overview

The **National Principal Cup Management System (NPCMS)** is a centralized, secure, multi-tenant administrative platform designed to digitize and streamline the management of school sports competitions across Nigeria.

The platform provides a unified infrastructure for managing championship editions, participating schools, student-athletes, sports registrations, biometric enrolment, participant verification, official documentation, identification cards, administrative activities and operational reporting.

NPCMS supports Nigeria's 36 states and the Federal Capital Territory (FCT), enabling state administrators to independently manage their assigned jurisdictions while providing authorized national administrators with centralized oversight and nationwide operational analytics.

The system is designed to replace fragmented, manual and paper-based administrative processes with a structured, auditable and scalable digital management platform.

---

## Table of Contents

- Project Objectives
- Core Features
- Administrative Roles
- Technology Stack
- System Architecture
- Application Modules
- Participant Registration Workflow
- Biometric Enrolment and Verification
- Identification Cards and QR Verification
- Bulk Data Management
- Dashboard and Analytics
- Database Architecture
- Security Architecture
- Project Structure
- Getting Started
- Environment Variables
- Database Configuration
- Testing and Quality Assurance
- Deployment
- Development Workflow
- Implementation Roadmap
- Known Limitations
- Data Privacy and Protection
- Contribution Guidelines
- Project Status
- Licence

---

## Project Objectives

NPCMS was developed to address the operational challenges associated with managing nationwide school sports competitions.

Its primary objectives are to:

- Establish a centralized database of participating schools and student-athletes.
- Standardize participant registration across all states and the FCT.
- Eliminate unnecessary duplication of participant records.
- Improve the integrity of participant eligibility and verification processes.
- Introduce fingerprint-based biometric enrolment requirements.
- Digitize participant documentation and registration evidence.
- Provide secure, verifiable participant identification cards.
- Enable efficient bulk registration and passport photograph management.
- Provide real-time and periodically refreshed operational analytics.
- Maintain accountability through comprehensive administrative audit trails.
- Enforce strict role-based and geographical access restrictions.
- Support multiple championship editions within a single platform.
- Establish a sustainable foundation for future national school sports competitions.

---

## Core Features

| Feature | Description |
|---|---|
| Multi-tenant administration | Centralized infrastructure with state-level data isolation |
| Participant management | Registration, editing, searching, filtering and archiving |
| School management | Management of participating schools across Nigeria |
| Championship management | Edition configuration, registration periods and eligibility settings |
| Sports management | Sports catalogues, championship events and participant sport entries |
| Biometric enrolment | Left and right thumbprint enrolment workflow |
| Biometric exemptions | Documented exemption requests and authorized state-level review |
| Participant verification | Controlled approval, rejection and correction workflows |
| Document management | Secure passport photographs and signed registration forms |
| Bulk registration | Excel and CSV-based participant registration |
| Bulk photo management | Multiple-file, folder-based and optional ZIP uploads |
| Reporting and exports | Structured Excel, CSV and PDF reports |
| Identification cards | Printable participant identification cards |
| QR verification | Secure, revocable QR-based card validation |
| Administrator management | Account management, invitations and role assignments |
| Audit logging | Centralized administrative and operational activity tracking |
| Platform settings | Branding, eligibility, championship and administrator preferences |
| Dashboard analytics | National, state, school and sport participation statistics |
| Responsive interface | Desktop, tablet and mobile-compatible administration |
| Theme management | Light, dark and system appearance preferences |

---

## Administrative Roles

NPCMS implements Role-Based Access Control (RBAC) combined with geographical access restrictions.

Administrative privileges are enforced at both the application and database layers.

### Super Administrator — `SUPER_ADMIN`

The Super Administrator is responsible for high-level platform administration and governance.

Responsibilities include:

- Managing national and state administrator accounts within permitted account-management rules.
- Configuring platform-wide settings.
- Managing championship editions.
- Configuring participant eligibility requirements.
- Managing platform branding.
- Accessing national and state-level administrative information.
- Reviewing centralized audit logs.
- Monitoring nationwide operational performance.

Super Administrators do not have unrestricted authority to override participant verification decisions.

### National Administrator — `NATIONAL_ADMIN`

National Administrators provide nationwide operational oversight.

Responsibilities include:

- Monitoring participant registrations across all states.
- Managing participant and school records within authorized scopes.
- Reviewing national and state-level statistics.
- Managing sports and championship events where permitted.
- Accessing authorized data management tools.
- Generating operational reports.
- Monitoring verification and biometric compliance.
- Managing state administrators where permitted.

National Administrators cannot independently approve or override participant verification or biometric exemption decisions reserved for assigned State Administrators.

### State Administrator — `STATE_ADMIN`

State Administrators are responsible for managing participants and schools within their assigned state or the FCT.

Responsibilities include:

- Registering participants.
- Managing participating schools.
- Uploading participant documents.
- Managing biometric enrolment.
- Reviewing biometric exemption requests.
- Reviewing participant verification readiness.
- Approving, rejecting or requesting corrections to participant registrations.
- Generating authorized identification cards.
- Accessing state-specific reports and analytics.

State Administrators cannot access or modify another state's restricted operational records.

### Administrative Permission Matrix

| Operation | Super Admin | National Admin | State Admin |
|---|---|---|---|
| National dashboard | Yes | Yes | No |
| Assigned-state dashboard | Yes | Yes | Yes |
| Participant management | National scope | National scope | Assigned state |
| School management | National scope | National scope | Assigned state |
| Participant verification | No | No | Assigned state |
| Biometric exemption approval | No | No | Assigned state |
| National reports | Yes | Yes | No |
| State reports | Yes | Yes | Assigned state |
| Platform configuration | Yes | Restricted | Restricted |
| Administrator management | Authorized | Restricted | No |
| Audit logs | Authorized scope | Authorized scope | Authorized scope |
| Personal preferences | Yes | Yes | Yes |

This matrix summarizes the intended role model. Individual permissions and database authorization policies remain the authoritative access-control mechanisms.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js | Full-stack React framework and App Router |
| React | Component-based user interface |
| TypeScript | Static typing and application reliability |
| Tailwind CSS | Responsive styling and design system |
| shadcn/ui | Reusable interface components |
| Base UI | Accessible component primitives |
| Lucide React | Interface icons |
| Motion | Interface animations and transitions |
| next-themes | Light and dark theme management |

### State Management and Data Handling

| Technology | Purpose |
|---|---|
| TanStack Query | Server-state management and query synchronization |
| TanStack Table | Structured administrative data tables |
| React Hook Form | Form state management |
| Zod | Runtime schema validation |
| Zustand | Selected client-side state and legacy UI functionality |
| Sonner | Application notifications |
| Recharts | Data visualization and dashboard charts |

### Backend and Infrastructure

| Technology | Purpose |
|---|---|
| Supabase | Backend infrastructure |
| PostgreSQL | Relational database management |
| Supabase Auth | Administrator authentication |
| Supabase Storage | Private document and asset storage |
| PostgreSQL RLS | Row-level data authorization |
| PostgreSQL RPC | Secure database operations and transactional workflows |
| Next.js Server Actions | Authorized application mutations and data access |
| Next.js Route Handlers | Application API endpoints |
| Vercel | Application hosting and deployment |

### Data Processing and Reporting

| Technology | Purpose |
|---|---|
| ExcelJS | Excel template generation, processing and exports |
| Papa Parse | CSV parsing and processing |
| JSZip / fflate | ZIP archive processing |
| Sharp | Image processing and optimization |
| PDFMake | Structured PDF reporting |
| pdf-lib | PDF manipulation and identification card generation |

### Development and Testing

- Node.js
- npm
- Git
- GitHub
- Visual Studio Code
- Supabase CLI
- Docker for local Supabase development
- Vitest
- ESLint
- TypeScript Compiler

---

## System Architecture

NPCMS follows a modular, feature-based architecture with clearly defined boundaries between presentation, application services, authorization and database operations.

### High-Level Architecture

```mermaid
flowchart TD
    A[Super Administrator]
    B[National Administrator]
    C[State Administrator]

    A --> D[Next.js Admin Platform]
    B --> D
    C --> D

    D --> E[Authentication and Authorization]
    E --> F[Server Actions and Route Handlers]
    F --> G[Application Services]
    G --> H[Supabase Client]

    H --> I[Supabase Auth]
    H --> J[PostgreSQL Database]
    H --> K[Private Storage]

    J --> L[Row-Level Security]
    J --> M[Secure RPC Functions]
    J --> N[Audit Logs]

    M --> O[Participant Management]
    M --> P[Verification and Biometrics]
    M --> Q[Dashboard Analytics]
    M --> R[Reports and ID Cards]
```

### Application Layer Responsibilities

**Presentation Layer**

Responsible for rendering dashboards, forms, tables, charts, dialogs and administrative interfaces.

**Application Layer**

Responsible for coordinating business workflows, validating input and managing communication between the frontend and backend.

**Authorization Layer**

Responsible for validating administrator identities, roles, permissions and geographical access.

**Data Access Layer**

Responsible for authenticated Supabase queries, secure RPC execution and private storage operations.

**Database Layer**

Responsible for enforcing data integrity, state isolation, transactional operations, eligibility requirements and audit logging.

### Request Lifecycle

```mermaid
sequenceDiagram
    participant U as Administrator
    participant UI as Next.js Interface
    participant A as Server Action
    participant S as Application Service
    participant DB as Supabase PostgreSQL

    U->>UI: Submit administrative request
    UI->>A: Send validated input
    A->>S: Execute authorized operation
    S->>S: Check identity and permissions
    S->>DB: Execute query or secure RPC
    DB->>DB: Enforce scope and business rules
    DB-->>S: Return result
    S-->>A: Validated response
    A-->>UI: Structured result
    UI-->>U: Update interface
```

The frontend is never treated as the sole security boundary.

---

## Application Modules

### 1. Authentication and Authorization

The authentication module provides secure administrator access to the platform.

Features include:

- Administrator sign-in.
- Supabase-based authentication.
- Server-side session resolution.
- Protected administrative routes.
- Role-based permissions.
- State-specific access restrictions.
- Active administrator membership validation.
- Administrator profile management.
- Password management workflows.
- Administrator invitation workflows.

Production email delivery, session revocation hardening and additional authentication security checks remain part of the final release process.

### 2. Participant Management

The participant management module maintains the central student-athlete registry.

Supported operations include:

- Individual participant registration.
- Automatically generated registration identifiers.
- Participant profile editing.
- School and state association.
- Championship edition association.
- Sport registration.
- Participant searching and filtering.
- Database-backed pagination.
- Participant archiving.
- Registration status monitoring.
- Document and biometric compliance tracking.

Participant registration identifiers are generated through database-controlled operations to reduce concurrency-related duplication.

Archived participants are excluded from active operational datasets where applicable.

### 3. School and State Management

The school management module provides a structured directory of participating schools.

Features include:

- School registration.
- School profile management.
- State association.
- School searching and filtering.
- School archiving.
- Participant-to-school relationships.
- State-specific school statistics.
- National school participation monitoring.

The platform supports all 36 Nigerian states and the Federal Capital Territory.

### 4. Sports and Championship Management

This module manages the sporting activities and championship editions available on the platform.

Features include:

- Sports catalogue management.
- Championship event configuration.
- Participant sport entries.
- Championship edition creation.
- Registration opening and closing periods.
- Current championship edition selection.
- Participant age eligibility configuration.
- School eligibility validation.
- Historical championship records.

Championship editions support the following lifecycle statuses:

- `DRAFT`
- `REGISTRATION_OPEN`
- `REGISTRATION_CLOSED`
- `COMPLETED`
- `ARCHIVED`

The database enforces registration availability and configured eligibility requirements during applicable participant registration operations.

### 5. Document Management

The document management module provides controlled storage and retrieval of participant documentation.

Supported document categories include:

- Participant passport photographs.
- Signed registration forms.
- Biometric exemption evidence.

Official registration forms are intended to provide evidence of the required signatures from the relevant authorities, including:

- School Principal.
- NSSF Sports Coordinator.
- Commissioner for Education.

The system tracks uploaded documents, replacement history, current document versions and upload readiness.

Documents are stored in private storage buckets and are not intended to be publicly accessible.

### 6. Biometric Management

The biometric module supports fingerprint enrolment and biometric compliance management.

Features include:

- Left thumbprint enrolment.
- Right thumbprint enrolment.
- Biometric enrolment status tracking.
- Hardware integration interfaces.
- Biometric exemption requests.
- Supporting exemption documentation.
- State-level exemption approval or rejection.
- Biometric compliance monitoring.

The application is designed around fingerprint-based biometric verification rather than facial recognition.

Production biometric capture requires integration with approved fingerprint hardware and its corresponding SDK or service.

### 7. Participant Verification

The verification module provides a controlled process for reviewing participant registrations.

Verification decisions are restricted to authorized State Administrators responsible for the participant's assigned state.

Supported verification statuses include:

- `PENDING`
- `VERIFIED`
- `REJECTED`
- `CORRECTION_REQUIRED`

Verification readiness is evaluated using applicable requirements, including:

- Active participant registration.
- Configured age eligibility.
- School eligibility.
- Valid passport photograph.
- Signed registration form.
- Biometric enrolment or approved exemption.
- Valid sport registration.

Verification decisions are recorded through controlled database workflows and associated audit records.

### 8. Bulk Data Management

The bulk data management module reduces the administrative workload associated with large participant registration volumes.

Features include:

- Excel registration templates.
- CSV and Excel import processing.
- File structure validation.
- Row-level validation.
- Import previews.
- Duplicate detection.
- Import confirmation.
- Transactional registration operations.
- Import progress tracking.
- Failed-row reporting.
- Import history.
- Bulk passport photograph management.
- Export generation.

### 9. Identification Card Management

The identification card module provides secure participant identification documents.

Features include:

- Verified participant eligibility checks.
- Individual card generation.
- Bulk card generation.
- Printable PDF identification cards.
- Participant passport photographs.
- Championship and school information.
- Sport participation information.
- Secure QR verification.
- Card expiry.
- Card revocation.
- Card regeneration and version tracking.

Material changes to participant records can invalidate existing verification or identification card eligibility through applicable database workflows.

### 10. Administrator Management

The administrator management module provides controlled account and membership administration.

Features include:

- Administrator directory.
- Role assignment.
- State assignment.
- Administrator activation and deactivation.
- Account invitation workflows.
- Administrator profile management.
- Assignment history.
- Status change history.
- Personal account preferences.

### 11. Audit Logging

The audit logging module maintains a centralized record of important administrative and operational events.

Tracked activities include:

- Participant registration and modification.
- School management.
- Biometric enrolment and exemption decisions.
- Verification decisions.
- Document uploads.
- Bulk imports.
- Report exports.
- Identification card operations.
- Administrator management.
- Authentication-related events where implemented.
- Platform configuration changes.

Audit records contain controlled event metadata, timestamps, actor references, resource references and operation outcomes.

Sensitive credentials, raw biometric data and unnecessary personal information must not be included in audit metadata.

### 12. Platform Settings

The settings module provides controlled configuration of platform behaviour.

Features include:

- General platform configuration.
- Championship edition settings.
- Registration availability.
- Participant eligibility configuration.
- Platform branding.
- Logo management.
- Official registration form templates.
- Identification card branding.
- Administrator appearance preferences.
- Settings change history.

Important configuration changes use version-controlled database operations and audit logging where implemented.

---

## Participant Registration Workflow

NPCMS uses a structured registration process that separates data collection, documentation, biometric compliance and verification.

```mermaid
flowchart TD
    A[Administrator Registers Participant]
    A --> B[Validate Registration and Eligibility]
    B --> C[Generate Registration ID]
    C --> D[Upload Passport Photograph]
    D --> E[Upload Signed Registration Form]
    E --> F[Register Applicable Sports]
    F --> G{Biometric Requirement}

    G --> H[Left and Right Thumbprint Enrolment]
    G --> I[Submit Exemption Request]

    I --> J{State Administrator Reviews Exemption}
    J -->|Approved| K[Evaluate Verification Readiness]
    J -->|Rejected| G

    H --> K

    K --> L{All Requirements Satisfied?}
    L -->|No| M[Resolve Outstanding Requirements]
    M --> K

    L -->|Yes| N[State Administrator Reviews Participant]
    N -->|Verified| O[Eligible for ID Card Generation]
    N -->|Correction Required| M
    N -->|Rejected| P[Rejected Registration]

    O --> Q[Generate Secure QR ID Card]
```

Registration and verification are separate operations.

Creating a participant record does not automatically make the participant verified or eligible for an identification card.

---

## Biometric Enrolment and Verification

### Biometric Requirements

The standard biometric enrolment requirement consists of:

1. Left thumbprint.
2. Right thumbprint.

Both required thumbprints must satisfy the applicable enrolment rules before the participant can meet the standard biometric verification requirement.

### Biometric Exemptions

Where a participant cannot complete the standard biometric requirement, an authorized administrator may submit an exemption request with appropriate supporting documentation.

The assigned State Administrator reviews the request.

An exemption is not automatically approved when submitted.

### Hardware Integration

The platform includes a hardware integration abstraction intended to support an approved fingerprint capture device.

Production integration must address:

- Device compatibility.
- Fingerprint capture quality.
- Secure device communication.
- Enrolment authenticity.
- Duplicate enrolment detection where required.
- Secure biometric template handling.
- Device error recovery.
- Data retention and deletion requirements.

Mock or simulated biometric enrolment must not be represented as genuine production fingerprint capture.

Raw fingerprint images must not be stored in the general application database.

---

## Identification Cards and QR Verification

NPCMS identification cards are designed to provide controlled proof of participant eligibility.

### Card Eligibility

A participant must satisfy the applicable identification card eligibility requirements, including:

- Active registration.
- Verified participant status.
- Required documentation.
- Biometric compliance.
- Valid sport registration.
- Valid championship edition and card expiry requirements.

### QR Credential Security

The QR verification architecture uses randomly generated opaque credentials rather than embedding sensitive participant information directly into the QR code.

The implementation includes:

- Cryptographically generated verification tokens.
- Hashed credential lookup.
- Encrypted credential storage.
- Revocable credentials.
- Expiry validation.
- Participant eligibility validation.
- Public verification rate limiting.
- Generic verification responses.

The public verification interface is designed to confirm card validity without exposing unnecessary participant information.

```mermaid
flowchart LR
    A[Scan Participant QR Code]
    A --> B[Public Verification Interface]
    B --> C[Verification API]
    C --> D[Rate Limit and Token Validation]
    D --> E[Credential Lookup]
    E --> F{Card and Participant Eligible?}
    F -->|Yes| G[Valid Card]
    F -->|No| H[Invalid or Unavailable Card]
```

A printed card does not remain valid indefinitely simply because it contains a QR code. Its credential and associated participant eligibility must remain valid.

---

## Bulk Data Management

### Participant Imports

The import workflow supports structured registration data from Excel and CSV files.

```mermaid
flowchart LR
    A[Download Template]
    A --> B[Populate Registration Data]
    B --> C[Upload File]
    C --> D[Validate Records]
    D --> E[Preview Results]
    E --> F[Confirm Import]
    F --> G[Register Valid Participants]
    G --> H[Generate Import Summary]
```

The import system is designed to validate participant data before committing registration operations.

Large imports are subject to configured file-size, row-count and processing limits.

### Bulk Passport Photograph Upload

Administrators can upload passport photographs using:

- Individual file selection.
- Multiple-file selection.
- Folder-based selection on supported browsers.
- Optional ZIP archives.

ZIP archives are not mandatory.

Photographs can be matched using supported registration identifiers or configured filename mappings.

Unmatched photographs require administrative review rather than unsafe automatic matching.

The photo management workflow includes:

- File validation.
- Participant matching.
- Manual matching.
- Upload progress.
- Failed upload recovery.
- Duplicate and replacement handling.
- Image optimization.
- Private storage.

### Data Exports

The reporting system supports:

- Excel (`.xlsx`)
- CSV (`.csv`)
- PDF (`.pdf`)

Supported report categories include:

| Report | Description |
|---|---|
| Participants | Participant registration records |
| Schools | School registration and participation |
| States | State-level participation statistics |
| Sports | Sport registration and participation |
| Verification | Participant verification statistics |
| Biometric compliance | Biometric enrolment and exemption statistics |
| Document compliance | Required documentation statistics |
| National summary | Consolidated championship statistics |

Export generation and download operations are restricted according to administrator permissions and geographical scope.

Generated export files use controlled storage and expiration mechanisms.

---

## Dashboard and Analytics

The dashboard provides national and state-level operational intelligence.

### Key Performance Indicators

The dashboard includes:

- Total registered participants.
- Verified participants.
- Participating schools.
- Participating states.
- Participants awaiting verification.
- Biometric compliance.
- Document compliance.
- Active identification cards.

### Registration Analytics

Registration analytics support:

- Seven-day registration trends.
- Thirty-day registration trends.
- Ninety-day registration trends.
- Daily aggregation.
- Weekly aggregation.
- Registration growth comparisons.
- Average daily registrations.
- Peak registration periods.

Calendar-based registration analytics use the Africa/Lagos time zone.

### Compliance Analytics

The dashboard provides insights into:

- Participant verification status.
- Fingerprint enrolment compliance.
- Approved biometric exemptions.
- Passport photograph compliance.
- Signed registration form compliance.
- Participant verification readiness.
- Outstanding registration requirements.

### Participation Analytics

Participation breakdowns include:

- State-level participation.
- School-level participation.
- Sport-level participation.
- Verification distribution across applicable groups.

Sport participation counts may exceed unique participant totals because a participant can have multiple sport entries.

### Operational Monitoring

Operational monitoring includes:

- Recent administrative activities.
- Registration closing alerts.
- Outstanding verification workload.
- Outstanding biometric requirements.
- Outstanding document requirements.
- Failed operational events.
- Critical operational events.

Operational activity may cover multiple championship editions where audit events are not directly edition-specific. Such scope must be clearly identified in the interface.

### Dashboard Query Management

The dashboard uses TanStack Query for server-state management.

The intended refresh strategy is:

| Section | Scheduled Refresh |
|---|---|
| Main dashboard statistics | 120 seconds |
| Operational monitoring | 60 seconds |
| Filter options | On demand and applicable focus events |
| Registration trends | On demand and applicable focus events |
| Compliance analytics | On demand and applicable focus events |
| Participation analytics | On demand and applicable focus events |

Dashboard query keys incorporate administrator identity and applicable state and edition identifiers to reduce unintended cache sharing.

---

## Database Architecture

NPCMS uses a centralized PostgreSQL database hosted through Supabase.

### Multi-Tenant Data Model

The database follows a shared-database, geographically scoped tenancy model.

Each applicable operational record is associated with a state and, where required, a championship edition.

```mermaid
flowchart TD
    A[Central PostgreSQL Database]

    A --> B[National Administration]
    A --> C[State-Scoped Records]

    C --> D[Ondo State]
    C --> E[Lagos State]
    C --> F[Other States and FCT]

    D --> G[Schools]
    D --> H[Participants]
    D --> I[Documents and Verification]

    E --> J[Schools]
    E --> K[Participants]
    E --> L[Documents and Verification]
```

This architecture provides centralized reporting while maintaining state-specific access restrictions.

### Core Database Entities

The database includes entities covering:

| Entity | Responsibility |
|---|---|
| `profiles` | Administrator profile information |
| `admin_memberships` | Administrator roles and geographical assignments |
| `states` | Nigerian states and FCT |
| `schools` | Participating schools |
| `championship_editions` | Championship edition configuration |
| `participants` | Student-athlete registration records |
| `sports` | Sports catalogue |
| `participant_sport_entries` | Participant-to-sport associations |
| `participant_documents` | Participant document metadata |
| `participant_verification_history` | Verification decision history |
| `participant_id_cards` | Participant identification card records |
| `audit_logs` | Centralized audit events |

Additional database entities support biometric enrolment, exemption requests, imports, exports, photo management, administrator invitations and settings history.

### Database Relationships

The following diagram illustrates the conceptual relationships between the principal entities.

```mermaid
erDiagram
    STATES ||--o{ SCHOOLS : contains
    STATES ||--o{ PARTICIPANTS : manages
    STATES ||--o{ ADMIN_MEMBERSHIPS : assigns

    PROFILES ||--o{ ADMIN_MEMBERSHIPS : has

    SCHOOLS ||--o{ PARTICIPANTS : registers

    CHAMPIONSHIP_EDITIONS ||--o{ PARTICIPANTS : includes

    PARTICIPANTS ||--o{ PARTICIPANT_SPORT_ENTRIES : enters
    SPORTS ||--o{ PARTICIPANT_SPORT_ENTRIES : categorizes

    PARTICIPANTS ||--o{ PARTICIPANT_DOCUMENTS : provides
    PARTICIPANTS ||--o{ PARTICIPANT_VERIFICATION_HISTORY : receives
    PARTICIPANTS ||--o{ PARTICIPANT_ID_CARDS : holds
```

This is a conceptual representation rather than a complete physical database schema.

The authoritative database schema is maintained in the Supabase migration files and generated TypeScript database definitions.

### Private Database Schema

The private database schema contains restricted internal resources and functions, including:

- Administrator authorization helpers.
- Dashboard scope resolution.
- Participant readiness evaluation.
- Internal audit event processing.
- Identification card credentials.
- Platform settings.
- Configuration history.
- Administrator preferences.

Private resources are not intended for unrestricted direct access from frontend clients.

### Database Integrity

Database integrity is maintained through applicable:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Database indexes.
- Transactional RPC functions.
- Database triggers.
- Version checks.
- State and edition consistency checks.
- Idempotency controls.
- Controlled archival operations.

---

## Security Architecture

Security is a fundamental requirement of NPCMS because the platform processes student information and restricted administrative records.

### Defence in Depth

```mermaid
flowchart TD
    A[Administrator Request]
    A --> B[Authentication]
    B --> C[Role and Permission Validation]
    C --> D[State Scope Validation]
    D --> E[Input Schema Validation]
    E --> F[Database Authorization]
    F --> G[Business Rule Enforcement]
    G --> H[Controlled Data Access]
    H --> I[Audit Logging]
```

### Authentication

Administrator authentication is handled through Supabase Auth.

Protected application operations require valid authentication and applicable administrator membership.

### Role-Based Access Control

Application permissions are centralized and assigned according to administrator roles.

Representative permissions include:

- `dashboard.view`
- `participants.view`
- `participants.create`
- `participants.update`
- `participants.archive`
- `participants.verify`
- `participants.reject`
- `schools.view`
- `schools.create`
- `biometrics.enroll`
- `biometrics.approve_exemption`
- `documents.upload`
- `imports.create`
- `exports.create`
- `id_cards.generate`
- `administrators.manage_state`
- `audit_logs.view`
- `settings.update`

The application's permission definitions remain the authoritative permission registry.

### Row-Level Security

PostgreSQL Row-Level Security is used to restrict access to applicable database records.

State Administrators are restricted to their assigned geographical scope.

National access is granted only through authorized roles and operations.

### Secure Database Functions

Sensitive business operations are implemented using controlled PostgreSQL functions where appropriate.

Security-definer functions require particular attention because they can bypass ordinary RLS restrictions.

Applicable functions incorporate:

- Explicit authentication checks.
- Administrator role validation.
- State scope validation.
- Restricted execution grants.
- Controlled search paths.
- Input validation.
- Transactional business rules.

### Private Storage

Sensitive files are stored in private Supabase Storage buckets.

Protected storage categories include:

- Participant photographs.
- Participant registration documents.
- Biometric exemption evidence.
- Generated exports.
- Platform branding assets.

File retrieval is performed through authorized application workflows and controlled access mechanisms.

### Credential Management

Privileged credentials and encryption secrets must remain server-side.

The Supabase service-role key must never be exposed to browser code or assigned to a `NEXT_PUBLIC_` environment variable.

### Auditability

Important administrative operations are recorded through structured audit events.

Audit logging supports accountability, operational monitoring and investigation of unauthorized or unexpected activity.

### Security Validation Status

The platform contains substantial security controls, but comprehensive security regression testing, session hardening, storage reconciliation, privacy assessment and national-scale load testing remain required before final production approval.

---

## Project Structure

NPCMS follows a feature-oriented project structure.

```text
npcms/
├── public/
├── docs/
│   └── testing/
├── src/
│   ├── app/
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── participants/
│   │   │   ├── schools/
│   │   │   ├── states/
│   │   │   ├── sports/
│   │   │   ├── verification/
│   │   │   ├── biometrics/
│   │   │   ├── documents/
│   │   │   ├── id-cards/
│   │   │   ├── administrators/
│   │   │   ├── audit-logs/
│   │   │   └── settings/
│   │   ├── api/
│   │   ├── auth/
│   │   └── verify/
│   ├── components/
│   │   └── ui/
│   ├── features/
│   │   ├── auth/
│   │   ├── authorization/
│   │   ├── dashboard/
│   │   ├── participants/
│   │   ├── schools/
│   │   ├── states/
│   │   ├── sports/
│   │   ├── verification/
│   │   ├── biometrics/
│   │   ├── bulk-management/
│   │   ├── imports/
│   │   ├── photos/
│   │   ├── documents/
│   │   ├── exports/
│   │   ├── id-cards/
│   │   ├── administrators/
│   │   ├── audit-logs/
│   │   └── settings/
│   ├── lib/
│   │   └── supabase/
│   └── types/
│       └── database.types.ts
├── supabase/
│   ├── migrations/
│   ├── tests/
│   └── config.toml
├── .env.local
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

The structure above highlights the principal application modules. Individual routes and supporting directories may vary as development progresses.

### Feature Module Convention

Individual feature modules generally follow this organization:

```text
feature/
├── actions/
├── components/
├── constants/
├── hooks/
├── schemas/
├── services/
├── types/
├── utils/
└── __tests__/
```

| Directory | Responsibility |
|---|---|
| `actions` | Server Actions and application operation entry points |
| `components` | Feature-specific user interface |
| `constants` | Shared configuration and constant definitions |
| `hooks` | Client-side data and interaction hooks |
| `schemas` | Runtime input and response validation |
| `services` | Business logic and authorized data access |
| `types` | TypeScript interfaces and type definitions |
| `utils` | Reusable feature-specific helper functions |
| `__tests__` | Automated feature tests |

This structure promotes maintainability, separation of concerns and independent feature development.

---

## Getting Started

### Prerequisites

Before running NPCMS locally, ensure that the following are available:

- Node.js 22 LTS or another compatible supported version.
- npm.
- Git.
- Visual Studio Code or another code editor.
- Access to an authorized Supabase project.
- Supabase CLI.
- Docker Desktop if running Supabase locally.

Verify your development environment:

```bash
node --version
npm --version
git --version
npx supabase --version
```

### Clone the Repository

```bash
git clone <repository-url>
cd npcms
```

Replace `<repository-url>` with the actual NPCMS Git repository URL.

### Install Dependencies

```bash
npm install
```

For reproducible installation using the committed npm lockfile:

```bash
npm ci
```

### Configure Environment Variables

Create a `.env.local` file in the project root.

Windows PowerShell:

```powershell
if (-not (Test-Path ".env.local")) {
    New-Item -ItemType File -Path ".env.local"
}

code .env.local
```

Configure the required environment variables described in the next section.

### Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Administrator access requires an authorized Supabase Auth account and an appropriately configured administrator membership.

---

## Environment Variables

The application requires environment variables for database connectivity, secure server operations, import validation and identification card verification.

### Example Configuration

```dotenv
# Supabase configuration

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co

NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key


# Bulk import security

NPCMS_IMPORT_VALIDATION_SECRET=your-secure-hex-secret


# Identification card security

NPCMS_ID_CARD_ENCRYPTION_KEY=your-secure-hex-encryption-key

NPCMS_VERIFICATION_RATE_LIMIT_SECRET=your-secure-hex-secret


# Public application URL

NPCMS_PUBLIC_APP_URL=http://localhost:3000
```

### Environment Variable Reference

| Variable | Purpose | Visibility |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project endpoint | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase client authentication | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged server-side operations | Private |
| `NPCMS_IMPORT_VALIDATION_SECRET` | Import validation integrity | Private |
| `NPCMS_ID_CARD_ENCRYPTION_KEY` | Identification card credential encryption | Private |
| `NPCMS_VERIFICATION_RATE_LIMIT_SECRET` | Verification rate-limit identifier protection | Private |
| `NPCMS_PUBLIC_APP_URL` | Application base URL for public verification | Non-secret |

### Generating Secure Secrets

Generate a cryptographically secure 32-byte hexadecimal secret using Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Run the command independently for each required secret.

Do not reuse the same secret for unrelated security mechanisms.

### Environment Security Rules

- Never commit `.env.local`.
- Never commit production credentials.
- Never expose service-role credentials to the frontend.
- Use separate secrets for development and production.
- Restrict access to production environment variables.
- Preserve existing production encryption keys unless performing a controlled key rotation.
- Do not regenerate deployed encryption keys during routine configuration updates.

Changing the identification card encryption key without a migration or rotation strategy may make existing encrypted credentials inaccessible.

---

## Database Configuration

### Supabase Authentication

Authenticate the Supabase CLI:

```bash
npx supabase login
```

### Link an Authorized Supabase Project

```bash
npx supabase link --project-ref <project-reference>
```

Use the appropriate development, staging or production project reference.

Production database access should be restricted to authorized maintainers.

### Local Supabase Development

Start Docker Desktop before running:

```bash
npx supabase start
```

Inspect local services:

```bash
npx supabase status
```

Stop the local Supabase environment:

```bash
npx supabase stop
```

### Database Migrations

Database changes must be maintained through version-controlled migration files.

Create a migration:

```bash
npx supabase migration new descriptive_migration_name
```

Review migration history:

```bash
npx supabase migration list --remote
```

Preview pending remote changes:

```bash
npx supabase db push --remote --dry-run
```

Apply approved migrations:

```bash
npx supabase db push --remote
```

Always confirm the linked project before applying migrations.

Remote migration commands must not be used casually against production environments.

### Local Database Reset

For disposable local development environments:

```bash
npx supabase db reset
```

**Warning:** Database reset operations can destroy existing data. Never reset a production database.

### Generate TypeScript Database Types

The application uses generated Supabase database definitions to maintain consistency between PostgreSQL and TypeScript.

Windows PowerShell:

```powershell
$generatedTypes = npx supabase gen types typescript `
    --remote=<project-reference> `
    --schema public

if ($LASTEXITCODE -ne 0) {
    throw "Supabase type generation failed."
}

$content = $generatedTypes -join "`n"

if (-not $content.Contains("export type Database")) {
    throw "Invalid generated database definitions."
}

$content | Set-Content `
    -Path "src/types/database.types.ts" `
    -Encoding utf8
```

Verify that all newly introduced database functions and entities appear in the generated definitions before continuing development.

### Migration Management Rules

- Never delete successfully applied migration files.
- Do not silently modify migrations that have already been deployed.
- Introduce corrective migrations for deployed database changes.
- Review destructive operations before execution.
- Validate migration history and actual database objects.
- Regenerate database types after schema changes.
- Maintain backups before significant production migrations.

Matching migration history alone does not prove that every expected database function or table exists.

---

## Testing and Quality Assurance

NPCMS uses multiple validation layers to improve application reliability.

### Available Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the production build |
| `npm run start` | Run the production build locally |
| `npm run lint` | Execute lint checks |
| `npx tsc --noEmit` | Execute TypeScript validation |
| `npm run test:run` | Execute the configured automated test suite |
| `npx vitest run` | Execute Vitest tests |

### Feature-Specific Testing

Run dashboard tests:

```bash
npx vitest run src/features/dashboard
```

Run settings tests:

```bash
npx vitest run src/features/settings
```

Run identification card tests:

```bash
npx vitest run src/features/id-cards
```

Run an individual test file:

```bash
npx vitest run path/to/test-file.test.ts
```

### Database Testing

Database regression tests are maintained under:

```text
supabase/tests/
```

These tests cover applicable:

- Database function execution permissions.
- Row-level authorization.
- Cross-state isolation.
- Unauthenticated request rejection.
- Settings integrity.
- Dashboard authorization.
- Transactional business rules.
- Database performance benchmarks.

SQL tests should be executed against a controlled environment using appropriate test accounts and fixtures.

### Security Testing Requirements

The final security assessment must include:

- Anonymous access attempts.
- Unauthorized role escalation.
- Cross-state access attempts.
- Direct RPC access.
- Inactive administrator access.
- Session revocation.
- Private storage access.
- Invalid import payloads.
- Unauthorized verification attempts.
- QR credential manipulation.
- Rate-limit enforcement.
- Cache isolation between administrator accounts.
- Sensitive data exposure checks.

### Performance Testing Requirements

Performance testing must evaluate:

- Participant registration throughput.
- Database query execution time.
- National dashboard aggregation.
- State-specific analytics.
- Bulk registration processing.
- Concurrent photo uploads.
- Report generation.
- Bulk identification card generation.
- Concurrent administrator sessions.

### Pre-Commit Validation

Before committing significant changes, run:

```bash
npm run test:run
npx tsc --noEmit
npm run lint
npm run build
git diff --check
```

A successful production build confirms compilation and build compatibility. It does not independently establish security, correctness or production readiness.

---

## Deployment

NPCMS is designed for deployment using Vercel and Supabase.

### Deployment Architecture

```mermaid
flowchart TD
    A[GitHub Repository]
    A --> B[Vercel Build and Deployment]
    B --> C[Next.js Application]

    C --> D[Supabase Auth]
    C --> E[Supabase PostgreSQL]
    C --> F[Supabase Private Storage]

    G[Authorized Administrators] --> C
    H[Public QR Verification Users] --> C
```

### Deployment Procedure

1. Push approved application changes to the Git repository.
2. Connect the repository to Vercel.
3. Configure the correct Next.js project settings.
4. Configure the required production environment variables.
5. Review and apply approved database migrations.
6. Regenerate database types where necessary.
7. Deploy the application.
8. Verify administrator authentication.
9. Verify protected administrative routes.
10. Verify database authorization.
11. Verify private storage operations.
12. Verify public QR validation.
13. Complete production smoke tests.

### Production Application URL

Set the production application URL:

```dotenv
NPCMS_PUBLIC_APP_URL=https://your-production-domain.com
```

This URL must correspond to the intended public verification domain.

### Supabase Authentication Configuration

Configure the appropriate production authentication settings, including:

- Site URL.
- Authorized redirect URLs.
- Email delivery settings.
- Administrator invitation redirects.
- Password recovery redirects.
- Session and password security policies.

### Production Release Requirements

Production approval requires:

- Comprehensive security assessment.
- Database migration review.
- Production environment validation.
- Secure administrator account provisioning.
- SMTP configuration.
- Backup and recovery procedures.
- Monitoring and error reporting.
- User acceptance testing.
- Privacy and biometric compliance review.
- Administrator training.
- Stakeholder approval.

---

## Development Workflow

### Branching Strategy

The following branching convention is recommended:

```text
main
develop
feature/<feature-name>
fix/<issue-name>
security/<security-improvement>
```

Example:

```bash
git checkout -b feature/dashboard-analytics
```

### Commit Convention

NPCMS follows descriptive conventional commit messages.

| Prefix | Purpose |
|---|---|
| `feat` | New application functionality |
| `fix` | Bug correction |
| `refactor` | Internal code restructuring |
| `test` | Automated testing |
| `docs` | Documentation |
| `perf` | Performance optimization |
| `chore` | Development and maintenance tasks |
| `build` | Build configuration changes |
| `ci` | Continuous integration configuration |

Examples:

```bash
git commit -m "feat: implement secure participant registration"
```

```bash
git commit -m "fix: enforce state-specific participant authorization"
```

```bash
git commit -m "test: add dashboard security regression tests"
```

### Development Principles

- Maintain strict TypeScript compatibility.
- Validate external input using runtime schemas.
- Keep business logic separate from presentation components.
- Enforce authorization on the server and database.
- Avoid exposing privileged database credentials.
- Prefer transactional operations for critical workflows.
- Maintain migration history.
- Avoid relying on mock data for production operations.
- Preserve administrator and state-specific cache isolation.
- Document architectural and security decisions.
- Include appropriate tests for new functionality.

---

## Implementation Roadmap

NPCMS is being developed through structured implementation phases.

### Phase 1 — Project Foundation

- Project initialization.
- Technology stack configuration.
- Application architecture.
- Design system.
- Dashboard layout.
- Navigation.
- Responsive interface.
- Theme management.

### Phase 2 — Administrative Interface

- Participant management interface.
- School and state management.
- Sports and championship management.
- Verification and biometric interfaces.
- Bulk data management.
- Document management.
- Identification card interface.
- Administrator management.
- Audit logs and settings.

### Phase 3 — Backend Integration and Operational Functionality

| Phase | Description | Status |
|---|---|---|
| 3.1 | Backend architecture and integration foundation | Implemented |
| 3.2 | Authentication | Implemented |
| 3.3 | Role-based access control | Implemented |
| 3.4 | Participant, school and state database integration | Implemented |
| 3.5 | Secure storage and document management | Implemented |
| 3.6 | Biometrics and participant verification | Application implementation complete |
| 3.7 | Bulk registration and photo management | Implemented |
| 3.8 | Reporting and data exports | Implemented |
| 3.9 | Identification cards and QR verification | Implemented |
| 3.10 | Administrator management | Implemented |
| 3.11 | Centralized audit logging | Implemented |
| 3.12 | Platform settings and championship configuration | Implemented |
| 3.13 | Live dashboard analytics | Final integration and validation |
| 3.14 | Security hardening and performance optimization | Pending |
| 3.15 | Production deployment and handover | Pending |

Implementation status indicates development progress and does not constitute independent production certification.

### Phase 3.14 — Comprehensive Security Hardening

- 3.14.1 — Comprehensive RLS and RPC security audit.
- 3.14.2 — Authentication, session and account security.
- 3.14.3 — API security, rate limiting and input validation.
- 3.14.4 — Storage security and orphaned file management.
- 3.14.5 — Database indexing and query optimization.
- 3.14.6 — Frontend performance and cache security.
- 3.14.7 — Error monitoring, resilience and operational logging.
- 3.14.8 — Data privacy, retention and biometric safeguards.
- 3.14.9 — Comprehensive security and load testing.

### Phase 3.15 — Production Deployment and Handover

- 3.15.1 — Production environment configuration.
- 3.15.2 — Production database and migration review.
- 3.15.3 — Vercel production deployment.
- 3.15.4 — SMTP and administrator invitation configuration.
- 3.15.5 — Database backups and disaster recovery.
- 3.15.6 — Comprehensive user acceptance testing.
- 3.15.7 — Administrator documentation and training.
- 3.15.8 — Final production readiness assessment.
- 3.15.9 — Official launch and project handover.

---

## Known Limitations

The following areas require additional implementation, validation or operational decisions before production approval.

### Biometric Hardware

The application-level biometric workflow and integration interfaces are implemented. Production fingerprint capture remains dependent on approved hardware selection, SDK integration and authenticity validation.

### Administrator Invitations

Production SMTP configuration, invitation acceptance hardening and complete account recovery validation remain outstanding.

### Security Hardening

A comprehensive review of database RLS policies, RPC permissions, authentication sessions, privileged operations and storage access remains necessary.

### Dashboard Performance

Participant readiness calculations are currently evaluated by multiple dashboard aggregation functions.

Further optimization and realistic national-scale benchmarking are required.

### Audit Visibility

Dashboard operational activity authorization must be fully aligned with centralized audit visibility rules.

### Storage Lifecycle

Physical deletion, expired file cleanup, orphaned storage reconciliation and retention enforcement require additional operational validation.

### Historical Analytics

Some historical championship statistics reflect current record statuses rather than immutable point-in-time snapshots.

### Production Monitoring

Centralized monitoring, alerting, incident response and disaster recovery procedures require final configuration.

### Physical Identification Cards

Physical printing, card dimensions, print quality, duplex alignment and QR scanning reliability must be validated with the intended production equipment.

---

## Data Privacy and Protection

NPCMS processes personal information relating to school participants, including potentially sensitive information concerning minors.

Privacy and security requirements must therefore be incorporated into both technical implementation and operational governance.

### Data Protection Principles

The platform should operate according to:

- Lawful and transparent data processing.
- Purpose limitation.
- Data minimization.
- Accuracy.
- Restricted access.
- Secure storage.
- Appropriate retention periods.
- Accountability.
- Controlled data deletion.

### Applicable Regulatory Framework

Production operation must be assessed against applicable Nigerian data protection requirements, including the Nigeria Data Protection Act 2023 and relevant regulatory guidance.

### Biometric Data Protection

Biometric information requires heightened safeguards.

Before production biometric processing begins, the responsible organization should establish:

- An appropriate lawful basis for processing.
- A documented biometric processing purpose.
- A Data Protection Impact Assessment where required.
- Appropriate notices and safeguards for minors.
- Secure biometric template handling.
- Access restrictions.
- Retention and deletion policies.
- Hardware and service-provider security assessments.
- Incident response procedures.

### Repository Data Protection

The source repository must never contain:

- Real participant registration datasets.
- Student passport photographs.
- Signed registration documents.
- Fingerprint images or biometric templates.
- Production database dumps.
- Administrator passwords.
- Supabase service-role credentials.
- Encryption keys.
- Private verification credentials.

Only synthetic or appropriately anonymized datasets should be used for development demonstrations and automated tests.

### Vulnerability Reporting

Security vulnerabilities should be reported privately to the authorized project maintainers.

Do not publish sensitive vulnerability details, production credentials or participant information in public GitHub issues.

---

## Contribution Guidelines

Contributors should follow the established application architecture and development conventions.

### Contribution Process

1. Obtain authorization to access the repository.
2. Review the existing implementation and documentation.
3. Create a dedicated development branch.
4. Implement the proposed changes.
5. Add or update relevant tests.
6. Run TypeScript, lint and production build checks.
7. Review security and database implications.
8. Submit the changes for review.
9. Apply database migrations only through approved procedures.

### Code Review Requirements

Changes should be reviewed for:

- Functional correctness.
- Type safety.
- Authorization enforcement.
- State isolation.
- Database integrity.
- Performance.
- Accessibility.
- Responsive behaviour.
- Error handling.
- Maintainability.
- Data privacy implications.

Changes involving authentication, biometrics, verification, identification card credentials or privileged database operations require particular scrutiny.

---

## Documentation

Additional technical and operational documentation is maintained within:

```text
docs/
```

Testing documentation is maintained within:

```text
docs/testing/
```

The documentation includes applicable:

- User acceptance testing guides.
- Security regression test procedures.
- Database integration validation.
- Dashboard testing procedures.
- Release checklists.
- Feature-specific validation requirements.

Database migrations and SQL regression tests are maintained within:

```text
supabase/
```

---

## Project Status

**Current development stage:** Final dashboard integration, security hardening and production preparation.

**Target championship edition:** National Principal Cup 2027.

The major administrative modules have been implemented, including participant management, school management, authentication, authorization, biometric workflows, verification, document management, bulk registration, reporting, identification cards, audit logging, platform settings and dashboard analytics.

The remaining development work focuses on comprehensive security validation, performance optimization, production infrastructure, operational readiness and stakeholder handover.

The platform must not be considered fully production-ready until the outstanding security, privacy, hardware and operational requirements have been satisfactorily addressed.

---

## Licence

The licensing and distribution terms of NPCMS are subject to the approval of the project owner and relevant stakeholders.

No open-source licence is asserted by this README.

Unauthorized access, distribution or use of restricted participant information and production credentials is prohibited.

---

## Acknowledgements

NPCMS is built using established open-source technologies and modern software engineering practices to support the digital transformation of school sports administration in Nigeria.

The project aims to promote administrative efficiency, accountability, transparency, participant integrity and sustainable management of national school sports competitions.

---

**National Principal Cup Management System (NPCMS)**

*Centralized Administration. Secure Verification. Transparent Operations.*
