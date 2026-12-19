# Testing Report — Lead Management System

## Environment Summary

- **Frontend Tooling (`node` v26.13.1, `npm` 11.20.0):** Installed and verified.
- **Backend Tooling (`php`, `composer`, `mysql`):** Not installed on this machine at the time of testing.
  - Because `php`, `composer`, and `mysql` are missing, **backend unit/API tests and end-to-end browser tests against `http://localhost:8080` could not be executed** and are honestly marked **Not Executed (Blocked)** below.

---

## Executed Checks

| ID | Test Scenario | Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| FE-01 | Frontend production build | Run `npm --prefix frontend run build` | Vite builds production bundle with 0 errors | Built `113` modules in `503ms` (`dist/index.html`, CSS `311.94 kB`, JS `470.41 kB`) | **Pass** |
| FE-02 | Frontend static lint | Run `npm --prefix frontend run lint` | `oxlint` completes with 0 errors | Finished in `104ms` on `31` files: `0` errors, `7` warnings | **Pass** |

---

## API & Functional Test Matrix (Ready to Execute Once PHP, Composer & MySQL Are Installed)

Import [Lead_Management_System.postman_collection.json](postman/Lead_Management_System.postman_collection.json) and [Lead_Management_System.postman_environment.json](postman/Lead_Management_System.postman_environment.json) into Postman, or run the `curl.exe` commands after starting `php spark serve --port 8080`.

| ID | Test Scenario | Test Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| API-01 | Health endpoint | `GET /api/health` | HTTP `200` with `{ success: true, data: { status: "ok" } }` | Not executed (PHP not installed) | **Not Executed** |
| AUTH-01 | Valid login | `POST /api/auth/login` with `admin@lms.com` / `Password@123` | HTTP `200`, signed JWT `token`, `user` without `password` | Not executed (PHP/MySQL not installed) | **Not Executed** |
| AUTH-02 | Incorrect password | `POST /api/auth/login` with wrong password | HTTP `401`, `"Invalid email or password."` | Not executed | **Not Executed** |
| AUTH-03 | Inactive account | Set `is_active = 0` on user, call `POST /api/auth/login` and `GET /api/auth/me` | HTTP `403` on login, HTTP `401` on `me` | Not executed | **Not Executed** |
| AUTH-04 | Missing / expired token | Call `GET /api/auth/me` without header or with expired JWT | HTTP `401` | Not executed | **Not Executed** |
| AUTH-05 | Non-admin accessing admin API | Call `GET /api/admin/users` using `user` or `manager` token | HTTP `403 Forbidden` | Not executed | **Not Executed** |
| ADM-01 | Last active admin protection | Attempt to deactivate or demote the only active `admin` via `PUT`/`PATCH` | HTTP `409 Conflict` | Not executed | **Not Executed** |
| ADM-02 | Referenced source/status delete | Call `DELETE /api/admin/sources/1` or `statuses/1` | HTTP `409 Conflict` suggesting deactivation instead | Not executed | **Not Executed** |
| LEAD-01 | Create lead & initial history | `POST /api/leads` with valid fields (`name`, `country_code`, `phone`, `source_id`, `status_id`) | HTTP `201`, `created_by` set from JWT, initial row inserted in `follow_ups` | Not executed | **Not Executed** |
| LEAD-02 | Duplicate phone rejection | `POST /api/leads` with existing `(country_code, phone)` (including soft-deleted) | HTTP `409 Conflict` | Not executed | **Not Executed** |
| LEAD-03 | Invalid inputs | `POST /api/leads` with `country_code: "91"`, `phone: "123"`, or inactive `source_id` | HTTP `422` with field `errors` | Not executed | **Not Executed** |
| LEAD-04 | Role-based lead isolation | Manager/User calls `GET /api/leads/:id` for an out-of-scope lead | HTTP `403 Forbidden` | Not executed | **Not Executed** |
| LEAD-05 | Combined filters & pagination | `GET /api/leads?search=Aarav&source_id=1&status_id=2&page=1&limit=5` | HTTP `200` with `leads` and accurate `pagination` metadata | Not executed | **Not Executed** |
| LEAD-06 | Soft delete | `DELETE /api/leads/:id`, then `GET /api/leads/:id` | `DELETE` returns `200`; subsequent `GET` returns `404`; `deleted_at` is set in DB | Not executed | **Not Executed** |
| FU-01 | Follow-up status update & transaction | `POST /api/leads/:id/follow-ups` with valid `status_id`, `type`, `message` | HTTP `201`, `follow_ups` inserted with DB `old_status_id`, `leads.status_id` updated | Not executed | **Not Executed** |
| FU-02 | Follow-up without status change | `POST /api/leads/:id/follow-ups` with same `status_id` | HTTP `201`, history entry created with `old_status_id == new_status_id` | Not executed | **Not Executed** |
| FU-03 | Lead history timeline | `GET /api/leads/:id/history` | HTTP `200`, ordered latest first (`created_at DESC, id DESC`) | Not executed | **Not Executed** |
| DASH-01 | Role-scoped dashboard | `GET /api/dashboard` as Admin, Manager, and User | Counts reflect Admin (all), Manager (team), User (own); 0-lead statuses included | Not executed | **Not Executed** |
| CSV-01 | Normal user import/export restriction | Normal user calls `POST /api/leads/import` or `GET /api/leads/export` | HTTP `403 Forbidden` | Not executed | **Not Executed** |
| CSV-02 | CSV import validation & summary | Upload CSV with valid, duplicate, inactive source, invalid status, and missing columns | HTTP `200` with `total`, `imported`, `duplicate`, `invalid`, and row `errors` | Not executed | **Not Executed** |
| CSV-03 | Filtered CSV export & formula safety | `GET /api/leads/export?source_id=1` with cells starting with `=`, `+`, `-`, `@` | HTTP `200` CSV download, formula cells prefixed with `'`, deleted leads excluded | Not executed | **Not Executed** |
