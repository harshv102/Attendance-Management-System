const API_BASE = 'http://localhost:3000';

// Alert management
function showAlert(message, type = 'success') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} show`;
  alertDiv.textContent = message;
  
  const container = document.querySelector('.content');
  container.insertBefore(alertDiv, container.firstChild);
  
  setTimeout(() => alertDiv.remove(), 4000);
}

// Page Navigation
function showPage(pageName) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`${pageName}-page`).classList.add('active');
  
  document.querySelectorAll('.nav-links a').forEach(link => {
    link.classList.remove('active');
    if (link.textContent.toLowerCase().includes(pageName)) {
      link.classList.add('active');
    }
  });

  // Load data when page is shown
  if (pageName === 'employees') loadEmployees();
  if (pageName === 'attendance') loadAttendanceRecords();
  if (pageName === 'leave') loadLeaveRequests();
  if (pageName === 'reports') loadReports();
  if (pageName === 'dashboard') loadDashboard();
}

// ===================== EMPLOYEES PAGE =====================

async function addEmployee() {
  const empId = document.getElementById('emp-id').value.trim();
  const empName = document.getElementById('emp-name').value.trim();

  if (!empId || !empName) {
    showAlert('Please fill in all fields', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emp_id: empId, emp_name: empName })
    });

    const data = await response.json();

    if (response.ok) {
      showAlert(`Employee ${empName} created successfully!`, 'success');
      document.getElementById('emp-id').value = '';
      document.getElementById('emp-name').value = '';
      loadEmployees();
    } else {
      showAlert(data.message || 'Error creating employee', 'error');
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
}

async function loadEmployees() {
  try {
    const response = await fetch(`${API_BASE}/users`);
    const employees = await response.json();

    const tbody = document.getElementById('employees-table');
    tbody.innerHTML = '';

    if (employees.length === 0) {
      tbody.innerHTML = '<tr><td colspan="2">No employees found</td></tr>';
      return;
    }

    employees.forEach(emp => {
      const row = `
        <tr>
          <td>${emp.emp_id}</td>
          <td>${emp.emp_name}</td>
        </tr>
      `;
      tbody.innerHTML += row;
    });
  } catch (error) {
    showAlert('Error loading employees: ' + error.message, 'error');
  }
}

// ===================== ATTENDANCE PAGE =====================

async function markAttendance(type) {
  const empId = document.getElementById('attendance-emp-id').value.trim();

  if (!empId) {
    showAlert('Please enter Employee ID', 'error');
    return;
  }

  // ---- GET GPS LOCATION BEFORE SENDING ATTENDANCE ----
  if (!navigator.geolocation) {
    showAlert('GPS not supported on this device', 'error');
    return;
  }

  navigator.geolocation.getCurrentPosition(async (position) => {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    try {
      const endpoint = type === 'present' ? '/present' : '/absent';

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emp_id: empId,
          latitude: latitude,
          longitude: longitude
        })
      });

      const data = await response.json();

      if (response.ok) {
        const message = type === 'present' ? 'Present' : 'Absent';
        showAlert(
          `${message} marked for ${empId} at ${data.timestamp}<br>GPS: ${latitude}, ${longitude}`,
          'success'
        );
        document.getElementById('attendance-emp-id').value = '';
        loadAttendanceRecords();
      } else {
        showAlert(data.message || 'Error marking attendance', 'error');
      }
    } catch (error) {
      showAlert('Error: ' + error.message, 'error');
    }

  }, () => {
    showAlert('Please enable GPS to mark attendance', 'error');
  });
}


// ===================== LEAVE PAGE =====================

async function applyLeave() {
  const empId = document.getElementById('leave-emp-id').value.trim();
  const leaveType = document.getElementById('leave-type').value;
  const leaveReason = document.getElementById('leave-reason').value.trim();
  const leaveFrom = document.getElementById('leave-from').value;
  const leaveTo = document.getElementById('leave-to').value;

  if (!empId || !leaveType || !leaveFrom || !leaveTo) {
    showAlert('Please fill in all required fields', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emp_id: empId,
        leave_type: leaveType,
        leave_reason: leaveReason,
        leave_from: leaveFrom,
        leave_to: leaveTo
      })
    });

    const data = await response.json();

    if (response.ok) {
      showAlert('Leave applied successfully!', 'success');
      document.getElementById('leave-emp-id').value = '';
      document.getElementById('leave-reason').value = '';
      document.getElementById('leave-from').value = '';
      document.getElementById('leave-to').value = '';
      loadLeaveRequests();
    } else {
      showAlert(data.message || 'Error applying leave', 'error');
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
}

async function loadLeaveRequests() {
  try {
    const response = await fetch(`${API_BASE}/leave`);
    const leaves = await response.json();

    const tbody = document.getElementById('leave-table');
    tbody.innerHTML = '';

    if (leaves.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No leave requests found</td></tr>';
      return;
    }

    leaves.forEach(leave => {
      const row = `
        <tr>
          <td>${leave.emp_id}</td>
          <td>${leave.leave_type}</td>
          <td>${leave.leave_from}</td>
          <td>${leave.leave_to}</td>
          <td>${leave.leave_reason || '-'}</td>
          <td>${leave.status || 'Pending'}</td>
        </tr>
      `;
      tbody.innerHTML += row;
    });
  } catch (error) {
    showAlert('Error loading leave requests: ' + error.message, 'error');
  }
}

// ===================== DASHBOARD =====================

async function loadDashboard() {
  try {
    const employees = await fetch(`${API_BASE}/users`).then(r => r.json());
    const presentData = await fetch(`${API_BASE}/attendance/present`).then(r => r.json());
    const absentData = await fetch(`${API_BASE}/attendance/absent`).then(r => r.json());

    document.getElementById('total-employees').textContent = employees.length;
    document.getElementById('total-present').textContent = presentData.length;
    document.getElementById('total-absent').textContent = absentData.length;
    document.getElementById('total-leaves').textContent = (presentData.length + absentData.length);
  } catch (error) {
    showAlert('Error loading dashboard: ' + error.message, 'error');
  }
}

// ===================== REPORTS PAGE =====================

async function loadReports() {
  try {
    const present = await fetch(`${API_BASE}/attendance/present`).then(r => r.json());
    const absent = await fetch(`${API_BASE}/attendance/absent`).then(r => r.json());
    const employees = await fetch(`${API_BASE}/users`).then(r => r.json());

    const totalEmployees = employees.length;
    const totalPresent = present.length;
    const totalAbsent = absent.length;
    const presentPercentage = totalEmployees > 0 ? ((totalPresent / totalEmployees) * 100).toFixed(2) : 0;

    document.getElementById('report-total-emp').textContent = totalEmployees;
    document.getElementById('report-present').textContent = totalPresent;
    document.getElementById('report-absent').textContent = totalAbsent;
    document.getElementById('report-present-percent').textContent = presentPercentage + '%';
  } catch (error) {
    showAlert('Error loading reports: ' + error.message, 'error');
  }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
  // Redirect to login if not authenticated
  if (localStorage.getItem('isAdmin') !== 'true') {
    window.location.href = '/';
    return;
  }

  // User is logged in, show dashboard
  showPage('dashboard');
  loadDashboard();
});

// ===================== ADMIN LOGIN =====================

async function adminLogin() {
  const username = document.getElementById('admin-username').value.trim();
  const password = document.getElementById('admin-password').value.trim();

  if (!username || !password) {
    showAlert('Please enter username and password', 'error');
    return;
  }

  try {
    const loginBtn = document.querySelector('#admin-page .btn-primary');
    if (loginBtn) loginBtn.disabled = true;

    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = { message: 'Non-JSON response from server' };
    }

    const statusEl = document.getElementById('admin-status');

    if (res.ok) {
      localStorage.setItem('isAdmin', 'true');
      if (statusEl) statusEl.textContent = `Logged in as ${username}`;
      showAlert(data.message || 'Admin login successful', 'success');
      document.getElementById('admin-password').value = '';
      // show nav and navigate to dashboard
      const navLinks = document.querySelector('.nav-links');
      if (navLinks) navLinks.style.display = 'flex';
      showPage('dashboard');
      loadDashboard();
    } else {
      localStorage.removeItem('isAdmin');
      if (statusEl) statusEl.textContent = `Login failed: ${data.message || res.statusText}`;
      showAlert(data.message || 'Invalid credentials', 'error');
      console.warn('Admin login failed:', res.status, data);
    }
    if (loginBtn) loginBtn.disabled = false;
  } catch (err) {
    const statusEl = document.getElementById('admin-status');
    if (statusEl) statusEl.textContent = 'Network or server error: ' + err.message;
    console.error('Admin login network error:', err);
    showAlert('Network error: ' + err.message, 'error');
    const loginBtn = document.querySelector('#admin-page .btn-primary');
    if (loginBtn) loginBtn.disabled = false;
  }
}

function adminLogout() {
  localStorage.removeItem('isAdmin');
  const statusEl = document.getElementById('admin-status');
  if (statusEl) statusEl.textContent = 'Not logged in';
  showAlert('Logged out', 'success');
  // redirect to login page
  setTimeout(() => { window.location.href = '/'; }, 1000);
}

// ===================== DASHBOARD NAV HELPERS =====================

function goToEmployees() {
  showPage('employees');
  // scroll to employees table
  setTimeout(() => {
    const el = document.getElementById('employees-table');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 150);
}

function goToPresent() {
  showPage('attendance');
  // hide absent block and show present block
  const presentBlock = document.getElementById('present-block');
  const absentBlock = document.getElementById('absent-block');
  if (presentBlock) presentBlock.style.display = 'block';
  if (absentBlock) absentBlock.style.display = 'none';
  loadAttendanceRecords();
  setTimeout(() => { if (presentBlock) presentBlock.scrollIntoView({ behavior: 'smooth' }); }, 200);
}

function goToAbsent() {
  showPage('attendance');
  const presentBlock = document.getElementById('present-block');
  const absentBlock = document.getElementById('absent-block');
  if (presentBlock) presentBlock.style.display = 'none';
  if (absentBlock) absentBlock.style.display = 'block';
  loadAttendanceRecords();
  setTimeout(() => { if (absentBlock) absentBlock.scrollIntoView({ behavior: 'smooth' }); }, 200);
}

function goToRecords() {
  showPage('attendance');
  const presentBlock = document.getElementById('present-block');
  const absentBlock = document.getElementById('absent-block');
  if (presentBlock) presentBlock.style.display = 'block';
  if (absentBlock) absentBlock.style.display = 'block';
  loadAttendanceRecords();
  setTimeout(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, 200);
}

// ===================== BULK IMPORT =====================

async function bulkImportUsers() {
  const file = document.getElementById('users-file').files[0];
  
  if (!file) {
    showAlert('Please select a file', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(`${API_BASE}/bulk/users`, {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (response.ok) {
      displayBulkResult('users-result', data.results);
      showAlert(`Successfully imported ${data.results.success} users!`, 'success');
      document.getElementById('users-file').value = '';
      setTimeout(() => loadEmployees(), 1000);
    } else {
      showAlert(data.message || 'Error importing users', 'error');
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
}

async function bulkImportAttendance() {
  const file = document.getElementById('attendance-file').files[0];
  
  if (!file) {
    showAlert('Please select a file', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(`${API_BASE}/bulk/attendance`, {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (response.ok) {
      displayBulkResult('attendance-result', data.results);
      showAlert(`Successfully imported ${data.results.success} attendance records!`, 'success');
      document.getElementById('attendance-file').value = '';
      setTimeout(() => loadAttendanceRecords(), 1000);
    } else {
      showAlert(data.message || 'Error importing attendance', 'error');
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
}

function displayBulkResult(elementId, results) {
  const element = document.getElementById(elementId);
  let html = `
    <div style="margin-top: 1rem; padding: 1rem; background: #f0f4f8; border-radius: 5px;">
      <h4>Import Results:</h4>
      <p><strong>✓ Success:</strong> ${results.success}</p>
      <p><strong>✗ Failed:</strong> ${results.failed}</p>
  `;

  if (results.errors.length > 0) {
    html += '<h4 style="margin-top: 1rem; color: #e53e3e;">Errors:</h4><ul style="color: #742a2a;">';
    results.errors.slice(0, 10).forEach(error => {
      html += `<li>${error}</li>`;
    });
    if (results.errors.length > 10) {
      html += `<li>... and ${results.errors.length - 10} more errors</li>`;
    }
    html += '</ul>';
  }

  html += '</div>';
  element.innerHTML = html;
}

function downloadEmployeeTemplate() {
  const template = `emp_id,emp_name
EMP001,John Doe
EMP002,Jane Smith
EMP003,Bob Johnson`;

  downloadCSV(template, 'employee_template.csv');
}

function downloadAttendanceTemplate() {
  const template = `emp_id,attendance_type,attendance_date
EMP001,PRE,2025-11-19 09:00:00
EMP002,ABS,2025-11-19 09:00:00
EMP003,PRE,2025-11-18 09:15:30`;

  downloadCSV(template, 'attendance_template.csv');
}

function downloadCSV(content, filename) {
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(content));
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}

async function downloadReportsExcel(reportType = 'all') {
  try {
    showAlert('Generating ' + reportType + ' report...', 'success');
    // Call backend endpoint that generates Excel
    const res = await fetch(`${API_BASE}/export/reports?type=${reportType}`);
    
    if (!res.ok) {
      showAlert('Error generating report', 'error');
      return;
    }

    // Get blob and download
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    showAlert('Report downloaded successfully!', 'success');
  } catch (error) {
    showAlert('Error downloading report: ' + error.message, 'error');
  }
}
