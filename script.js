// XINN LINK - MAIN APPLICATION SCRIPT
// by XINN GANTENG

// ========== DATABASE USERS ==========
let users = [
    { id: 1, username: "xinn", password: "ganteng", role: "admin" },
    { id: 2, username: "admin", password: "cyber2024", role: "admin" },
    { id: 3, username: "operator", password: "xinn123", role: "user" },
    { id: 4, username: "netrunner", password: "cyberpunk", role: "user" },
    { id: 5, username: "ghost", password: "shadow", role: "user" }
];

let currentLoggedUser = null;
let adminPanelVisible = false;

// ========== DOM ELEMENTS ==========
const loginSection = document.getElementById('loginSection');
const dashboardDiv = document.getElementById('dashboard');
const loginForm = document.getElementById('loginFormMain');
const usernameInput = document.getElementById('loginUsername');
const passwordInput = document.getElementById('loginPassword');
const toast = document.getElementById('globalToast');
const dashboardUserSpan = document.getElementById('dashboardUser');
const totalUsersSpan = document.getElementById('totalUsers');
const adminLevelSpan = document.getElementById('adminLevel');
const toggleAdminBtn = document.getElementById('toggleAdminBtn');
const adminPanelDiv = document.getElementById('adminPanel');
const userTableBody = document.getElementById('userTableBody');
const addUserBtn = document.getElementById('addUserBtn');
const newUsername = document.getElementById('newUsername');
const newPassword = document.getElementById('newPassword');
const newRole = document.getElementById('newRole');
const logoutBtn = document.getElementById('logoutBtnDashboard');
const systemStatusSpan = document.getElementById('sysStatus');
const activityList = document.getElementById('activityList');

// ========== UTILITY FUNCTIONS ==========
function showToast(message, isError = false) {
    toast.textContent = isError ? `⚠️ ${message} ⚠️` : `✨ ${message} ✨`;
    if (isError) {
        toast.classList.add('error');
    } else {
        toast.classList.remove('error');
    }
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2600);
}

function generateSessionId() {
    return "0x" + Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase() + 
           Math.floor(Math.random() * 1000).toString(16);
}

function addActivity(message, icon = "fa-circle-info") {
    const li = document.createElement('li');
    const now = new Date();
    const timeStr = now.toLocaleTimeString();
    li.innerHTML = `<i class="fas ${icon}" style="color:#0ff;"></i> [${timeStr}] ${message}`;
    if (activityList) {
        activityList.insertBefore(li, activityList.firstChild);
        // keep only last 10 activities
        while (activityList.children.length > 10) {
            activityList.removeChild(activityList.lastChild);
        }
    }
}

// ========== USER MANAGEMENT ==========
function renderUserTable() {
    if (!userTableBody) return;
    userTableBody.innerHTML = '';
    users.forEach(user => {
        const row = document.createElement('tr');
        const canDelete = (currentLoggedUser && 
                          (currentLoggedUser.role === 'admin') && 
                          !(user.role === 'admin' && currentLoggedUser.username !== user.username));
        row.innerHTML = `
            <td><i class="fas fa-user"></i> ${user.username}</td>
            <td><span class="role-badge ${user.role === 'admin' ? '' : 'user'}">${user.role.toUpperCase()}</span></td>
            <td style="color:#0f0;"><i class="fas fa-circle" style="font-size: 8px;"></i> ACTIVE</td>
            <td>${canDelete ? `<button class="delete-user" data-id="${user.id}" data-username="${user.username}"><i class="fas fa-trash"></i> Hapus</button>` : '<span style="color:#666;">PROTECTED</span>'}</td>
        `;
        userTableBody.appendChild(row);
    });
    
    // attach delete events
    document.querySelectorAll('.delete-user').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const userId = parseInt(btn.getAttribute('data-id'));
            const username = btn.getAttribute('data-username');
            deleteUserById(userId, username);
        });
    });
}

function deleteUserById(id, username) {
    const targetUser = users.find(u => u.id === id);
    if (!targetUser) return;
    
    // Prevent deleting own account
    if (targetUser.username === currentLoggedUser?.username) {
        showToast("Tidak bisa menghapus akun sendiri!", true);
        return;
    }
    
    // Only superadmin can delete other admins
    if (targetUser.role === 'admin' && currentLoggedUser?.username !== 'xinn') {
        showToast("Hanya superadmin XINN yang bisa menghapus admin lain!", true);
        return;
    }
    
    users = users.filter(u => u.id !== id);
    showToast(`User ${targetUser.username} telah dihapus dari database.`);
    addActivity(`Menghapus user: ${targetUser.username}`, "fa-user-minus");
    updateTotalUsers();
    if (adminPanelVisible) renderUserTable();
    saveUsersToStorage();
}

