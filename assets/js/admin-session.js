// admin-dashboard.js - Admin dashboard functionality

class AdminDashboard {
    constructor() {
        this.checkAuth();
        this.init();
    }

    // Check if user is authenticated as admin
    checkAuth() {
        const userData = localStorage.getItem('shoestore_current_user');
        if (!userData) {
            this.redirectToLogin();
            return;
        }

        const user = JSON.parse(userData);
        if (user.role !== 'admin') {
            alert('Access denied. Admin privileges required.');
            this.redirectToLogin();
            return;
        }

        // Update admin info
        this.updateAdminInfo(user);
    }

    // Update admin info in sidebar
    updateAdminInfo(user) {
        const adminName = document.getElementById('adminName');
        const adminAvatar = document.getElementById('adminAvatar');
        
        if (adminName) {
            adminName.textContent = `${user.firstName} ${user.lastName}`;
        }
        
        if (adminAvatar) {
            adminAvatar.textContent = user.firstName.charAt(0);
        }
    }

    // Redirect to login page
    redirectToLogin() {
        window.location.href = 'login.html';
    }

    // Initialize dashboard
    init() {
        this.loadStats();
        this.loadRecentOrders();
        this.loadProducts();
        this.loadCustomers();
        this.initEventListeners();
    }

    // Load dashboard statistics
    loadStats() {
        // Load products count
        const products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
        document.getElementById('totalProducts').textContent = products.length;
        
        // Load users count
        const users = JSON.parse(localStorage.getItem('shoestore_users') || '[]');
        document.getElementById('totalUsers').textContent = users.length;
        
        // Load orders count
        const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
        document.getElementById('totalOrders').textContent = orders.length;
    }

    // Load recent orders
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

    // Load products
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

    // Load customers
    loadCustomers() {
        const users = JSON.parse(localStorage.getItem('shoestore_users') || '[]');
        const customers = users.filter(user => user.role === 'customer');
        const tbody = document.getElementById('customersTableBody');
        
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (customers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px;">
                        <i class="fas fa-users" style="font-size: 40px; color: #ddd; margin-bottom: 10px;"></i>
                        <p>No customers yet</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        customers.forEach(customer => {
            const row = document.createElement('tr');
            const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
            const customerOrders = orders.filter(order => order.customerEmail === customer.email);
            
            row.innerHTML = `
                <td>${customer.id}</td>
                <td>${customer.firstName} ${customer.lastName}</td>
                <td>${customer.email}</td>
                <td>${customer.phone || 'N/A'}</td>
                <td>${customerOrders.length}</td>
                <td>${new Date(customer.createdAt).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-edit" onclick="viewCustomer(${customer.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm" onclick="sendEmail('${customer.email}')">
                            <i class="fas fa-envelope"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // Initialize event listeners
    initEventListeners() {
        // Product form submission
        const productForm = document.getElementById('productForm');
        if (productForm) {
            productForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveProduct();
            });
        }
        
        // Initialize with demo products if none exist
        this.initDemoProducts();
    }

    // Initialize demo products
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

    capitalizeFirstLetter(str = '') {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    getStatusClass(status = '') {
        const s = (status || '').toString().toLowerCase();
        if (s === 'completed' || s === 'delivered' || s === 'in stock') return 'status-completed';
        if (s === 'pending') return 'status-pending';
        return 'status-cancelled';
    }
}

// -- Global helper stubs used by markup --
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

// instantiate dashboard when DOM ready
document.addEventListener('DOMContentLoaded', function () {
    window.adminDashboardInstance = new AdminDashboard();
});
