const PRODUCT_KEY = 'shoestore_products';

function addProduct(product) {
    const products = getData(PRODUCT_KEY);
    product.id = generateId();
    products.push(product);
    saveData(PRODUCT_KEY, products);
}

function getProducts() {
    return getData(PRODUCT_KEY);
}

function updateProduct(id, updatedProduct) {
    const products = getProducts().map(p =>
        p.id === id ? { ...p, ...updatedProduct } : p
    );
    saveData(PRODUCT_KEY, products);
}

function deleteProduct(id) {
    const products = getProducts().filter(p => p.id !== id);
    saveData(PRODUCT_KEY, products);
}
