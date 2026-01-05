// admin-session.js - Enhanced Admin Authentication with Comprehensive Security Checks

// Debug function to check session status
function debugAdminSession() {
    const sessionData = localStorage.getItem('shoestore_session');
    const expiration = localStorage.getItem('shoestore_session_expires');
    
    console.log('='.repeat(50));
    console.log('SESSION DEBUG INFO');
    console.log('='.repeat(50));
    console.log('Session Data:', sessionData ? JSON.parse(sessionData) : 'NOT FOUND');
    console.log('Expiration:', expiration);
    console.log('Current Time:', new Date().toISOString());
    if (expiration) {
        console.log('Is Expired:', new Date() > new Date(expiration));
    }
    console.log('='.repeat(50));
}

// Run debug on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', debugAdminSession);
} else {
    debugAdminSession();
}

class AdminDashboard {
    constructor() {
        this.checkAuth();
        this.init();
    }

    /**
     * Comprehensive authentication check with multiple security validations
     * Checks: Session exists, not expired, logged in, has admin role
     */
    checkAuth() {
        // Check 1: Session data exists
        const sessionData = localStorage.getItem('shoestore_session');
        if (!sessionData) {
            console.warn('[AUTH] No session data found');
            this.showAccessDenied('No active session. Please login first.', 'login');
            return;
        }

        // Check 2: Check session expiration
        const expiration = localStorage.getItem('shoestore_session_expires');
        if (!expiration) {
            console.warn('[AUTH] No session expiration set');
            this.showAccessDenied('Session invalid. Please login again.', 'login');
            return;
        }

        if (new Date() > new Date(expiration)) {
            console.warn('[AUTH] Session expired');
            // Clear expired session
            this.clearSession();
            this.showAccessDenied('Your session has expired. Please login again.', 'login');
            return;
        }

        // Check 3: Parse and validate session
        let session;
        try {
            session = JSON.parse(sessionData);
        } catch (e) {
            console.error('[AUTH] Failed to parse session:', e);
            this.clearSession();
            this.showAccessDenied('Invalid session data. Please login again.', 'login');
            return;
        }

        // Check 4: User is marked as logged in
        if (!session || !session.loggedIn) {
            console.warn('[AUTH] User not marked as logged in', session);
            this.clearSession();
            this.showAccessDenied('You must be logged in to access this page.', 'login');
            return;
        }

        // Check 5: User has admin role
        if (!session.role || session.role !== 'admin') {
            console.warn('[AUTH] User does not have admin role. Role:', session.role);
            this.showAccessDenied(
                'Admin privileges required. Your account does not have access to the admin dashboard.',
                'client'
            );
            return;
        }

        // Check 6: Required fields exist
        if (!session.id || !session.email) {
            console.warn('[AUTH] Missing required session fields');
            this.clearSession();
            this.showAccessDenied('Invalid session data. Please login again.', 'login');
            return;
        }

        // All checks passed - Authentication successful
        console.log('[AUTH] ✅ All authentication checks passed for user:', session.email);
        this.updateAdminInfo(session);
    }

