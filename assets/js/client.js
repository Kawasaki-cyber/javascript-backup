
document.addEventListener('DOMContentLoaded', () => {
	const cartSidebar = document.querySelector('.cart-sidebar');
	const cartCountEl = document.querySelector('.cart-count');
	const cartItemsContainer = document.querySelector('.cart-items');
	const checkoutBtn = document.querySelector('.checkout-btn');
	let cart = [];

	window.toggleCart = function () {
		if (!cartSidebar) return;
		cartSidebar.classList.toggle('active');
	};

	// Close cart when close button clicked
	document.addEventListener('click', (e) => {
		if (e.target.matches('.close-cart')) toggleCart();
	});

	// Add a simple addToCart API. Items should be objects: {id, name, price, qty, image}
	window.addToCart = function (item) {
		if (!item) item = { id: Date.now(), name: 'Sample Shoe', price: 49.99, qty: 1 };
		const existing = cart.find(c => c.id === item.id);
		if (existing) existing.qty += item.qty || 1;
		else cart.push(Object.assign({ qty: 1 }, item));
		renderCart();
		if (!cartSidebar.classList.contains('active')) cartSidebar.classList.add('active');
	};

	function renderCart() {
		if (!cartItemsContainer) return;
		cartItemsContainer.innerHTML = '';
		cart.forEach((it, idx) => {
			const el = document.createElement('div');
			el.className = 'cart-item';
			el.innerHTML = `
				<div class="cart-item-image"><img src="${it.image||'https://via.placeholder.com/80'}" alt=""></div>
				<div class="cart-item-details">
					<div class="cart-item-name">${it.name}</div>
					<div class="cart-item-price">$${(it.price||0).toFixed(2)}</div>
					<div class="cart-item-quantity">
						<button class="quantity-btn" data-idx="${idx}" data-action="decrease">-</button>
						<span>${it.qty}</span>
						<button class="quantity-btn" data-idx="${idx}" data-action="increase">+</button>
						<button class="remove-item" data-idx="${idx}">Remove</button>
					</div>
				</div>
			`;
			cartItemsContainer.appendChild(el);
		});
		updateCartCount();
		updateTotal();
	}

	function updateCartCount() {
		if (!cartCountEl) return;
		const count = cart.reduce((s, i) => s + (i.qty||0), 0);
		cartCountEl.textContent = count;
	}

	function updateTotal() {
		const totalEl = document.querySelector('.cart-total .total-amount');
		if (!totalEl) return;
		const total = cart.reduce((s, i) => s + (i.price||0) * (i.qty||0), 0);
		totalEl.textContent = `$${total.toFixed(2)}`;
	}

	// Handle quantity / remove button clicks inside cart
	if (cartItemsContainer) {
		cartItemsContainer.addEventListener('click', (e) => {
			const btn = e.target;
			if (btn.matches('.quantity-btn')) {
				const idx = Number(btn.dataset.idx);
				const action = btn.dataset.action;
				if (action === 'increase') cart[idx].qty++;
				if (action === 'decrease') cart[idx].qty = Math.max(1, cart[idx].qty - 1);
				renderCart();
			} else if (btn.matches('.remove-item')) {
				const idx = Number(btn.dataset.idx);
				cart.splice(idx, 1);
				renderCart();
			}
		});
	}

	// Wire any existing .addtocart-btn elements to add a sample item
	document.querySelectorAll('.addtocart-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			window.addToCart({ id: Date.now(), name: 'Sample Shoe', price: 59.99, qty: 1 });
		});
	});

	// Optional: checkout click handler
	if (checkoutBtn) {
		checkoutBtn.addEventListener('click', () => {
			alert('Checkout not implemented — cart total: ' + document.querySelector('.cart-total .total-amount').textContent);
		});
	}

	// initial render
	renderCart();
});

const CLIENT_KEY = 'shoestore_clients';

// CREATE
function addClient(client) {
    const clients = getData(CLIENT_KEY);
    client.id = generateId();
    clients.push(client);
    saveData(CLIENT_KEY, clients);
}

// READ
function getClients() {
    return getData(CLIENT_KEY);
}

// UPDATE
function updateClient(id, updatedClient) {
    let clients = getClients();
    clients = clients.map(c => c.id === id ? { ...c, ...updatedClient } : c);
    saveData(CLIENT_KEY, clients);
}

// DELETE
function deleteClient(id) {
    const clients = getClients().filter(c => c.id !== id);
    saveData(CLIENT_KEY, clients);
}

// clients.js - CRUD pour les clients (utilise window.storage)

const CLIENTS_KEY = 'shoestore_clients';

function _ensureArray(a){ return Array.isArray(a)?a:[]; }

function getClients(){ return _ensureArray(window.storage.getData(CLIENTS_KEY)); }

function getClientById(id){ if(!id) return null; return getClients().find(c=>String(c.id)===String(id))||null; }

function addClient(data = {}){
    const list = getClients();
    const now = new Date().toISOString();
    const client = Object.assign({}, data, {
        id: window.storage.generateId('client'),
        name: data.name || 'Client',
        email: data.email || '',
        phone: data.phone || '',
        address: data.address || '',
        createdAt: data.createdAt || now
    });
    list.unshift(client);
    window.storage.saveData(CLIENTS_KEY, list);
    return client;
}

function updateClient(id, updates = {}){
    if(!id) return false;
    const list = getClients();
    const idx = list.findIndex(c=>String(c.id)===String(id));
    if(idx===-1) return false;
    list[idx] = Object.assign({}, list[idx], updates);
    window.storage.saveData(CLIENTS_KEY, list);
    return true;
}

function deleteClient(id){
    if(!id) return false;
    const before = getClients().length;
    const filtered = getClients().filter(c=>String(c.id)!==String(id));
    if(filtered.length===before) return false;
    window.storage.saveData(CLIENTS_KEY, filtered);
    return true;
}

window.clientsAPI = { getClients, getClientById, addClient, updateClient, deleteClient };
