% Attendance Management System
% Prepared for Management
% Project Presentation

# Slide 1: Title

**Attendance Management System**

Brief: A lightweight Node.js + MySQL attendance API with a responsive frontend for marking attendance, managing employees, and bulk imports from Excel.

---

# Slide 2: Agenda

- Project overview
- Architecture & tech stack
- Key features & endpoints
- Frontend demo
- Bulk import (Excel)
- How to run
- Next steps & recommendations

---

# Slide 3: Project Overview

- Purpose: Simplify employee attendance capture and leave management.
- Users: HR, Team leads, Employees (view-only)
- Goals: Fast CRUD for employees, mark present/absent, apply leave, bulk import/export, reports.

Speaker notes: Emphasize business value — reduced manual work, accurate attendance logs, quick reports.

---

# Slide 4: Architecture & Tech Stack

- Backend: Node.js (Express), ES modules
- Database: MySQL (mysql2/promise)
- Frontend: Static HTML/CSS/JS served by Express
- File upload & Excel parsing: multer + xlsx
- Deployment: Run as Node process; can be containerized

Diagram (verbal): Browser -> Frontend (static) -> API (Express) -> MySQL

---

# Slide 5: API Endpoints (Core)

- POST /users — Create user (manual emp_id)
- GET /users — List employees
- POST /present — Mark present
- POST /absent — Mark absent
- POST /leave — Apply leave
- GET /leave, GET /leave/:id — View leave requests

---

# Slide 6: Bulk Import & Templates

- POST /bulk/users — Upload Excel to create many employees
- POST /bulk/attendance — Upload Excel to create attendance records
- Templates available in UI (CSV) for easy population

Speaker notes: Show sample template and highlight validation (duplicate emp_id check, employee existence check for attendance).

---

# Slide 7: Frontend Features

- Dashboard with clickable stat cards
- Employee management (add/list)
- Attendance (mark present/absent + view lists)
- Leave application & list
- Bulk import UI with results and templates

---

# Slide 8: Demo Steps

1. Start server: `npm install` and `npm start`
2. Open `http://localhost:3000`
3. Add employee (Employees tab)
4. Mark Present / Absent (Attendance tab)
5. Apply leave (Leave tab)
6. Use Bulk Import for large data (Bulk Import tab)

---

# Slide 9: Security & Operational Notes

- Use environment variables for DB credentials (move from hard-coded)
- Add authentication/authorization for endpoints
- Add input validation & rate limiting
- Backup DB and add migration scripts

---

# Slide 10: Next Steps & Roadmap

- Add user roles and login (JWT sessions)
- Add filters & date-range reports
- Export reports (CSV/PDF)
- Dockerize + CI/CD pipeline for deployment
- Audit & performance tuning (indexes)

---

# Slide 11: Appendix / Resources

- Repo path: `Attendence_API`
- To generate PPTX: use Pandoc (instructions in docs/README_presentation.md)
- For technical questions, see `app.js`, `public/` and `docs/` files

Thank you!
