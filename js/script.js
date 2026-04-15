// Employee Management System - JavaScript

const API_URL = 'php/';

let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initEventListeners();
});

function checkAuth() {
    const user = localStorage.getItem('user');
    if (user) {
        currentUser = JSON.parse(user);
        updateUIForUser();
    } else {
        if (!window.location.href.includes('index.html') && 
            !window.location.href.endsWith('/employee_management_system/')) {
            window.location.href = 'index.html';
        }
    }
}

function updateUIForUser() {
    if (!currentUser) return;
    
    const userNameElements = document.querySelectorAll('.user-name');
    userNameElements.forEach(el => el.textContent = currentUser.full_name);
    
    const userRoleElements = document.querySelectorAll('.user-role');
    userRoleElements.forEach(el => el.textContent = currentUser.role);
    
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        el.style.display = currentUser.role === 'admin' ? 'block' : 'none';
    });
    
    if (currentUser.role === 'admin') {
        loadAdminDashboard();
    } else {
        loadEmployeeDashboard();
    }
}

function initEventListeners() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const togglePassword = document.querySelectorAll('.toggle-password');
    togglePassword.forEach(btn => {
        btn.addEventListener('click', function() {
            const input = this.previousElementSibling;
            if (input.type === 'password') {
                input.type = 'text';
                this.textContent = '🙈';
            } else {
                input.type = 'password';
                this.textContent = '👁️';
            }
        });
    });
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    const addEmployeeForm = document.getElementById('addEmployeeForm');
    if (addEmployeeForm) {
        addEmployeeForm.addEventListener('submit', handleAddEmployee);
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }
    
    const closeModalBtns = document.querySelectorAll('.close-btn, .close-modal');
    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', closeAllModals);
    });
    
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeAllModals();
        }
    });
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.innerHTML = '<span class="spinner"></span> Logging in...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.data;
            localStorage.setItem('user', JSON.stringify(currentUser));
            
            showAlert('Login successful! Redirecting...', 'success');
            
            setTimeout(() => {
                if (currentUser.role === 'admin') {
                    window.location.href = 'dashboard.html';
                } else {
                    window.location.href = 'employee_dashboard.html';
                }
            }, 1000);
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.innerHTML = '<span class="spinner"></span> Creating account...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'register.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                full_name: fullName, 
                email, 
                password, 
                confirm_password: confirmPassword 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert(data.message, 'success');
            setTimeout(() => {
                showLoginForm();
            }, 2000);
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Network error. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function handleLogout() {
    try {
        await fetch(API_URL + 'logout.php');
        localStorage.removeItem('user');
        currentUser = null;
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
}

async function loadAdminDashboard() {
    await Promise.all([
        loadStats(),
        loadEmployees(),
        loadMLAnalysis()
    ]);
}

async function loadEmployeeDashboard() {
    await Promise.all([
        loadEmployeeProfile(),
        loadEmployeeAttendance()
    ]);
}

async function loadStats() {
    try {
        const response = await fetch(API_URL + 'get_employees.php');
        const data = await response.json();
        
        if (data.success) {
            const employees = data.data;
            const totalEl = document.getElementById('totalEmployees');
            const presentEl = document.getElementById('presentToday');
            const absentEl = document.getElementById('absentToday');
            const lateEl = document.getElementById('lateToday');
            
            if (totalEl) totalEl.textContent = employees.length;
            if (presentEl) presentEl.textContent = Math.floor(employees.length * 0.8);
            if (absentEl) absentEl.textContent = Math.floor(employees.length * 0.1);
            if (lateEl) lateEl.textContent = Math.floor(employees.length * 0.1);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadEmployees() {
    try {
        const response = await fetch(API_URL + 'get_employees.php');
        const data = await response.json();
        
        if (data.success) {
            renderEmployeesTable(data.data);
        }
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}

function renderEmployeesTable(employees) {
    const tbody = document.getElementById('employeesTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = employees.map(emp => `
        <tr data-id="${emp.id}">
            <td>${emp.employee_code || 'N/A'}</td>
            <td>${emp.full_name}</td>
            <td>${emp.email}</td>
            <td>${emp.position || 'N/A'}</td>
            <td>${emp.department || 'N/A'}</td>
            <td><span class="badge badge-success">${emp.status || 'Active'}</span></td>
            <td>
                <div class="btn-group">
                    <button class="btn btn-sm btn-secondary" onclick="editEmployee(${emp.id})">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${emp.id})">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function handleAddEmployee(e) {
    e.preventDefault();
    
    const formData = {
        full_name: document.getElementById('empName').value,
        email: document.getElementById('empEmail').value,
        position: document.getElementById('empPosition').value,
        department: document.getElementById('empDepartment').value,
        contact_number: document.getElementById('empContact').value,
        salary: document.getElementById('empSalary').value
    };
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    submitBtn.innerHTML = '<span class="spinner"></span> Saving...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'add_employee.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert(data.message, 'success');
            closeAllModals();
            loadEmployees();
            e.target.reset();
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Error adding employee', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function editEmployee(id) {
    try {
        const response = await fetch(API_URL + 'get_employees.php');
        const data = await response.json();
        
        if (data.success) {
            const employee = data.data.find(emp => emp.id == id);
            if (employee) {
                document.getElementById('editEmpId').value = employee.id;
                document.getElementById('editEmpName').value = employee.full_name;
                document.getElementById('editEmpEmail').value = employee.email;
                document.getElementById('editEmpPosition').value = employee.position || '';
                document.getElementById('editEmpDepartment').value = employee.department || '';
                document.getElementById('editEmpContact').value = employee.contact_number || '';
                document.getElementById('editEmpSalary').value = employee.salary || '';
                
                showModal('editEmployeeModal');
            }
        }
    } catch (error) {
        console.error('Error fetching employee:', error);
    }
}

async function handleUpdateEmployee(e) {
    e.preventDefault();
    
    const formData = {
        id: document.getElementById('editEmpId').value,
        full_name: document.getElementById('editEmpName').value,
        email: document.getElementById('editEmpEmail').value,
        position: document.getElementById('editEmpPosition').value,
        department: document.getElementById('editEmpDepartment').value,
        contact_number: document.getElementById('editEmpContact').value,
        salary: document.getElementById('editEmpSalary').value
    };
    
    try {
        const response = await fetch(API_URL + 'update_employee.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert(data.message, 'success');
            closeAllModals();
            loadEmployees();
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Error updating employee', 'error');
    }
}

async function deleteEmployee(id) {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    
    try {
        const response = await fetch(API_URL + 'delete_employee.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert(data.message, 'success');
            loadEmployees();
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Error deleting employee', 'error');
    }
}

async function loadMLAnalysis() {
    try {
        const response = await fetch(API_URL + 'ml_analysis.php');
        const data = await response.json();
        
        if (data.success) {
            renderMLAlerts(data.data.anomalies_detected);
            renderPerformanceChart(data.data.performance_analysis);
        }
    } catch (error) {
        console.error('Error loading ML analysis:', error);
    }
}

function renderMLAlerts(anomalies) {
    const container = document.getElementById('mlAlertsContainer');
    if (!container) return;
    
    if (anomalies.length === 0) {
        container.innerHTML = '<p style="color: rgba(255,255,255,0.7);">No anomalies detected. All systems normal.</p>';
        return;
    }
    
    container.innerHTML = anomalies.map(anomaly => `
        <div class="anomaly-item ${anomaly.severity}">
            <strong>${anomaly.employee_name}</strong>
            <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">${anomaly.description}</p>
        </div>
    `).join('');
}

function renderPerformanceChart(analysis) {
    const container = document.getElementById('performanceChart');
    if (!container) return;
    
    const high = analysis.filter(a => a.performance_level === 'High').length;
    const medium = analysis.filter(a => a.performance_level === 'Medium').length;
    const low = analysis.filter(a => a.performance_level === 'Low').length;
    
    container.innerHTML = `
        <div style="display: flex; gap: 20px; align-items: center; justify-content: center; padding: 20px;">
            <div style="text-align: center;">
                <div style="font-size: 32px; color: var(--success); font-weight: bold;">${high}</div>
                <div style="font-size: 12px; color: var(--secondary);">High Performance</div>
            </div>
            <div style="text-align: center;">
                <div style="font-size: 32px; color: var(--warning); font-weight: bold;">${medium}</div>
                <div style="font-size: 12px; color: var(--secondary);">Medium Performance</div>
            </div>
            <div style="text-align: center;">
                <div style="font-size: 32px; color: var(--danger); font-weight: bold;">${low}</div>
                <div style="font-size: 12px; color: var(--secondary);">Low Performance</div>
            </div>
        </div>
    `;
}

function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('#employeesTableBody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

function showRegisterForm() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.getElementById('formTitle').textContent = 'Create Account';
}

function showLoginForm() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('formTitle').textContent = 'Welcome Back';
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
    }
}

function closeAllModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => modal.classList.remove('show'));
}

function showAlert(message, type) {
    const alert = document.getElementById('alert');
    if (!alert) return;
    
    alert.textContent = message;
    alert.className = `alert alert-${type} show`;
    
    setTimeout(() => {
        alert.classList.remove('show');
    }, 5000);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

async function backupDatabase() {
    const btn = document.getElementById('backupBtn');
    if (!btn) return;
    
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<span class="spinner"></span> Backing up...';
    btn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'backup.php');
        const data = await response.json();
        
        if (data.success) {
            showAlert(`Backup created: ${data.data.filename}`, 'success');
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Backup failed', 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Employee Dashboard Functions
async function loadEmployeeProfile() {
    try {
        const response = await fetch(API_URL + 'get_employees.php');
        const data = await response.json();
        
        if (data.success && data.data.length > 0) {
            const employee = data.data[0];
            
            const profileName = document.getElementById('profileName');
            const profileEmpCode = document.getElementById('profileEmpCode');
            const profileEmail = document.getElementById('profileEmail');
            const profileDepartment = document.getElementById('profileDepartment');
            const profilePosition = document.getElementById('profilePosition');
            const profileContact = document.getElementById('profileContact');
            
            if (profileName) profileName.textContent = employee.full_name;
            if (profileEmpCode) profileEmpCode.textContent = employee.employee_code || 'N/A';
            if (profileEmail) profileEmail.textContent = employee.email;
            if (profileDepartment) profileDepartment.textContent = employee.department || 'Not Assigned';
            if (profilePosition) profilePosition.textContent = employee.position || 'Not Assigned';
            if (profileContact) profileContact.textContent = employee.contact_number || 'Not Provided';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

async function loadEmployeeAttendance() {
    try {
        const monthInput = document.getElementById('attendanceMonth');
        const month = monthInput ? monthInput.value : new Date().toISOString().slice(0, 7);
        
        const response = await fetch(API_URL + 'get_attendance.php?start_date=' + month + '-01&end_date=' + month + '-31');
        const data = await response.json();
        
        const tbody = document.getElementById('attendanceTableBody');
        if (!tbody) return;
        
        if (data.success && data.data.length > 0) {
            tbody.innerHTML = data.data.map(record => `
                <tr>
                    <td>${record.date}</td>
                    <td>${record.time_in || '-'}</td>
                    <td>${record.time_out || '-'}</td>
                    <td><span class="badge badge-${record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'danger'}">${record.status}</span></td>
                    <td>${record.notes || '-'}</td>
                </tr>
            `).join('');
            
            const present = data.data.filter(r => r.status === 'present').length;
            const attendanceSummary = document.getElementById('attendanceSummary');
            if (attendanceSummary) attendanceSummary.textContent = present;
        } else {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px;">
                        <p style="color: var(--secondary);">No attendance records for selected month</p>
                    </td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error loading attendance:', error);
    }
}

// Export functions
window.showRegisterForm = showRegisterForm;
window.showLoginForm = showLoginForm;
window.showModal = showModal;
window.closeAllModals = closeAllModals;
window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;
window.handleUpdateEmployee = handleUpdateEmployee;
window.backupDatabase = backupDatabase;
window.loadMLAnalysis = loadMLAnalysis;