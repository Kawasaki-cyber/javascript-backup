// assets/js/auth.js - Simplified Authentication Logic

// Initialize demo users
function initDemoUsers() {
    if (!localStorage.getItem('shoestore_users')) {
        const demoUsers = [
            {
                id: 'user_001',
                firstName: 'John',
                lastName: 'Doe',
                email: 'customer@example.com',
                password: hashPassword('Customer123'),
                role: 'client',
                createdAt: new Date().toISOString(),
                isActive: true
            },
            {
                id: 'user_002',
                firstName: 'Jane',
                lastName: 'Smith',
                email: 'jane@example.com',
                password: hashPassword('Jane123'),
                role: 'client',
                createdAt: new Date().toISOString(),
                isActive: true
            }
        ];
        localStorage.setItem('shoestore_users', JSON.stringify(demoUsers));
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initDemoUsers();
    
    // Check if we're on login or register page
    const isLoginPage = document.querySelector('#loginForm') !== null;
    const isRegisterPage = document.querySelector('#registerForm') !== null;
    
    // Check if already logged in
    const session = getSession();
    if (session && session.loggedIn) {
        if (isLoginPage || isRegisterPage) {
            // Redirect based on role
            if (session.role === 'admin') {
                window.location.href = '/mymanager/dashboard.html';
            } else {
                window.location.href = 'client.html';
            }
        }
    }
    
    // Initialize password strength checker on register page
    const passwordField = document.getElementById('password');
    if (passwordField && isRegisterPage) {
        passwordField.addEventListener('input', checkPasswordStrength);
    }
    
    // Handle registration form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegistration);
    }
});

// Password strength checker
function checkPasswordStrength() {
    const password = document.getElementById('password')?.value;
    const strengthBar = document.getElementById('strengthBar');
    
    if (!strengthBar || !password) return;
    
    let strength = 0;
    
    // Check criteria
    if (password.length >= 8) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    
    const strengthData = {
        0: { width: '0%', color: '#ff4757', text: 'Weak' },
        1: { width: '25%', color: '#ff4757', text: 'Weak' },
        2: { width: '50%', color: '#ffa502', text: 'Fair' },
        3: { width: '75%', color: '#2ed573', text: 'Good' },
        4: { width: '100%', color: '#2ed573', text: 'Strong' }
    };
    
    const currentStrength = strengthData[strength] || strengthData[0];
    
    strengthBar.style.width = currentStrength.width;
    strengthBar.style.backgroundColor = currentStrength.color;
}

// Handle registration
function handleRegistration(e) {
    e.preventDefault();
    
    const userData = {
        firstName: document.getElementById('firstName')?.value.trim(),
        lastName: document.getElementById('lastName')?.value.trim(),
        email: document.getElementById('email')?.value.trim(),
        password: document.getElementById('password')?.value,
        confirmPassword: document.getElementById('confirmPassword')?.value
    };
    
    // Validate
    if (!validateRegistration(userData)) return;
    
    // Check if user exists
    const users = getStoredUsers();
    if (users.some(user => user.email === userData.email)) {
        showMessage('An account with this email already exists.', 'error');
        return;
    }
    
    // Create new user
    const newUser = {
        id: 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        password: hashPassword(userData.password),
        role: 'client',
        createdAt: new Date().toISOString(),
        isActive: true
    };
    
    // Save user
    users.push(newUser);
    localStorage.setItem('shoestore_users', JSON.stringify(users));
    
    // Create session
    createSession({
        id: newUser.id,
        email: newUser.email,
        name: `${newUser.firstName} ${newUser.lastName}`,
        role: newUser.role
    });
    
    showMessage('Account created successfully! Redirecting...', 'success');
    
    setTimeout(() => {
        window.location.href = 'client.html';
    }, 1500);
}

// Validation
function validateRegistration(userData) {
    const { firstName, lastName, email, password, confirmPassword } = userData;
    
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
        showMessage('Please fill in all fields', 'error');
        return false;
    }
    
    if (!isValidEmail(email)) {
        showMessage('Please enter a valid email address', 'error');
        return false;
    }
    
    if (password.length < 8) {
        showMessage('Password must be at least 8 characters long', 'error');
        return false;
    }
    
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
        showMessage('Password must contain at least one uppercase letter and one number', 'error');
        return false;
    }
    
    if (password !== confirmPassword) {
        showMessage('Passwords do not match', 'error');
        return false;
    }
    
    return true;
}

// Utility functions
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString();
}

function getStoredUsers() {
    return JSON.parse(localStorage.getItem('shoestore_users') || '[]');
}

function getSession() {
    return JSON.parse(localStorage.getItem('shoestore_session') || 'null');
}

function createSession(userData) {
    const sessionData = {
        ...userData,
        loggedIn: true,
        loginTime: new Date().toISOString()
    };
    
    localStorage.setItem('shoestore_session', JSON.stringify(sessionData));
    
    // Set expiration (24 hours)
    const expiration = new Date();
    expiration.setHours(expiration.getHours() + 24);
    localStorage.setItem('shoestore_session_expires', expiration.toISOString());
}

function clearSession() {
    localStorage.removeItem('shoestore_session');
    localStorage.removeItem('shoestore_session_expires');
}

function showMessage(message, type) {
    const errorDiv = document.getElementById('errorMessage');
    const successDiv = document.getElementById('successMessage');
    
    if (type === 'error' && errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        if (successDiv) successDiv.style.display = 'none';
        
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    } else if (type === 'success' && successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        if (errorDiv) errorDiv.style.display = 'none';
        
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 3000);
    }
}

// Global functions
window.checkPasswordStrength = checkPasswordStrength;

// Logout function
window.logout = function() {
    if (confirm('Are you sure you want to logout?')) {
        clearSession();
        window.location.href = 'login.html';
    }
};