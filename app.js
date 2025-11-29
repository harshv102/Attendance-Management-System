import express from "express";
import mysql from "mysql2/promise";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import XLSX from "xlsx";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
// Serve static files but do NOT automatically serve `index.html` for '/'
app.use(express.static(path.join(__dirname, "public"), { index: false }));

// CORS Middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Multer configuration for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// MySQL Pool - Support both DATABASE_URL and individual env vars

// MySQL Pool - Support both DATABASE_URL and individual env vars
let dbConfig;

if (process.env.DATABASE_URL) {
  // Parse DATABASE_URL for PlanetScale (SSL required)
  const url = new URL(process.env.DATABASE_URL);
  dbConfig = {
    host: url.hostname,
    user: url.username,
    password: url.password,
    database: url.pathname.slice(1),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: { rejectUnauthorized: false }
  };
} else {
  dbConfig = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "638737",
    database: process.env.DB_NAME || "lms",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };
}

const pool = mysql.createPool(dbConfig);
/* ---------------------------------------------------
   INITIALIZE DATABASE TABLES
--------------------------------------------------- */
async function initializeDatabase() {
  try {
    const conn = await pool.getConnection();
    
    // Drop existing tables if they exist (to recreate with correct schema)
    await conn.execute("DROP TABLE IF EXISTS leave_requests");
    await conn.execute("DROP TABLE IF EXISTS attendance");
    await conn.execute("DROP TABLE IF EXISTS employees");

      // Create employees table with emp_id as VARCHAR
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS employees (
        emp_id VARCHAR(255) PRIMARY KEY,
        emp_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create attendance table if it doesn't exist
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS attendance (
        attendance_id INT AUTO_INCREMENT PRIMARY KEY,
        emp_id VARCHAR(255) NOT NULL,
        attendance_type VARCHAR(10),
        attendance_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id) ON DELETE CASCADE
      )
    `);

    // Create leave_requests table if it doesn't exist
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS leave_requests (
        leave_id INT AUTO_INCREMENT PRIMARY KEY,
        emp_id VARCHAR(255) NOT NULL,
        leave_date DATE NOT NULL,
        leave_type VARCHAR(50),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (emp_id) REFERENCES employees(emp_id) ON DELETE CASCADE
      )
    `);

    // Insert default test employees
    try {
      await conn.execute(
        "INSERT INTO employees (emp_id, emp_name) VALUES (?, ?)",
        ['EMP001', 'Roy']
      );
      await conn.execute(
        "INSERT INTO employees (emp_id, emp_name) VALUES (?, ?)",
        ['EMP002', 'Harsh']
      );
      await conn.execute(
        "INSERT INTO employees (emp_id, emp_name) VALUES (?, ?)",
        ['EMP003', 'Test User']
      );
      console.log("✓ Default employees added");
    } catch (err) {
      // Employees might already exist, that's okay
    }

    conn.release();
    console.log("✓ Database tables initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error.message || error);
    console.error("Full error:", error);
  }
}

// Initialize database on startup
initializeDatabase();

/* ---------------------------------------------------
   CREATE USER (POST /users)
--------------------------------------------------- */
app.post("/users", async (req, res) => {
  try {
    const { emp_id, emp_name } = req.body;

    if (!emp_id || !emp_name) {
      return res.status(400).json({ message: "emp_id and emp_name are required" });
    }

    // Check for existing emp_id
    const [existing] = await pool.execute(
      "SELECT emp_id FROM employees WHERE emp_id = ?",
      [emp_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: "emp_id already exists" });
    }

    await pool.execute(
      "INSERT INTO employees (emp_id, emp_name) VALUES (?, ?)",
      [emp_id, emp_name]
    );

    res.status(201).json({
      message: "User created successfully",
      emp_id,
      emp_name
    });
  } catch (error) {
    console.error("Error creating employee:", error.message, error.code);
    res.status(500).json({ message: error.message || "Internal Server Error" });
  }
});