    /**
     * Display a professional access denied modal
     * @param {string} message - Error message to display
     * @param {string} redirectTo - Where to redirect ('login' or 'client')
     */
    showAccessDenied(message, redirectTo = 'login') {
        const redirectUrl = redirectTo === 'login' ? '../login.html' : '../client.html';
        const redirectLabel = redirectTo === 'login' ? 'Go to Login' : 'Go to Homepage';

        // Log the access denial for debugging
        console.error('[ACCESS DENIED]', {
            message,
            redirectTo,
            sessionData: localStorage.getItem('shoestore_session'),
            expiration: localStorage.getItem('shoestore_session_expires'),
            timestamp: new Date().toISOString()
        });

        // Create modal HTML
        const modal = document.createElement('div');
        modal.className = 'access-denied-modal-overlay';
        modal.id = 'accessDeniedModal';
        modal.innerHTML = `
            <div class="access-denied-modal">
                <div class="modal-icon">
                    <i class="fas fa-shield-alt"></i>
                </div>
                <h2>Access Denied</h2>
                <p class="modal-message">${message}</p>
                <div class="modal-info">
                    <i class="fas fa-info-circle"></i>
                    <span>Redirecting in <span id="redirectCount">5</span> seconds...</span>
                </div>
                <div class="modal-buttons">
                    <button class="modal-btn-primary" onclick="window.location.href='${redirectUrl}'">
                        <i class="fas fa-arrow-right"></i> ${redirectLabel} Now
                    </button>
                </div>
            </div>
        `;

        // Add modal to page
        document.body.appendChild(modal);

        // Trigger animation
        setTimeout(() => {
            modal.classList.add('active');
        }, 10);

        // Auto-redirect after 5 seconds
        let countdown = 5;
        const countdownInterval = setInterval(() => {
            countdown--;
            const countdownEl = document.getElementById('redirectCount');
            if (countdownEl) {
                countdownEl.textContent = countdown;
            }

            if (countdown <= 0) {
                clearInterval(countdownInterval);
                window.location.href = redirectUrl;
            }
        }, 1000);

        // Prevent page interaction
        document.body.style.overflow = 'hidden';
    }

    /**
     * Clear session data from localStorage
     */
    clearSession() {
        localStorage.removeItem('shoestore_session');
        localStorage.removeItem('shoestore_session_expires');
        localStorage.removeItem('shoestore_current_user');
    }

    /**
     * Update admin information in the dashboard
     * @param {object} user - User session object
     */
    updateAdminInfo(user) {
        const adminName = document.getElementById('adminName');
        const adminAvatar = document.getElementById('adminAvatar');

        if (adminName) {
            adminName.textContent = `${user.firstName || user.name || 'Admin'}`;
        }

        if (adminAvatar && user.firstName) {
            adminAvatar.textContent = user.firstName.charAt(0).toUpperCase();
        }
    }

    /**
     * Initialize dashboard
     */
    init() {
        this.loadStats();
        this.loadRecentOrders();
        this.loadProducts();
        this.loadCustomers();
        this.initEventListeners();
    }

    /**
     * Load dashboard statistics
     */
    loadStats() {
        // Load products count
        const products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
        const totalProductsEl = document.getElementById('totalProducts');
        if (totalProductsEl) {
            totalProductsEl.textContent = products.length;
        }

        // Load users count
        const users = JSON.parse(localStorage.getItem('shoestore_users') || '[]');
        const totalUsersEl = document.getElementById('totalUsers');
        if (totalUsersEl) {
            totalUsersEl.textContent = users.length;
        }

        // Load orders count
        const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
        const totalOrdersEl = document.getElementById('totalOrders');
        if (totalOrdersEl) {
            totalOrdersEl.textContent = orders.length;
        }
    }

