# Attendance Management System - Project Report

## 1. Executive Summary

This project delivers a lightweight Attendance Management System consisting of:

- A Node.js (Express) backend exposing REST endpoints for managing employees, attendance, and leave requests.
- A MySQL database for persistent storage.
- A static frontend (HTML/CSS/JS) served by Express to perform CRUD operations, mark attendance, bulk import data, and view reports.

Business value:
- Faster attendance capture and reporting
- Bulk import capability to onboard historical data
- Simple UI for HR and managers

## 2. Architecture

- Browser (User) -> Frontend (static files served by Express) -> API (Express routes) -> MySQL (mysql2/promise)
- File uploads handled by `multer`, Excel parsing via `xlsx`.

## 3. Tech Stack

- Node.js (v18+ recommended)
- Express
- MySQL
- mysql2/promise
- multer (file upload)
- xlsx (Excel parsing)
- Plain HTML/CSS/JS frontend

## 4. Key Features and Endpoints

### User management
- POST `/users` — Create employee with manual `emp_id` and `emp_name`.
- GET `/users` — List all employees.

### Attendance
- POST `/present` — Mark employee present (accepts `emp_id`).
- POST `/absent` — Mark employee absent (accepts `emp_id`).
- GET `/attendance/present` — List present records (joins `employees` table to show `emp_name`).
- GET `/attendance/absent` — List absent records.

### Leave
- POST `/leave` — Apply for leave (`emp_id`, `leave_type`, `leave_from`, `leave_to`, optional `leave_reason`).
- GET `/leave` — List leave requests.
- GET `/leave/:id` — Get single leave request.

### Bulk Import
- POST `/bulk/users` — Upload Excel/CSV to create multiple employees (columns: `emp_id`, `emp_name`).
- POST `/bulk/attendance` — Upload Excel/CSV to create attendance records (columns: `emp_id`, `attendance_type`, `attendance_date`).

## 5. Database Schema (summary)

- `employees(emp_id PK, emp_name)`
- `attendance(id PK auto, emp_id FK, attendance_type, attendance_date)`
- `leave_requests(leave_id PK auto, emp_id FK, leave_type, leave_reason, leave_from, leave_to, applied_on)`

> Note: adjust column types (e.g., DATETIME for `attendance_date`) to fit.

## 6. Frontend

Files in `public/`:
- `index.html` — Single-page UI with sections for dashboard, employees, attendance, leave, bulk import, reports.
- `css/styles.css` — Styling and responsive layout.
- `js/app.js` — Frontend logic: API calls, DOM updates, bulk import handling, click navigation from dashboard.

Highlights:
- Dashboard stat cards are clickable and navigate to filtered views.
- Bulk import UI accepts Excel/CSV and shows a results summary.

## 7. How to Run Locally

1. Install dependencies:

```powershell
npm install
```

2. Start the server:

```powershell
npm start
```

3. Open the UI:

```
http://localhost:3000
```

4. Test endpoints via Postman (examples):
- POST `/users` with `{ "emp_id": "EMP001", "emp_name": "John Doe" }`
- POST `/present` with `{ "emp_id": "EMP001" }`

## 8. Configuration & Environment

- Move hard-coded DB credentials in `app.js` to environment variables. Example `.env` keys:
  - DB_HOST
  - DB_USER
  - DB_PASS
  - DB_NAME

## 9. Security & Hardening

- Add authentication (JWT or session-based) and role-based access control.
- Validate and sanitize inputs.
- Serve over HTTPS in production.
- Limit upload size and scan files.

## 10. Next Steps & Recommendations

1. Add user login + roles (Admin/HR/Employee).
2. Add date-range filters and export options for reports.
3. Containerize the application and add CI/CD pipelines.
4. Implement DB migrations and backups.
5. Add tests for API endpoints.

## 11. Appendix

- Key files: `app.js`, `public/index.html`, `public/js/app.js`, `docs/presentation.md`, `docs/report.md`.

---

Prepared by: Development Team
Date: 2025-11-20
