// client.js - Gestion des produits et du panier

// Classe pour gérer le panier
class CartManager {
    constructor() {
        this.cart = this.loadCart();
        this.init();
    }

    // Charger le panier depuis localStorage
    loadCart() {
        try {
            const cartData = localStorage.getItem('shoestore_cart');
            return cartData ? JSON.parse(cartData) : [];
        } catch (e) {
            console.error('Error loading cart:', e);
            return [];
        }
    }

    // Sauvegarder le panier dans localStorage
    saveCart() {
        try {
            localStorage.setItem('shoestore_cart', JSON.stringify(this.cart));
            this.updateCartUI();
            return true;
        } catch (e) {
            console.error('Error saving cart:', e);
            return false;
        }
    }

    // Ajouter un produit au panier
    addToCart(product) {
        // Normaliser l'ID pour la comparaison
        const productId = product.id ? product.id.toString() : null;
        if (!productId) {
            this.showNotification('Erreur: Produit invalide', 'error');
            return;
        }
        
        const existingItem = this.cart.find(item => item.id.toString() === productId);
        
        if (existingItem) {
            // Si le produit existe déjà, augmenter la quantité
            existingItem.quantity += 1;
        } else {
            // Sinon, ajouter le produit avec quantité 1
            this.cart.push({
                id: productId,
                name: product.name || 'Produit sans nom',
                brand: product.brand || '',
                price: parseFloat(product.price) || 0,
                image: product.image || '',
                quantity: 1
            });
        }
        
        this.saveCart();
        this.showNotification('Produit ajouté au panier!', 'success');
    }