function addNewUser() {
    const uname = newUsername.value.trim();
    const pwd = newPassword.value.trim();
    const roleVal = newRole.value;
    
    if (!uname || !pwd) {
        showToast("Username dan password harus diisi!", true);
        return;
    }
    
    if (uname.length < 3) {
        showToast("Username minimal 3 karakter!", true);
        return;
    }
    
    if (pwd.length < 4) {
        showToast("Password minimal 4 karakter!", true);
        return;
    }
    
    if (users.find(u => u.username.toLowerCase() === uname.toLowerCase())) {
        showToast("Username sudah terdaftar di jaringan!", true);
        return;
    }
    
    const newId = Date.now();
    users.push({ 
        id: newId, 
        username: uname, 
        password: pwd, 
        role: roleVal 
    });
    
    showToast(`User ${uname} berhasil ditambahkan sebagai ${roleVal.toUpperCase()}`);
    addActivity(`Menambahkan user baru: ${uname} (${roleVal.toUpperCase()})`, "fa-user-plus");
    newUsername.value = '';
    newPassword.value = '';
    updateTotalUsers();
    if (adminPanelVisible) renderUserTable();
    saveUsersToStorage();
}

function updateTotalUsers() {
    if (totalUsersSpan) {
        totalUsersSpan.innerText = users.length;
    }
}

// ========== AUTHENTICATION ==========
function performLogin(username, password) {
    const foundUser = users.find(u => u.username === username && u.password === password);
    if (foundUser) {
        return { success: true, user: foundUser };
    }
    return { success: false, message: "Kredensial tidak valid!" };
}

function updateDashboardUI(user) {
    currentLoggedUser = user;
    dashboardUserSpan.innerHTML = `<i class="fas fa-id-card"></i> ${user.username.toUpperCase()} <span style="color:magenta;">[${user.role.toUpperCase()}]</span>`;
    
    if (user.role === 'admin') {
        adminLevelSpan.innerHTML = '<i class="fas fa-crown"></i> SUPER ADMIN';
        if (toggleAdminBtn) toggleAdminBtn.style.display = "inline-block";
    } else {
        adminLevelSpan.innerHTML = '<i class="fas fa-user"></i> MEMBER';
        if (toggleAdminBtn) toggleAdminBtn.style.display = "none";
        adminPanelDiv?.classList.remove('show');
        adminPanelVisible = false;
    }
    
    if (systemStatusSpan) {
        systemStatusSpan.innerHTML = '<span style="color:#0f0;"><i class="fas fa-shield-haltered"></i> ONLINE</span>';
    }
    
    updateTotalUsers();
    
    // Add welcome activity
    addActivity(`User ${user.username} login ke sistem`, "fa-sign-in-alt");
}

// ========== LOGIN HANDLER ==========
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        
        if (!username || !password) {
            showToast("Isi semua field akses!", true);
            usernameInput.classList.add('error');
            passwordInput.classList.add('error');
            setTimeout(() => {
                usernameInput.classList.remove('error');
                passwordInput.classList.remove('error');
            }, 500);
            return;
        }
        
        // Simulate loading
        const submitBtn = loginForm.querySelector('.login-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> CONNECTING...';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            const result = performLogin(username, password);
            if (result.success) {
                showToast(`Selamat datang, ${username} di XINN LINK!`);
                setTimeout(() => {
                    loginSection.style.display = 'none';
                    dashboardDiv.classList.add('active');
                    updateDashboardUI(result.user);
                    saveSession(result.user);
                    saveUsersToStorage();
                }, 300);
            } else {
                showToast(result.message, true);
                usernameInput.classList.add('error');
                passwordInput.classList.add('error');
                setTimeout(() => {
                    usernameInput.classList.remove('error');
                    passwordInput.classList.remove('error');
                }, 500);
            }
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }, 600);
    });
}

