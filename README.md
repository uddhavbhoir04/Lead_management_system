# Lead Management System

A full-stack **Lead Management System (LMS)** built with **React (Vite)**, **CodeIgniter 4 (PHP)**, and **MySQL 8**, featuring JWT authentication, role-based access control (Admin, Manager, User), transactional follow-up history, aggregated dashboard analytics, and CSV import/export.

---

## 1. Project Overview

The Lead Management System helps sales teams capture, track, and follow up on customer leads across multiple channels (`Website`, `Facebook`, `Other`) while preserving a complete, immutable audit trail of every status change and interaction.

---

## 2. Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript (ES6+), Bootstrap 5, Bootstrap Icons, React Router DOM 7, Axios
- **Backend:** CodeIgniter 4 REST API (PHP 8.1+), `firebase/php-jwt`
- **Database:** MySQL 8 (InnoDB, `utf8mb4`)

---

## 3. Features

- **Authentication & RBAC:** Signed HS256 JWT login, `AuthFilter` (DB-backed active user check), `RoleFilter` (`admin`, `manager`, `user`), React `AuthContext`, `ProtectedRoute`, and `RoleRoute`.
- **Admin Management:** CRUD for Users (search, role/status filters, last-active-admin protection), Teams (create/edit, assign managers/users), Sources, and Statuses (safe delete vs. deactivation).
- **Lead Management CRUD:** Paginated, multi-filter lead listing (`search`, `source_id`, `status_id`, `created_by`, `start_date`, `end_date`), phone normalization, duplicate prevention, and soft delete.
- **Follow-ups & Immutable History:** Transactional follow-up logging with `SELECT ... FOR UPDATE` row locking, status transitions, and latest-first timeline.
- **Role-Scoped Dashboard:** Backend-aggregated KPIs (`COUNT` + `GROUP BY`), status progress chart, source breakdown, recent leads, and upcoming follow-ups.
- **CSV Import & Export:** Template download, UTF-8 BOM handling, 2 MB / 1000-row cap, row-level validation summary, and formula-injection-safe CSV export.

---

## 4. Folder Structure

```text
Lead_Management_System/
├── frontend/                  # React + Vite application (port 5173)
│   ├── src/
│   │   ├── components/        # Layout, guards, modals, forms, dashboard widgets
│   │   ├── context/           # AuthContext.jsx
│   │   ├── pages/             # Login, Dashboard, Leads, Admin pages
│   │   ├── services/          # api.js (Axios instance + named API handlers)
│   │   └── styles/            # crm.css
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── backend/                   # CodeIgniter 4 REST API (port 8080)
│   ├── app/
│   │   ├── Config/            # Routes.php, Filters.php
│   │   ├── Controllers/Api/   # Auth, Dashboard, FollowUp, Health, Lead, LeadCsv, Source, Status, Team, User
│   │   ├── Database/
│   │   │   ├── Migrations/    # 6 table migrations
│   │   │   └── Seeds/         # DatabaseSeeder + 6 seeders
│   │   ├── Filters/           # CorsFilter, AuthFilter, RoleFilter
│   │   ├── Helpers/           # lead_access_helper.php
│   │   └── Models/            # Team, User, Source, Status, Lead, FollowUp
│   └── .env.example
├── database/
│   ├── init.sql               # Minimal DB creation script
│   └── schema_and_seed.sql    # Full MySQL 8 schema + sample data
├── postman/
│   ├── Lead_Management_System.postman_collection.json
│   └── Lead_Management_System.postman_environment.json
├── .gitignore
├── INTERVIEW_GUIDE.md
├── TESTING.md
└── README.md
```

---

## 5. System Prerequisites

- **Node.js** (v18+ LTS) and **npm**
- **PHP** (8.1+) with `intl`, `mbstring`, `mysqli`, `curl`, `openssl` extensions enabled
- **Composer**
- **MySQL 8**

---

## 6. Frontend Installation

```powershell
cd frontend
copy .env.example .env
npm install
```

---

## 7. Backend Installation

Because `backend/app/` already contains the custom CodeIgniter 4 application files, initialize the CodeIgniter 4 framework into a temporary directory, copy it into `backend/`, and install `firebase/php-jwt`:

```powershell
composer create-project codeigniter4/appstarter backend_temp
Copy-Item -Path backend_temp\* -Destination backend\ -Recurse -Force
Remove-Item -Path backend_temp -Recurse -Force

cd backend
composer require firebase/php-jwt
copy .env.example .env
```

---

## 8. MySQL Database Setup

Create the database using `database/init.sql` (if using CodeIgniter migrations) or import the full schema + sample data directly via `database/schema_and_seed.sql`:

```powershell
# Option A: Empty database (then run CI4 migrations & seeders)
mysql -u root -p < database/init.sql

# Option B: Direct full schema + sample data import
mysql -u root -p < database/schema_and_seed.sql
```

---

## 9. Environment Variables

**Frontend (`frontend/.env.example`):**
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

**Backend (`backend/.env.example`):**
```env
CI_ENVIRONMENT = development
app.baseURL = 'http://localhost:8080/'
database.default.hostname = localhost
database.default.database = lead_management_system
database.default.username = root
database.default.password =
database.default.DBDriver = MySQLi
database.default.port = 3306
JWT_SECRET = 'replace-with-a-long-random-secret-key-at-least-32-chars'
JWT_EXPIRATION = 3600
FRONTEND_URL = 'http://localhost:5173'
```

---

## 10. Migration and Seeder Commands