    // Augmenter la quantité d'un produit
    increaseQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            item.quantity += 1;
            this.saveCart();
        }
    }

    // Diminuer la quantité d'un produit
    decreaseQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            if (item.quantity > 1) {
                item.quantity -= 1;
            } else {
                // Si quantité = 1, supprimer le produit
                this.removeFromCart(productId);
                return;
            }
            this.saveCart();
        }
    }

    // Supprimer un produit du panier
    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.saveCart();
    }

    // Calculer le sous-total
    getSubtotal() {
        return this.cart.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    }

    // Calculer le total
    getTotal() {
        return this.getSubtotal(); // Pour l'instant, pas de taxes
    }

    // Obtenir le nombre total d'articles
    getTotalItems() {
        return this.cart.reduce((total, item) => total + item.quantity, 0);
    }

    // Mettre à jour l'interface du panier
    updateCartUI() {
        const cartCount = document.querySelector('.cart-count');
        const cartItems = document.getElementById('cartItems');
        const cartFooter = document.getElementById('cartFooter');
        const emptyCartMessage = document.getElementById('emptyCartMessage');
        const cartSubtotal = document.getElementById('cartSubtotal');
        const cartTotal = document.getElementById('cartTotal');

        // Mettre à jour le compteur
        if (cartCount) {
            const totalItems = this.getTotalItems();
            cartCount.textContent = totalItems;
            cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
        }

        // Afficher ou masquer le message vide
        if (this.cart.length === 0) {
            if (emptyCartMessage) emptyCartMessage.style.display = 'block';
            if (cartFooter) cartFooter.style.display = 'none';
            if (cartItems) {
                cartItems.innerHTML = `
                    <div class="cart-empty" id="emptyCartMessage">
                        <i class="fas fa-shopping-cart"></i>
                        <p>Votre panier est vide</p>
                        <p>Ajoutez des produits pour commencer!</p>
                    </div>
                `;
            }
        } else {
            if (emptyCartMessage) emptyCartMessage.style.display = 'none';
            if (cartFooter) cartFooter.style.display = 'block';
            
            // Afficher les articles du panier
            if (cartItems) {
                cartItems.innerHTML = this.cart.map(item => `
                    <div class="cart-item">
                        <div class="cart-item-image">
                            ${item.image ? 
                                `<img src="${item.image}" alt="${item.name}">` : 
                                `<i class="fas fa-shoe-prints" style="font-size: 30px; color: #ddd;"></i>`
                            }
                        </div>
                        <div class="cart-item-details">
                            <div class="cart-item-name">${item.name}</div>
                            <div class="cart-item-brand" style="font-size: 12px; color: #666; margin-bottom: 5px;">${item.brand || ''}</div>
                            <div class="cart-item-price">${item.price.toFixed(2)} MAD</div>
                            <div class="cart-item-quantity">
                                <button class="quantity-btn" onclick="cartManager.decreaseQuantity('${item.id}')">-</button>
                                <span>${item.quantity}</span>
                                <button class="quantity-btn" onclick="cartManager.increaseQuantity('${item.id}')">+</button>
                            </div>
                            <div style="margin-top: 10px; font-weight: 600; color: var(--primary-red);">
                                Total: ${(item.price * item.quantity).toFixed(2)} MAD
                            </div>
                            <button class="remove-item" onclick="cartManager.removeFromCart('${item.id}')">
                                <i class="fas fa-trash"></i> Supprimer
                            </button>
                        </div>
                    </div>
                `).join('');
            }

            // Mettre à jour les totaux
            if (cartSubtotal) {
                cartSubtotal.textContent = this.getSubtotal().toFixed(2) + ' MAD';
            }
            if (cartTotal) {
                cartTotal.textContent = this.getTotal().toFixed(2) + ' MAD';
            }
        }
    }

    // Passer la commande
    checkout() {
        if (this.cart.length === 0) {
            this.showNotification('Votre panier est vide!', 'error');
            return;
        }

        // Obtenir l'utilisateur actuel
        const currentUser = JSON.parse(localStorage.getItem('shoestore_current_user') || 'null');
        const customerName = currentUser ? 
            `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Client Anonyme' : 
            'Client Anonyme';

        // Créer la commande
        const order = {
            id: 'order_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            customer: customerName,
            customerEmail: currentUser ? currentUser.email : '',
            items: this.cart.map(item => ({
                id: item.id,
                name: item.name,
                brand: item.brand,
                price: item.price,
                quantity: item.quantity,
                subtotal: item.price * item.quantity
            })),
            subtotal: this.getSubtotal(),
            total: this.getTotal(),
            status: 'pending',
            date: new Date().toISOString()
        };

        // Sauvegarder la commande
        try {
            const orders = JSON.parse(localStorage.getItem('shoestore_orders') || '[]');
            orders.push(order);
            localStorage.setItem('shoestore_orders', JSON.stringify(orders));
            
            // Vider le panier
            this.cart = [];
            this.saveCart();
            
            this.showNotification('Commande passée avec succès!', 'success');
            toggleCart(); // Fermer le panier
            
            // Rediriger après 2 secondes
            setTimeout(() => {
                alert(`Merci pour votre commande!\n\nTotal: ${order.total.toFixed(2)} MAD\n\nVotre commande sera traitée sous peu.`);
            }, 500);
        } catch (e) {
            console.error('Error saving order:', e);
            this.showNotification('Erreur lors de la commande. Veuillez réessayer.', 'error');
        }
    }

    // Afficher une notification
    showNotification(message, type = 'info') {
        // Créer la notification
        const notification = document.createElement('div');
        notification.className = `cart-notification cart-notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#d1f2eb' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
            color: ${type === 'success' ? '#0f5132' : type === 'error' ? '#721c24' : '#055160'};
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            border-left: 4px solid ${type === 'success' ? 'var(--primary-green)' : type === 'error' ? 'var(--primary-red)' : '#0dcaf0'};
        `;
        
        document.body.appendChild(notification);
        
        // Retirer après 3 secondes
        setTimeout(() => {
            if (notification.parentElement) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 3000);
    }

    // Initialiser
    init() {
        this.updateCartUI();
    }
}

// Classe pour gérer les produits
class ProductManager {
    constructor() {
        this.products = [];
        this.filteredProducts = [];
        this.currentFilter = 'all';
        this.init();
    }

    // Initialiser les produits de démo si nécessaire
    initDemoProducts() {
        try {
            const existingProducts = localStorage.getItem('shoestore_products');
            if (!existingProducts || JSON.parse(existingProducts).length === 0) {
                const demoProducts = [
                    {
                        id: 1,
                        name: "Air Max 270",
                        brand: "Nike",
                        category: "men",
                        price: 1299,
                        stock: 45,
                        description: "Chaussures de course professionnelles avec amorti avancé",
                        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 2,
                        name: "Ultraboost 22",
                        brand: "Adidas",
                        category: "women",
                        price: 1499,
                        stock: 32,
                        description: "Chaussures confortables pour tous les jours",
                        image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 3,
                        name: "Kids Sports Pro",
                        brand: "Puma",
                        category: "kids",
                        price: 599,
                        stock: 67,
                        description: "Chaussures de sport durables pour enfants actifs",
                        image: "https://images.unsplash.com/photo-1516475429286-465b8e0a5727?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 4,
                        name: "Classic Sneakers",
                        brand: "Nike",
                        category: "men",
                        price: 899,
                        stock: 28,
                        description: "Sneakers classiques pour un style décontracté",
                        image: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 5,
                        name: "Elegant Heels",
                        brand: "Lacoste",
                        category: "women",
                        price: 1199,
                        stock: 15,
                        description: "Talons élégants pour occasions spéciales",
                        image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 6,
                        name: "Running Speed",
                        brand: "Adidas",
                        category: "sports",
                        price: 1099,
                        stock: 40,
                        description: "Chaussures de course haute performance",
                        image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
                        createdAt: new Date().toISOString()
                    }
                ];
                localStorage.setItem('shoestore_products', JSON.stringify(demoProducts));
                console.log('Produits de démo initialisés');
                return demoProducts;
            }
            return null;
        } catch (e) {
            console.error('Error initializing demo products:', e);
            return null;
        }
    }

    // Charger les produits depuis localStorage
    loadProducts() {
        try {
            // Initialiser les produits de démo si nécessaire
            this.initDemoProducts();
            
            const products = JSON.parse(localStorage.getItem('shoestore_products') || '[]');
            this.products = products;
            this.filteredProducts = products;
            console.log('Produits chargés:', products.length);
            return products;
        } catch (e) {
            console.error('Error loading products:', e);
            return [];
        }
    }

    // Filtrer les produits
    filterProducts(category) {
        this.currentFilter = category;
        
        if (category === 'all') {
            this.filteredProducts = this.products;
        } else {
            this.filteredProducts = this.products.filter(product => {
                return product.category === category || 
                       product.brand?.toLowerCase() === category.toLowerCase();
            });
        }
        
        this.renderProducts();
    }

    // Trier les produits
    sortProducts(sortBy) {
        const sorted = [...this.filteredProducts];
        
        switch (sortBy) {
            case 'price-low':
                sorted.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                sorted.sort((a, b) => b.price - a.price);
                break;
            case 'newest':
                sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
                break;
            case 'popular':
                // Pour l'instant, pas de système de popularité
                break;
            default:
                // Featured - ordre par défaut
                break;
        }
        
        this.filteredProducts = sorted;
        this.renderProducts();
    }

    // Afficher les produits
    renderProducts() {
        const productsGrid = document.getElementById('productsGrid');
        if (!productsGrid) return;

        if (this.filteredProducts.length === 0) {
            productsGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
                    <i class="fas fa-shoe-prints" style="font-size: 60px; color: #ddd; margin-bottom: 20px;"></i>
                    <p style="color: #666; font-size: 18px;">Aucun produit trouvé</p>
                </div>
            `;
            return;
        }

        productsGrid.innerHTML = this.filteredProducts.map(product => {
            const productId = product.id ? product.id.toString() : '';
            const productPrice = parseFloat(product.price) || 0;
            
            return `
            <div class="product-card">
                ${product.image ? `
                    <div class="product-image">
                        <img src="${product.image}" alt="${product.name || 'Produit'}">
                    </div>
                ` : `
                    <div class="product-image">
                        <i class="fas fa-shoe-prints" style="font-size: 80px; color: #ddd;"></i>
                    </div>
                `}
                <div class="product-info">
                    <div class="product-brand">${product.brand || 'Marque'}</div>
                    <div class="product-name">${product.name || 'Produit sans nom'}</div>
                    ${product.description ? `
                        <div class="product-description">${product.description}</div>
                    ` : ''}
                    <div class="product-price">
                        <span class="current-price">${productPrice.toFixed(2)} MAD</span>
                    </div>
                    <button class="addtocart-btn" onclick="addToCart('${productId}')">
                        <i class="fas fa-cart-plus"></i> Ajouter au panier
                    </button>
                </div>
            </div>
        `;
        }).join('');
    }

    // Initialiser
    init() {
        this.loadProducts();
        this.renderProducts();
        
        // Écouter les changements de tri
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.sortProducts(e.target.value);
            });
        }
    }
}

