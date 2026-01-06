// orders.js - CRUD pour les commandes (utilise window.storage)

const ORDERS_KEY = 'shoestore_orders';

function _ensureArray(arr) {
    return Array.isArray(arr) ? arr : [];
}

function getOrders() {
    return _ensureArray(window.storage.getData(ORDERS_KEY));
}

function getOrderById(id) {
    if (!id) return null;
    return getOrders().find(o => o.id === id) || null;
}

function addOrder(order = {}) {
    const orders = getOrders();
    const now = new Date().toISOString();
    const newOrder = Object.assign({}, order, {
        id: window.storage.generateId('order'),
        date: order.date || now,
        total: order.total !== undefined ? Number(order.total) : Number(order.total) || 0,
        status: order.status || 'pending',
        items: Array.isArray(order.items) ? order.items : (order.items ? [order.items] : [])
    });

    orders.unshift(newOrder);
    window.storage.saveData(ORDERS_KEY, orders);
    return newOrder;
}

function updateOrder(id, updates = {}) {
    if (!id) return false;
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx === -1) return false;

    const updated = Object.assign({}, orders[idx], updates, {
        total: updates.total !== undefined ? Number(updates.total) : orders[idx].total
    });

    orders[idx] = updated;
    window.storage.saveData(ORDERS_KEY, orders);
    return true;
}

function deleteOrder(id) {
    if (!id) return false;
    const before = getOrders().length;
    const filtered = getOrders().filter(o => o.id !== id);
    if (filtered.length === before) return false;
    window.storage.saveData(ORDERS_KEY, filtered);
    return true;
}

window.ordersAPI = {
    getOrders,
    getOrderById,
    addOrder,
    updateOrder,
    deleteOrder
};
