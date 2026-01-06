// products.js - CRUD pour les produits (utilise window.storage)

const PRODUCTS_KEY = 'shoestore_products';

function _ensureArrayProd(a){ return Array.isArray(a)?a:[]; }

function getProducts(){ return _ensureArrayProd(window.storage.getData(PRODUCTS_KEY)); }

function getProductById(id){ if(!id) return null; return getProducts().find(p=>String(p.id)===String(id))||null; }

function addProduct(data = {}){
    const list = getProducts();
    const now = new Date().toISOString();
    const product = Object.assign({}, data, {
        id: window.storage.generateId('product'),
        name: data.name || 'Produit',
        brand: data.brand || '',
        price: data.price !== undefined ? Number(data.price) : 0,
        stock: data.stock !== undefined ? Number(data.stock) : 0,
        image: data.image || '', // base64 optional
        createdAt: data.createdAt || now
    });
    list.unshift(product);
    window.storage.saveData(PRODUCTS_KEY, list);
    return product;
}

function updateProduct(id, updates = {}){
    if(!id) return false;
    const list = getProducts();
    const idx = list.findIndex(p=>String(p.id)===String(id));
    if(idx===-1) return false;
    list[idx] = Object.assign({}, list[idx], updates);
    window.storage.saveData(PRODUCTS_KEY, list);
    return true;
}

function deleteProduct(id){
    if(!id) return false;
    const before = getProducts().length;
    const filtered = getProducts().filter(p=>String(p.id)!==String(id));
    if(filtered.length===before) return false;
    window.storage.saveData(PRODUCTS_KEY, filtered);
    return true;
}

window.productsAPI = { getProducts, getProductById, addProduct, updateProduct, deleteProduct };