// Variables globales
let cartManager;
let productManager;

// Fonction pour ajouter au panier
function addToCart(productId) {
    // Normaliser l'ID pour la recherche
    const normalizedId = productId.toString();
    const product = productManager.products.find(p => 
        p.id.toString() === normalizedId || 
        p.id === productId ||
        (typeof p.id === 'number' && p.id === parseInt(productId))
    );
    
    if (product) {
        cartManager.addToCart(product);
    } else {
        cartManager.showNotification('Produit non trouvé', 'error');
    }
}

// Fonction pour ouvrir/fermer le panier
function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    
    if (cartSidebar && cartOverlay) {
        const isActive = cartSidebar.classList.contains('active');
        
        if (isActive) {
            cartSidebar.classList.remove('active');
            cartOverlay.classList.remove('active');
            document.body.style.overflow = '';
        } else {
            cartSidebar.classList.add('active');
            cartOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
            cartManager.updateCartUI();
        }
    }
}

// Fonction pour filtrer les produits
function filterProducts(category) {
    if (productManager) {
        productManager.filterProducts(category);
        
        // Mettre à jour les boutons actifs
        const buttons = document.querySelectorAll('.filter-btn');
        buttons.forEach(btn => {
            btn.classList.remove('active');
            // Activer le bouton correspondant au filtre
            if (btn.textContent.toLowerCase().includes(category.toLowerCase()) || 
                (category === 'all' && btn.textContent.toLowerCase().includes('all'))) {
                btn.classList.add('active');
            }
        });
    }
}

