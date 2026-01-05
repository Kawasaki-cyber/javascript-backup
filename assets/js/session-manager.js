// assets/js/session-manager.js - Manage user session in client interface

class SessionManager {
    constructor() {
        this.session = this.getSession();
        this.init();
    }

    getSession() {
        const sessionData = localStorage.getItem('shoestore_session');
        const expiration = localStorage.getItem('shoestore_session_expires');
        
        if (!sessionData || !expiration) return null;
        
        // Check if session expired
        const now = new Date();
        const expireTime = new Date(expiration);
        if (now > expireTime) {
            this.clearSession();
            return null;
        }
        
        return JSON.parse(sessionData);
    }

    clearSession() {
        localStorage.removeItem('shoestore_session');
        localStorage.removeItem('shoestore_session_expires');
        this.session = null;
    }

    init() {
        this.updateUserInterface();
        this.setupEventListeners();
        
        // Check session every minute
        setInterval(() => this.checkSession(), 60000);
    }

    updateUserInterface() {
        const loginIcon = document.getElementById('loginIcon');
        const loggedInUser = document.getElementById('loggedInUser');
        const userName = document.getElementById('userName');
        const adminLinkSection = document.getElementById('adminLinkSection');
        
        if (this.session && this.session.loggedIn) {
            // Show logged in state
            if (loginIcon) loginIcon.style.display = 'none';
            if (loggedInUser) loggedInUser.style.display = 'block';
            
            // Update user name
            if (userName) {
                userName.textContent = this.session.name || 'User';
            }
            
            // Show admin link if user is admin
            if (adminLinkSection && this.session.role === 'admin') {
                adminLinkSection.style.display = 'block';
            }
        } else {
            // Show login state
            if (loginIcon) loginIcon.style.display = 'flex';
            if (loggedInUser) loggedInUser.style.display = 'none';
            if (adminLinkSection) adminLinkSection.style.display = 'none';
        }
    }

    checkSession() {
        const previousSession = this.session;
        this.session = this.getSession();
        
        // If session changed, update UI
        if ((previousSession && !this.session) || (!previousSession && this.session)) {
            this.updateUserInterface();
            
            if (!this.session) {
                this.showNotification('Your session has expired. Please login again.', 'info');
            }
        }
    }

    setupEventListeners() {
        // Close dropdown when clicking outside
        document.addEventListener('click', (event) => {
            const dropdown = document.getElementById('userDropdown');
            const greeting = document.querySelector('.user-greeting');
            
            if (dropdown && greeting && !greeting.contains(event.target) && !dropdown.contains(event.target)) {
                dropdown.style.display = 'none';
            }
        });
    }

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
            <button class="notification-close">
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
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
            display: flex;
            align-items: center;
            justify-content: space-between;
            min-width: 300px;
            max-width: 400px;
            z-index: 9999;
            animation: slideInRight 0.3s ease;
            border-left: 4px solid ${type === 'success' ? '#198754' : type === 'error' ? '#dc3545' : '#0dcaf0'};
        `;
        
        document.body.appendChild(notification);
        
        // Add close event
        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
}

// Global functions for HTML onclick
function toggleUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    }
}

function viewProfile() {
    const sessionManager = window.sessionManager;
    if (sessionManager && sessionManager.session) {
        alert(`Profile View\n\nName: ${sessionManager.session.name}\nEmail: ${sessionManager.session.email}\nRole: ${sessionManager.session.role}`);
    } else {
        window.location.href = 'login.html';
    }
}

function viewOrders() {
    const sessionManager = window.sessionManager;
    if (sessionManager && sessionManager.session) {
        alert('Order history would be displayed here.\nThis feature is simulated for the school project.');
    } else {
        window.location.href = 'login.html';
    }
}

// Initialize session manager
document.addEventListener('DOMContentLoaded', () => {
    window.sessionManager = new SessionManager();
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
`;
document.head.appendChild(style);