    /**
     * Load recent orders
     */
    loadRecentOrders() {
        const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
        const tbody = document.getElementById('ordersTableBody');

        if (!tbody) return;

        tbody.innerHTML = '';

        // Sort by date (newest first) and get first 5
        const recentOrders = orders
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recentOrders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px;">
                        <i class="fas fa-shopping-cart" style="font-size: 40px; color: #ddd; margin-bottom: 10px;"></i>
                        <p>No orders yet</p>
                    </td>
                </tr>
            `;
            return;
        }

        recentOrders.forEach(order => {
            const row = document.createElement('tr');
            const statusClass = this.getStatusClass(order.status);

            row.innerHTML = `
                <td>#${order.id.toString().padStart(5, '0')}</td>
                <td>${order.customerName}</td>
                <td>${new Date(order.date).toLocaleDateString()}</td>
                <td>$${order.total.toFixed(2)}</td>
                <td><span class="status ${statusClass}">${order.status}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-edit" onclick="viewOrder(${order.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm" onclick="updateOrderStatus(${order.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    /**
     * Load products
     */
    loadProducts() {
        const products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
        const tbody = document.getElementById('productsTableBody');

        if (!tbody) return;

        tbody.innerHTML = '';

        if (products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <i class="fas fa-shoe-prints" style="font-size: 40px; color: #ddd; margin-bottom: 10px;"></i>
                        <p>No products yet</p>
                        <button class="btn btn-primary" onclick="addNewProduct()">
                            <i class="fas fa-plus"></i> Add Your First Product
                        </button>
                    </td>
                </tr>
            `;
            return;
        }

        products.forEach(product => {
            const row = document.createElement('tr');
            const statusClass = product.stock > 0 ? 'status-completed' : 'status-cancelled';
            const statusText = product.stock > 0 ? 'In Stock' : 'Out of Stock';

            row.innerHTML = `
                <td>${product.id}</td>
                <td>
                    <div style="width: 50px; height: 50px; background: #f8f9fa; border-radius: 5px; display: flex; align-items: center; justify-content: center;">
                        ${product.image ? 
                            `<img src="${product.image}" alt="${product.name}" style="max-width: 100%; max-height: 100%;">` : 
                            `<i class="fas fa-shoe-prints" style="color: #6c757d;"></i>`}
                    </div>
                </td>
                <td>${product.name}</td>
                <td>${this.capitalizeFirstLetter(product.category)}</td>
                <td>$${product.price.toFixed(2)}</td>
                <td>${product.stock}</td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-edit" onclick="editProduct(${product.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-delete" onclick="deleteProduct(${product.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    /**
     * Load customers
     */
    loadCustomers() {
        const users = JSON.parse(localStorage.getItem('shoestore_users') || '[]');
        const tbody = document.getElementById('customersTableBody');

        if (!tbody) return;

        tbody.innerHTML = '';

        if (users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px;">
                        <i class="fas fa-users" style="font-size: 40px; color: #ddd; margin-bottom: 10px;"></i>
                        <p>No customers yet</p>
                    </td>
                </tr>
            `;
            return;
        }

        // Get first 5 customers
        users.slice(0, 5).forEach(user => {
            const row = document.createElement('tr');
            const statusClass = user.isActive ? 'status-completed' : 'status-cancelled';
            const statusText = user.isActive ? 'Active' : 'Inactive';

            row.innerHTML = `
                <td>${user.firstName} ${user.lastName}</td>
                <td>${user.email}</td>
                <td>${new Date(user.createdAt).toLocaleDateString()}</td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-edit" onclick="viewCustomer('${user.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    /**
     * Get status CSS class
     */
    getStatusClass(status) {
        const statusMap = {
            'completed': 'status-completed',
            'pending': 'status-pending',
            'cancelled': 'status-cancelled',
            'shipped': 'status-shipped'
        };
        return statusMap[status] || 'status-pending';
    }

    /**
     * Capitalize first letter utility
     */
    capitalizeFirstLetter(str = '') {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    /**
     * Initialize event listeners
     */
    initEventListeners() {
        // Initialize with demo products if none exist
        this.initDemoProducts();
    }

    /**
     * Initialize demo products
     */
    initDemoProducts() {
        if (!localStorage.getItem('shoestore_products')) {
            const demoProducts = [
                {
                    id: 1,
                    name: "Running Pro 2023",
                    category: "men",
                    price: 129.99,
                    stock: 45,
                    brand: "Nike",
                    description: "Professional running shoes with advanced cushioning",
                    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                },
                {
                    id: 2,
                    name: "Casual Walkers",
                    category: "women",
                    price: 89.99,
                    stock: 32,
                    brand: "Adidas",
                    description: "Comfortable casual shoes for everyday wear",
                    image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                },
                {
                    id: 3,
                    name: "Kids Sports",
                    category: "kids",
                    price: 59.99,
                    stock: 67,
                    brand: "Puma",
                    description: "Durable sports shoes for active kids",
                    image: "https://images.unsplash.com/photo-1516475429286-465b8e0a5727?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                }
            ];
            localStorage.setItem('shoestore_products', JSON.stringify(demoProducts));
        }
    }

    // Save product (create or update)
    saveProduct() {
        const productId = document.getElementById('productId')?.value;
        const name = document.getElementById('productName').value;
        const category = document.getElementById('productCategory').value;
        const price = parseFloat(document.getElementById('productPrice').value);
        const stock = parseInt(document.getElementById('productStock').value);
        const brand = document.getElementById('productBrand').value;
        const status = document.getElementById('productStatus').value;
        const description = document.getElementById('productDescription').value;
        const image = document.getElementById('productImage').value;
        
        // Get existing products
        let products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');

        if (productId) {
            // Update existing product
            const idx = products.findIndex(p => p.id === Number(productId));
            if (idx > -1) {
                products[idx] = Object.assign({}, products[idx], {
                    id: Number(productId),
                    name,
                    category,
                    price,
                    stock,
                    brand,
                    status,
                    description,
                    image
                });
            }
        } else {
            // Create new product
            const newId = (products.reduce((m, p) => Math.max(m, p.id || 0), 0)) + 1;
            products.push({
                id: newId,
                name,
                category,
                price,
                stock,
                brand,
                status,
                description,
                image,
                createdAt: new Date().toISOString()
            });
        }

        localStorage.setItem('shoestore_products', JSON.stringify(products));
        // reset form and reload
        document.getElementById('productForm')?.reset();
        this.loadProducts();
        this.loadStats();
    }
}

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.adminDashboardInstance = new AdminDashboard();
});

// Global logout function
window.adminLogout = function() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('shoestore_session');
        localStorage.removeItem('shoestore_session_expires');
        localStorage.removeItem('shoestore_current_user');
        window.location.href = '../login.html';
    }
};

// Global helper functions
window.viewOrder = function (id) {
    const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
    const order = orders.find(o => o.id === id);
    if (!order) return alert('Order not found');
    alert('Order details:\n' + JSON.stringify(order, null, 2));
};

window.updateOrderStatus = function (id) {
    const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
    const idx = orders.findIndex(o => o.id === id);
    if (idx === -1) return alert('Order not found');
    const next = orders[idx].status === 'pending' ? 'completed' : 'pending';
    orders[idx].status = next;
    localStorage.setItem('shoestore_orders', JSON.stringify(orders));
    window.adminDashboardInstance?.loadRecentOrders();
};

window.editProduct = function (id) {
    const products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
    const p = products.find(x => x.id === id);
    if (!p) return alert('Product not found');
    document.getElementById('productId').value = p.id;
    document.getElementById('productName').value = p.name || '';
    document.getElementById('productCategory').value = p.category || '';
    document.getElementById('productPrice').value = p.price || '';
    document.getElementById('productStock').value = p.stock || '';
    document.getElementById('productBrand').value = p.brand || '';
    document.getElementById('productStatus').value = p.status || '';
    document.getElementById('productDescription').value = p.description || '';
    document.getElementById('productImage').value = p.image || '';
    const form = document.getElementById('productForm');
    form?.scrollIntoView({ behavior: 'smooth' });
};

window.deleteProduct = function (id) {
    if (!confirm('Delete this product?')) return;
    let products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
    products = products.filter(p => p.id !== id);
    localStorage.setItem('shoestore_products', JSON.stringify(products));
    window.adminDashboardInstance?.loadProducts();
    window.adminDashboardInstance?.loadStats();
};

window.viewCustomer = function (id) {
    const users = JSON.parse(localStorage.getItem('shoestore_users') || '[]');
    const u = users.find(x => x.id === id);
    if (!u) return alert('Customer not found');
    alert('Customer:\n' + JSON.stringify(u, null, 2));
};

window.sendEmail = function (email) {
    alert('Pretend sending email to ' + email);
};

window.addNewProduct = function () {
    document.getElementById('productForm')?.reset();
    document.getElementById('productId').value = '';
    document.getElementById('productName')?.focus();
};