// ========== ADMIN PANEL TOGGLE ==========
if (toggleAdminBtn) {
    toggleAdminBtn.addEventListener('click', () => {
        if (currentLoggedUser && currentLoggedUser.role === 'admin') {
            adminPanelVisible = !adminPanelVisible;
            if (adminPanelVisible) {
                renderUserTable();
                adminPanelDiv.classList.add('show');
                showToast("Admin Panel diaktifkan - Mode Manipulasi Data");
                addActivity("Membuka Admin Panel", "fa-laptop-code");
            } else {
                adminPanelDiv.classList.remove('show');
                showToast("Admin Panel ditutup");
            }
        } else {
            showToast("Akses ditolak! Hanya admin yang bisa membuka panel.", true);
        }
    });
}

// ========== ADD USER ==========
if (addUserBtn) {
    addUserBtn.addEventListener('click', () => {
        if (currentLoggedUser && currentLoggedUser.role === 'admin') {
            addNewUser();
        } else {
            showToast("Hanya admin yang dapat menambah user!", true);
        }
    });
}

// Allow Enter key in add user form
if (newPassword) {
    newPassword.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && currentLoggedUser?.role === 'admin') {
            addNewUser();
        }
    });
}

// ========== LOGOUT ==========
function logoutSystem() {
    dashboardDiv.classList.remove('active');
    loginSection.style.display = 'flex';
    usernameInput.value = '';
    passwordInput.value = '';
    currentLoggedUser = null;
    adminPanelVisible = false;
    if (adminPanelDiv) adminPanelDiv.classList.remove('show');
    clearSession();
    showToast("Anda telah logout dari jaringan XINN.");
    addActivity("User logout dari sistem", "fa-sign-out-alt");
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutSystem);
}

// ========== STORAGE MANAGEMENT ==========
function saveUsersToStorage() {
    const usersToStore = users.map(u => ({ ...u }));
    sessionStorage.setItem('xinn_users', JSON.stringify(usersToStore));
}

function loadUsersFromStorage() {
    const storedUsers = sessionStorage.getItem('xinn_users');
    if (storedUsers) {
        try {
            users = JSON.parse(storedUsers);
        } catch(e) {
            console.warn("Failed to parse stored users");
        }
    }
}

function saveSession(user) {
    sessionStorage.setItem('xinn_logged', 'true');
    sessionStorage.setItem('xinn_user', JSON.stringify({ 
        username: user.username, 
        role: user.role 
    }));
}

function clearSession() {
    sessionStorage.removeItem('xinn_logged');
    sessionStorage.removeItem('xinn_user');
}

function checkStoredSession() {
    loadUsersFromStorage();
    const isLogged = sessionStorage.getItem('xinn_logged');
    const storedUser = sessionStorage.getItem('xinn_user');
    
    if (isLogged === 'true' && storedUser) {
        try {
            const userObj = JSON.parse(storedUser);
            const found = users.find(u => u.username === userObj.username);
            if (found) {
                currentLoggedUser = found;
                loginSection.style.display = 'none';
                dashboardDiv.classList.add('active');
                updateDashboardUI(currentLoggedUser);
                if (currentLoggedUser.role !== 'admin' && toggleAdminBtn) {
                    toggleAdminBtn.style.display = "none";
                }
            } else {
                loginSection.style.display = 'flex';
                dashboardDiv.classList.remove('active');
                clearSession();
            }
        } catch(e) {
            loginSection.style.display = 'flex';
            dashboardDiv.classList.remove('active');
        }
    } else {
        loginSection.style.display = 'flex';
        dashboardDiv.classList.remove('active');
    }
}

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
    checkStoredSession();
    
    // Console easter egg
    console.log("%c🔥 XINN LINK v3.0 🔥", "color: cyan; font-size: 20px; font-weight: bold;");
    console.log("%cby XINN GANTENG - Cyberpunk Admin System", "color: magenta; font-size: 12px;");
    console.log("%cGunakan akun: xinn/ganteng atau admin/cyber2024", "color: #0ff; font-size: 11px;");
    
    // Animated background effect on mouse move
    document.addEventListener('mousemove', (e) => {
        const glowOrbs = document.querySelectorAll('.glow-orb');
        const x = e.clientX / window.innerWidth;
        const y = e.clientY / window.innerHeight;
        glowOrbs.forEach((orb, i) => {
            if (orb) {
                orb.style.transform = `translate(${x * 20 * (i + 1)}px, ${y * 20 * (i + 1)}px)`;
            }
        });
    });
});