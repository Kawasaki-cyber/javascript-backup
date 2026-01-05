// user-session.js - Handle user session in client interface

class UserSession {
    constructor() {
        this.currentUser = this.getCurrentUser();
        this.init();
    }

    // Get current user from localStorage
    getCurrentUser() {
        const userData = localStorage.getItem('shoestore_current_user');
        return userData ? JSON.parse(userData) : null;
    }

    // Clear current user (logout)
    clearCurrentUser() {
        localStorage.removeItem('shoestore_current_user');
        this.currentUser = null;
    }

    // Check if user is logged in
    isLoggedIn() {
        return this.currentUser !== null;
    }

    // Initialize user interface
    init() {
        this.updateUserInterface();
        
        // Check for login/logout events
        this.checkAuthState();
        
        // Auto-check every 30 seconds
        setInterval(() => this.checkAuthState(), 30000);
    }

    // Update UI based on login state
    updateUserInterface() {
        const loginIcon = document.getElementById('loginIcon');
        const loggedInUser = document.getElementById('loggedInUser');
        const userName = document.getElementById('userName');
        const userGreeting = document.getElementById('userGreeting');
        
        if (this.isLoggedIn()) {
            // Show logged in user
            if (loginIcon) loginIcon.style.display = 'none';
            if (loggedInUser) loggedInUser.style.display = 'block';
            
            // Update user name
            if (userName && this.currentUser) {
                userName.textContent = this.currentUser.firstName || 'User';
            }
            
            // Add admin link if user is admin
            if (this.currentUser && this.currentUser.role === 'admin') {
                this.addAdminLink();
            }
        } else {
            // Show login icon
            if (loginIcon) loginIcon.style.display = 'flex';
            if (loggedInUser) loggedInUser.style.display = 'none';
        }
    }

    // Add admin dashboard link to dropdown
    addAdminLink() {
        const dropdownMenu = document.getElementById('userDropdown');
        if (!dropdownMenu) return;
        
        // Check if admin link already exists
        if (dropdownMenu.querySelector('.admin-link')) return;
        
        const adminLink = document.createElement('a');
        adminLink.href = '#';
        adminLink.className = 'admin-link';
        adminLink.innerHTML = '<i class="fas fa-cog"></i> Admin Dashboard';
        adminLink.onclick = () => window.location.href = 'admin-dashboard.html';
        
        // Insert before logout link
        const logoutLink = dropdownMenu.querySelector('a[onclick="logout()"]');
        if (logoutLink) {
            dropdownMenu.insertBefore(adminLink, logoutLink);
        } else {
            dropdownMenu.appendChild(adminLink);
        }
    }

    // Check authentication state
    checkAuthState() {
        const currentUser = this.getCurrentUser();
        
        // If user was logged in but now isn't
        if (this.currentUser && !currentUser) {
            this.currentUser = null;
            this.updateUserInterface();
            this.showNotification('You have been logged out', 'info');
        }
        
        // If user just logged in
        if (!this.currentUser && currentUser) {
            this.currentUser = currentUser;
            this.updateUserInterface();
            this.showNotification(`Welcome back, ${currentUser.firstName}!`, 'success');
        }
    }

    // Show notification
    showNotification(message, type = 'info') {
        // Remove existing notification
        const existingNotification = document.querySelector('.auth-notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        // Create notification
        const notification = document.createElement('div');
        notification.className = `auth-notification auth-notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#d1f2eb' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
            color: ${type === 'success' ? '#0f5132' : type === 'error' ? '#721c24' : '#055160'};
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: var(--shadow);
            display: flex;
            align-items: center;
            justify-content: space-between;
            min-width: 300px;
            max-width: 400px;
            z-index: 9999;
            animation: slideInRight 0.3s ease;
            border-left: 4px solid ${type === 'success' ? 'var(--primary-green)' : type === 'error' ? 'var(--primary-red)' : '#0dcaf0'};
        `;
        
        // Add to body
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    // Logout function
    logout() {
        if (confirm('Are you sure you want to logout?')) {
            this.clearCurrentUser();
            this.updateUserInterface();
            this.showNotification('You have been logged out successfully', 'info');
            
            // Redirect to home after 1 second
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        }
    }
}

// Global functions for HTML onclick
function redirectToLogin() {
    window.location.href = 'login.html';
}

function logout() {
    if (window.userSession) {
        window.userSession.logout();
    }
}

function viewProfile() {
    const userSession = window.userSession;
    if (userSession && userSession.isLoggedIn()) {
        alert(`Profile View (Simulated)\n\nName: ${userSession.currentUser.firstName} ${userSession.currentUser.lastName}\nEmail: ${userSession.currentUser.email}\nRole: ${userSession.currentUser.role}`);
    } else {
        redirectToLogin();
    }
}

function viewOrders() {
    const userSession = window.userSession;
    if (userSession && userSession.isLoggedIn()) {
        alert('Order history would be displayed here.\nThis feature is simulated for the school project.');
    } else {
        redirectToLogin();
    }
}

// Initialize user session when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.userSession = new UserSession();
});

// Add notification animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-close {
        background: none;
        border: none;
        cursor: pointer;
        color: inherit;
        opacity: 0.7;
        transition: opacity 0.2s;
        margin-left: 15px;
    }
    
    .notification-close:hover {
        opacity: 1;
    }
`;
document.head.appendChild(style);