app.post("/present", async (req, res) => {
  try {
    const { emp_id} = req.body;
    const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    if (!emp_id) {
      return res.status(400).json({ message: "emp_id is required" });
    }
    const attendance_type = "PRE";
    if (!attendance_type) {
      return res.status(400).json({ message: "attendance_type is required" });
    }


    await pool.execute(
      "INSERT INTO attendance ( emp_id, attendance_type, attendance_date) VALUES (?, ?, ?)",
      [emp_id, attendance_type, currentDate]
    );

    res.status(201).json({
      message: "Attendance recorded successfully",
      emp_id,
      attendance_type,
      timestamp: currentDate
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
app.post("/absent", async (req, res) => {
  try {
    const { emp_id} = req.body;
    const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    if (!emp_id) {
      return res.status(400).json({ message: "emp_id is required" });
    }
    const attendance_type = "ABS";
    if (!attendance_type) {
      return res.status(400).json({ message: "attendance_type is required" });
    }

    await pool.execute(
      "INSERT INTO attendance ( emp_id, attendance_type, attendance_date) VALUES (?, ?, ?)",
      [emp_id, attendance_type, currentDate]
    );

    res.status(201).json({
      message: "Attendance recorded successfully",
      emp_id,
      attendance_type,
      timestamp: currentDate
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
/* ---------------------------------------------------
   GET ALL USERS (GET /users)
--------------------------------------------------- */
app.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM employees");
    res.json(rows);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   GET ALL PRESENT USERS (GET /attendance/present)
--------------------------------------------------- */
app.get("/attendance/present", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.*, e.emp_name 
       FROM attendance a 
       JOIN employees e ON a.emp_id = e.emp_id 
       WHERE a.attendance_type = 'PRE' 
       ORDER BY a.attendance_date DESC`
    );
    
    if (rows.length === 0) {
      return res.json({ message: "No present attendance records found", data: [] });
    }
    
    res.json(rows);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   GET ALL ABSENT USERS (GET /attendance/absent)
--------------------------------------------------- */
app.get("/attendance/absent", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.*, e.emp_name 
       FROM attendance a 
       JOIN employees e ON a.emp_id = e.emp_id 
       WHERE a.attendance_type = 'ABS' 
       ORDER BY a.attendance_date DESC`
    );
    
    if (rows.length === 0) {
      return res.json({ message: "No absent attendance records found", data: [] });
    }
    
    res.json(rows);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   APPLY LEAVE (POST /leave)
--------------------------------------------------- */
app.post("/leave", async (req, res) => {
  try {
    const { emp_id, leave_type, leave_reason, leave_from, leave_to } = req.body;

    if (!emp_id || !leave_type || !leave_from || !leave_to) {
      return res.status(400).json({
        message: "emp_id, leave_type, leave_from, leave_to are required"
      });
    }

    await pool.execute(
      `INSERT INTO leave_requests 
      (emp_id, leave_type, leave_reason, leave_from, leave_to)
      VALUES (?, ?, ?, ?, ?)`,
      [emp_id, leave_type, leave_reason, leave_from, leave_to]
    );

    res.status(201).json({
      message: "Leave applied successfully",
      emp_id,
      leave_type
    });

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});


/* ---------------------------------------------------
   GET ALL LEAVE REQUESTS (GET /leave)
--------------------------------------------------- */
app.get("/leave", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT * FROM leave_requests ORDER BY created_at DESC"
    );

    res.json(rows);
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});


/* ---------------------------------------------------
   GET SINGLE LEAVE REQUEST (GET /leave/:id)
--------------------------------------------------- */
app.get("/leave/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      "SELECT * FROM leave_requests WHERE leave_id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    res.json(rows[0]);

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   BULK IMPORT USERS (POST /bulk/users)
--------------------------------------------------- */
app.post("/bulk/users", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (data.length === 0) {
      return res.status(400).json({ message: "Excel file is empty" });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: []
    };

    for (const row of data) {
      try {
        const emp_id = row["emp_id"] || row["Employee ID"] || row["ID"];
        const emp_name = row["emp_name"] || row["Employee Name"] || row["Name"];

        if (!emp_id || !emp_name) {
          results.failed++;
          results.errors.push(`Row ${data.indexOf(row) + 1}: Missing emp_id or emp_name`);
          continue;
        }

        // Check if already exists
        const [existing] = await pool.execute(
          "SELECT emp_id FROM employees WHERE emp_id = ?",
          [emp_id]
        );

        if (existing.length > 0) {
          results.failed++;
          results.errors.push(`Row ${data.indexOf(row) + 1}: emp_id ${emp_id} already exists`);
          continue;
        }

        await pool.execute(
          "INSERT INTO employees (emp_id, emp_name) VALUES (?, ?)",
          [emp_id, emp_name]
        );

        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push(`Row ${data.indexOf(row) + 1}: ${error.message}`);
      }
    }

    res.json({
      message: "Bulk user import completed",
      results
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   BULK IMPORT ATTENDANCE (POST /bulk/attendance)
--------------------------------------------------- */
app.post("/bulk/attendance", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet);

    if (data.length === 0) {
      return res.status(400).json({ message: "Excel file is empty" });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: []
    };

    for (const row of data) {
      try {
        const emp_id = row["emp_id"] || row["Employee ID"] || row["ID"];
        const attendance_type = (row["attendance_type"] || row["Type"] || "PRE").toUpperCase();
        const attendance_date = row["attendance_date"] || row["Date"] || new Date().toISOString().slice(0, 19).replace('T', ' ');

        if (!emp_id) {
          results.failed++;
          results.errors.push(`Row ${data.indexOf(row) + 1}: Missing emp_id`);
          continue;
        }

        // Verify employee exists
        const [employee] = await pool.execute(
          "SELECT emp_id FROM employees WHERE emp_id = ?",
          [emp_id]
        );

        if (employee.length === 0) {
          results.failed++;
          results.errors.push(`Row ${data.indexOf(row) + 1}: emp_id ${emp_id} does not exist`);
          continue;
        }

        await pool.execute(
          "INSERT INTO attendance (emp_id, attendance_type, attendance_date) VALUES (?, ?, ?)",
          [emp_id, attendance_type, attendance_date]
        );

        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push(`Row ${data.indexOf(row) + 1}: ${error.message}`);
      }
    }

    res.json({
      message: "Bulk attendance import completed",
      results
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ---------------------------------------------------
   ADMIN LOGIN (POST /admin/login)
   Simple environment-backed admin check for demo purposes
--------------------------------------------------- */
app.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const ADMIN_USER = process.env.ADMIN_USER || 'admin';
    const ADMIN_PASS = process.env.ADMIN_PASS || 'password';

    if (!username || !password) {
      return res.status(400).json({ message: 'username and password required' });
    }

    if (username === ADMIN_USER && password === ADMIN_PASS) {
      return res.json({ message: 'Login successful', admin: true });
    }

    return res.status(401).json({ message: 'Invalid credentials' });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Serve login page at / and /login
app.get(['/', '/login'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'user-login.html'));
});

// Serve admin login
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});

// Serve user login form
app.get('/user', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Serve SPA at /app (authenticated admin route after login)
app.get('/app', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve user dashboard
app.get('/user-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'user-dashboard.html'));
});

/* ---------------------------------------------------
   USER ENDPOINTS - Get user-specific data
--------------------------------------------------- */
app.post('/user/login', async (req, res) => {
  try {
    const { emp_id } = req.body;
    
    if (!emp_id) {
      return res.status(400).json({ message: 'emp_id is required' });
    }

    // Check if employee exists
    const [employee] = await pool.execute(
      'SELECT * FROM employees WHERE emp_id = ?',
      [emp_id]
    );

    if (employee.length === 0) {
      return res.status(401).json({ message: 'Employee ID not found' });
    }

    res.json({ 
      message: 'Login successful', 
      emp_id: employee[0].emp_id,
      emp_name: employee[0].emp_name 
    });
  } catch (error) {
    console.error('User login error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Get user's present records
app.get('/user/:emp_id/attendance/present', async (req, res) => {
  try {
    const { emp_id } = req.params;
    const [rows] = await pool.execute(
      `SELECT a.* FROM attendance a 
       WHERE a.emp_id = ? AND a.attendance_type = 'PRE'
       ORDER BY a.attendance_date DESC`,
      [emp_id]
    );
    res.json(rows || []);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Get user's absent records
app.get('/user/:emp_id/attendance/absent', async (req, res) => {
  try {
    const { emp_id } = req.params;
    const [rows] = await pool.execute(
      `SELECT a.* FROM attendance a 
       WHERE a.emp_id = ? AND a.attendance_type = 'ABS'
       ORDER BY a.attendance_date DESC`,
      [emp_id]
    );
    res.json(rows || []);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Get user's leaves
app.get('/user/:emp_id/leaves', async (req, res) => {
  try {
    const { emp_id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM leave_requests WHERE emp_id = ? ORDER BY created_at DESC',
      [emp_id]
    );
    res.json(rows || []);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Export user report
app.get('/export/user-report/:emp_id', async (req, res) => {
  try {
    const { emp_id } = req.params;
    
    const [present] = await pool.execute(
      `SELECT * FROM attendance WHERE emp_id = ? AND attendance_type = 'PRE'`,
      [emp_id]
    );
    const [absent] = await pool.execute(
      `SELECT * FROM attendance WHERE emp_id = ? AND attendance_type = 'ABS'`,
      [emp_id]
    );
    const [leaves] = await pool.execute(
      'SELECT * FROM leave_requests WHERE emp_id = ?',
      [emp_id]
    );
    const [employee] = await pool.execute(
      'SELECT * FROM employees WHERE emp_id = ?',
      [emp_id]
    );

    const workbook = XLSX.utils.book_new();
    
    // Summary sheet
    const totalPresent = present.length;
    const totalAbsent = absent.length;
    const totalDays = totalPresent + totalAbsent;
    const attendancePercent = totalDays > 0 ? ((totalPresent / totalDays) * 100).toFixed(2) : 0;

    const summaryData = [
      ['My Attendance Report'],
      ['Employee ID', emp_id],
      ['Employee Name', employee.length > 0 ? employee[0].emp_name : 'N/A'],
      ['Report Generated', new Date().toLocaleString()],
      [],
      ['Metric', 'Value'],
      ['Total Present', totalPresent],
      ['Total Absent', totalAbsent],
      ['Total Days Worked', totalDays],
      ['Attendance %', attendancePercent + '%']
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    // Present records
    const presentData = [
      ['Present Records'],
      ['Date', 'Timestamp'],
      ...present.map(p => [
        (p.attendance_date || p.timestamp || '').split(' ')[0],
        p.attendance_date || p.timestamp || ''
      ])
    ];
    const presentSheet = XLSX.utils.aoa_to_sheet(presentData);
    XLSX.utils.book_append_sheet(workbook, presentSheet, 'Present');

    // Absent records
    const absentData = [
      ['Absent Records'],
      ['Date', 'Timestamp'],
      ...absent.map(a => [
        (a.attendance_date || a.timestamp || '').split(' ')[0],
        a.attendance_date || a.timestamp || ''
      ])
    ];
    const absentSheet = XLSX.utils.aoa_to_sheet(absentData);
    XLSX.utils.book_append_sheet(workbook, absentSheet, 'Absent');

    // Leaves
    const leavesData = [
      ['Leave Requests'],
      ['Leave Type', 'From', 'To', 'Reason', 'Status'],
      ...leaves.map(l => [l.leave_type, l.leave_from, l.leave_to, l.leave_reason || '-', l.status || 'Pending'])
    ];
    const leavesSheet = XLSX.utils.aoa_to_sheet(leavesData);
    XLSX.utils.book_append_sheet(workbook, leavesSheet, 'Leaves');

    const filename = `my_report_${emp_id}_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Error exporting report' });
  }
});

/* ---------------------------------------------------
   EXPORT REPORTS (GET /export/reports?type=all|present|absent)
   Returns attendance report as Excel file based on type
--------------------------------------------------- */
app.get('/export/reports', async (req, res) => {
  try {
    const reportType = req.query.type || 'all'; // all, present, absent
    const [employees] = await pool.execute("SELECT * FROM employees");
    const [present] = await pool.execute(
      `SELECT a.*, e.emp_name FROM attendance a 
       JOIN employees e ON a.emp_id = e.emp_id 
       WHERE a.attendance_type = 'PRE' 
       ORDER BY a.attendance_date DESC`
    );
    const [absent] = await pool.execute(
      `SELECT a.*, e.emp_name FROM attendance a 
       JOIN employees e ON a.emp_id = e.emp_id 
       WHERE a.attendance_type = 'ABS' 
       ORDER BY a.attendance_date DESC`
    );

    const workbook = XLSX.utils.book_new();
    let filename = '';

    if (reportType === 'all') {
      // All Employees Report
      filename = `all_employees_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      const allEmpData = [
        ['All Employees List'],
        ['Generated', new Date().toLocaleString()],
        [],
        ['Employee ID', 'Employee Name'],
        ...employees.map(e => [e.emp_id, e.emp_name])
      ];
      const allSheet = XLSX.utils.aoa_to_sheet(allEmpData);
      XLSX.utils.book_append_sheet(workbook, allSheet, 'All Employees');

      // Summary sheet
      const totalEmployees = employees.length;
      const totalPresent = present.length;
      const totalAbsent = absent.length;
      const attendancePercent = totalEmployees > 0 ? ((totalPresent / totalEmployees) * 100).toFixed(2) : 0;

      const summaryData = [
        ['Summary Statistics'],
        [],
        ['Metric', 'Value'],
        ['Total Employees', totalEmployees],
        ['Total Present', totalPresent],
        ['Total Absent', totalAbsent],
        ['Attendance %', attendancePercent + '%']
      ];
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    } else if (reportType === 'present') {
      // Present Employees Report
      filename = `present_employees_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      const presentData = [
        ['Present Employees Report'],
        ['Generated', new Date().toLocaleString()],
        ['Total Present', present.length],
        [],
        ['Employee ID', 'Employee Name', 'Timestamp'],
        ...present.map(p => [p.emp_id, p.emp_name || '', p.timestamp || p.attendance_date || ''])
      ];
      const presentSheet = XLSX.utils.aoa_to_sheet(presentData);
      XLSX.utils.book_append_sheet(workbook, presentSheet, 'Present');

    } else if (reportType === 'absent') {
      // Absent Employees Report
      filename = `absent_employees_${new Date().toISOString().split('T')[0]}.xlsx`;
      
      const absentData = [
        ['Absent Employees Report'],
        ['Generated', new Date().toLocaleString()],
        ['Total Absent', absent.length],
        [],
        ['Employee ID', 'Employee Name', 'Timestamp'],
        ...absent.map(a => [a.emp_id, a.emp_name || '', a.timestamp || a.attendance_date || ''])
      ];
      const absentSheet = XLSX.utils.aoa_to_sheet(absentData);
      XLSX.utils.book_append_sheet(workbook, absentSheet, 'Absent');
    }

    // Send Excel file
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Error exporting report' });
  }
});



// Serve SPA for other app routes (after login)
app.get(['/admin', '/admin/*', '/dashboard', '/employees', '/attendance', '/leave', '/bulk', '/reports'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// General fallback: if a GET request accepts HTML and isn't
// handled by previous routes/static files, serve index.html.
app.get('*', (req, res) => {
  if (req.method === 'GET' && req.accepts && req.accepts('html')) {
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
  res.status(404).send('Not Found');
});

// (duplicate route removed)

/* ---------------------------------------------------
   START SERVER
--------------------------------------------------- */
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} (pid: ${process.pid})`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the process using this port or set a different PORT environment variable.`);
    console.error('To find and kill the process on Windows:');
    console.error('  netstat -ano | findstr :' + PORT);
    console.error('  taskkill /PID <pid> /F');
    process.exit(1);
  } else {
    console.error('Server error:', err);
    process.exit(1);
  }
});