From `backend/`:

```powershell
php spark migrate
php spark db:seed DatabaseSeeder
```

---

## 11. Running the Applications

**Backend (port 8080):**
```powershell
cd backend
php spark serve --port 8080
```

**Frontend (port 5173):**
```powershell
cd frontend
npm run dev
```

---

## 12. Sample Login Credentials

**When seeded via `php spark db:seed DatabaseSeeder` (password: `Password@123`):**

| Role | Name | Email | Team |
| :--- | :--- | :--- | :--- |
| `admin` | System Admin | `admin@lms.com` | Global |
| `manager` | Rohan Sharma | `rohan.manager@lms.com` | Sales Team North |
| `manager` | Priya Nair | `priya.manager@lms.com` | Sales Team South |
| `user` | Amit Verma | `amit@lms.com` | Sales Team North |
| `user` | Neha Gupta | `neha@lms.com` | Sales Team North |
| `user` | Karthik Reddy | `karthik@lms.com` | Sales Team South |
| `user` | Sneha Patil | `sneha@lms.com` | Sales Team South |

*(Note: If imported directly via `database/schema_and_seed.sql`, the sample bcrypt password is `password`.)*

---

## 13. API Documentation

Import `postman/Lead_Management_System.postman_collection.json` and `postman/Lead_Management_System.postman_environment.json` into Postman.

- **Public:** `GET /api/health`, `POST /api/auth/login`
- **Authenticated (`auth`):**
  - `GET /api/auth/me`
  - `GET /api/dashboard`
  - `GET /api/lookup/sources`, `GET /api/lookup/statuses`, `GET /api/lookup/users`
  - `GET /api/leads`, `POST /api/leads`, `GET /api/leads/:id`, `PUT /api/leads/:id`, `DELETE /api/leads/:id`
  - `POST /api/leads/:id/follow-ups`, `GET /api/leads/:id/history`
- **Manager & Admin (`auth`, `role:admin,manager`):**
  - `POST /api/leads/import`, `GET /api/leads/export`, `GET /api/leads/import-template`
- **Admin Only (`auth`, `role:admin`):**
  - `/api/admin/users`, `/api/admin/teams`, `/api/admin/sources`, `/api/admin/statuses`

---

## 14. Database Design

Six InnoDB tables (`teams`, `users`, `sources`, `statuses`, `leads`, `follow_ups`):
- `users.team_id` → `teams.id` (`ON DELETE SET NULL`)
- `leads.source_id` → `sources.id`, `leads.status_id` → `statuses.id`, `leads.created_by` → `users.id` (`ON DELETE RESTRICT`)
- `follow_ups.lead_id` → `leads.id`, `old_status_id` & `new_status_id` → `statuses.id`, `created_by` → `users.id` (`ON DELETE RESTRICT`)
- `leads` uses `deleted_at` for soft deletes and `UNIQUE KEY uq_leads_country_phone (country_code, phone)`.

---

## 15. Role-Based Access Rules

Implemented in `backend/app/Helpers/lead_access_helper.php`:
- **Admin:** Accesses all leads and all `/api/admin/*` management APIs.
- **Manager:** Accesses leads created by users in their own `team_id` (plus their own leads) and can import/export CSVs within team scope.
- **User:** Accesses only leads where `leads.created_by === user.id`. Cannot import/export CSVs or access `/api/admin/*`.

---

## 16. Duplicate Prevention Logic

- `country_code` is normalized to `+<digits>` and `phone` has spaces, hyphens, parentheses, and dots stripped before validation (`7–15` digits).
- `LeadController` and `LeadCsvController` check `LeadModel::withDeleted()` for `(country_code, phone)` so even soft-deleted leads block duplicates.
- MySQL enforces `UNIQUE KEY uq_leads_country_phone (country_code, phone)` at the database level.

---

## 17. Transaction Implementation

- `LeadController::create()` wraps lead insertion + initial `follow_ups` entry in `transBegin()` / `transCommit()` / `transRollback()`.
- `FollowUpController::create()` uses `transBegin()`, locks the lead row with `SELECT ... FOR UPDATE`, reads `old_status_id` from the locked row, inserts into `follow_ups`, and updates `leads.status_id` atomically.

---

## 18. CSV Import/Export Rules

- **Import:** `.csv` only, `<= 2 MB`, `<= 1000` rows, UTF-8 BOM stripped, `fgetcsv()` parsing, exact headers `name,country_code,phone,source,status`, row-level error reporting, per-lead transactions, and privacy-safe duplicate messages.
- **Export:** Applies role scope and all active filters, excludes soft-deleted leads, uses `fputcsv()`, and protects against CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).

---

## 19. Security Decisions

- Passwords hashed with `password_hash()` and verified with `password_verify()`; password hashes are never returned in API responses.
- `AuthFilter` checks DB `is_active` on every request.
- `created_by` is always taken from `$this->request->authUser['id']`.
- Demo JWT is stored in `sessionStorage` (cleared on tab close); for production, prefer `HttpOnly`, `SameSite` cookies with CSRF protection to mitigate XSS risks.

---

## 20. Known Limitations

- `php`, `composer`, and `mysql` were not installed in the development environment used to generate this codebase, so backend runtime initialization (`composer create-project`, `php spark migrate`, `php spark db:seed`) and live API tests in `TESTING.md` remain **Not Executed**.
- Because `composer create-project` was not run, `backend/composer.lock` does not exist yet (it will be generated when you run `composer require firebase/php-jwt`).