// Fonction pour trier les produits
function sortProducts() {
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        productManager.sortProducts(sortSelect.value);
    }
}

// Fonction pour passer la commande
function checkout() {
    cartManager.checkout();
}

// Fonction de débogage
function debugClient() {
    console.log('=== DEBUG CLIENT ===');
    console.log('localStorage products:', localStorage.getItem('shoestore_products'));
    console.log('productsGrid element:', document.getElementById('productsGrid'));
    console.log('cartManager:', typeof cartManager !== 'undefined' ? 'OK' : 'MANQUANT');
    console.log('productManager:', typeof productManager !== 'undefined' ? 'OK' : 'MANQUANT');
    if (typeof productManager !== 'undefined') {
        console.log('Nombre de produits:', productManager.products.length);
        console.log('Produits:', productManager.products);
    }
    console.log('===================');
}

// Initialiser quand le DOM est prêt
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initClient);
} else {
    // DOM déjà chargé
    initClient();
}

function initClient() {
    console.log('Initialisation de la page client...');
    
    try {
        // Vérifier que les éléments nécessaires existent
        const productsGrid = document.getElementById('productsGrid');
        if (!productsGrid) {
            console.error('ERREUR: productsGrid introuvable!');
            setTimeout(initClient, 100); // Réessayer après 100ms
            return;
        }
        
        cartManager = new CartManager();
        productManager = new ProductManager();
        
        // Exposer globalement pour les fonctions onclick
        window.cartManager = cartManager;
        window.productManager = productManager;
        window.addToCart = addToCart;
        window.toggleCart = toggleCart;
        window.filterProducts = filterProducts;
        window.sortProducts = sortProducts;
        window.checkout = checkout;
        window.debugClient = debugClient; // Pour déboguer depuis la console
        
        console.log('Page client initialisée avec succès');
        console.log('Produits chargés:', productManager.products.length);
        
        // Ajouter les animations CSS si nécessaire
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
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
        
        // Débogage après 1 seconde
        setTimeout(debugClient, 1000);
    } catch (error) {
        console.error('Erreur lors de l\'initialisation:', error);
        console.error('Stack trace:', error.stack);
        alert('Erreur lors du chargement de la page. Veuillez ouvrir la console (F12) pour plus de détails.');
    }
}

