// dashboard.js - storage-backed dashboard UI for orders
(function(){
    const ORDERS_KEY = 'shoestore_orders';

    function _ensureArray(a){ return Array.isArray(a)?a:[]; }

    function getStoredOrders(){
        return window.ordersAPI?.getOrders() || window.storage.getData(ORDERS_KEY) || [];
    }

    function refreshLocal() {
        window.allOrders = _ensureArray(getStoredOrders());
        window.filteredOrders = window.allOrders.slice();
    }

    function escapeHtml(s){ if (s===undefined||s===null) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

    function formatDate(d){ try { return new Date(d).toLocaleDateString('fr-FR'); } catch(e){ return d; } }

    function statusLabel(s){ return {completed:'Complétée', pending:'En attente', cancelled:'Annulée'}[s]||s; }

    function renderRow(o){
        const order = o;
        const id = order.id;
        const customer = order.customer || order.client || order.customerName || '-';
        const product = order.product || (order.items && order.items[0] && order.items[0].name) || '-';
        const brand = order.brand || (order.items && order.items[0] && order.items[0].brand) || '-';
        const amount = Number(order.amount ?? order.total ?? 0);
        const status = order.status || 'pending';
        const date = formatDate(order.date || order.createdAt || new Date().toISOString());

        return `\n<tr data-order-id="${id}">\n<td>#${escapeHtml(id)}</td>\n<td>${escapeHtml(customer)}</td>\n<td>${escapeHtml(product)}</td>\n<td><span class="badge badge-${String(brand).toLowerCase()}">${escapeHtml(brand)}</span></td>\n<td>${amount.toLocaleString()} MAD</td>\n<td><span class="status-badge status-${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span></td>\n<td>${escapeHtml(date)}</td>\n<td class="text-end"><button class="btn btn-sm btn-primary edit-order" data-id="${id}"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger delete-order" data-id="${id}"><i class="fas fa-trash-alt"></i></button></td>\n</tr>`;
    }

    function displayOrders(list){
        const tbody = document.getElementById('ordersTableBody');
        if (!tbody) return console.warn('ordersTableBody not found');
        tbody.innerHTML = '';
        (list || window.filteredOrders || []).forEach(o => tbody.innerHTML += renderRow(o));
    }

    function updateStats(){
        const list = window.allOrders || [];
        const completed = list.filter(o => String(o.status).toLowerCase() === 'completed');
        const totalSales = completed.length;
        const totalRevenue = completed.reduce((s,o)=>s+Number(o.amount??o.total??0),0);
        const totalOrders = list.length;
        const totalProducts = new Set(list.map(o=>o.product|| (o.items && o.items[0] && o.items[0].name))).size || 0;

        const elSales = document.getElementById('totalSales');
        const elRevenue = document.getElementById('totalRevenue');
        const elOrders = document.getElementById('totalOrders');
        const elProducts = document.getElementById('totalProducts');
        if(elSales) elSales.textContent = totalSales;
        if(elRevenue) elRevenue.textContent = totalRevenue.toLocaleString() + ' MAD';
        if(elOrders) elOrders.textContent = totalOrders;
        if(elProducts) elProducts.textContent = totalProducts || 24;
    }

    function applySearch(q){
        const term = (q||'').toString().toLowerCase();
        window.filteredOrders = window.allOrders.filter(o => {
            const s = `${o.id} ${o.customer||o.client||''} ${o.product||''} ${o.brand||''}`.toLowerCase();
            return s.includes(term);
        });
        displayOrders(window.filteredOrders);
    }

    function applyFilter(status){
        if(!status||status==='all') window.filteredOrders = window.allOrders.slice();
        else window.filteredOrders = window.allOrders.filter(o=>String(o.status).toLowerCase()===String(status).toLowerCase());
        displayOrders(window.filteredOrders);
    }

    function handleEdit(id){
        const order = (window.allOrders||[]).find(o=>String(o.id)===String(id));
        if(!order) return alert('Commande introuvable');
        const newStatus = prompt('Nouveau statut (completed, pending, cancelled):', order.status||'pending');
        if(newStatus===null) return;
        const newAmountStr = prompt('Nouveau montant (MAD):', order.amount??order.total??0);
        if(newAmountStr===null) return;
        const newAmount = Number(newAmountStr)||0;
        const ok = window.ordersAPI.updateOrder(id, { status: newStatus, amount: newAmount });
        if(ok){
            refreshLocal();
            applySearch(document.getElementById('searchOrders')?.value || '');
            updateStats();
        } else alert('Mise à jour impossible');
    }

    function handleDelete(id){
        if(!confirm('Supprimer cette commande ?')) return;
        const ok = window.ordersAPI.deleteOrder(id);
        if(ok){ refreshLocal(); applySearch(document.getElementById('searchOrders')?.value || ''); updateStats(); }
        else alert('Suppression impossible');
    }

    function attachHandlers(){
        const tbody = document.getElementById('ordersTableBody');
        if(tbody) tbody.addEventListener('click', function(e){
            const ed = e.target.closest('.edit-order'); if(ed){ handleEdit(ed.getAttribute('data-id')); return; }
            const dd = e.target.closest('.delete-order'); if(dd){ handleDelete(dd.getAttribute('data-id')); return; }
        });

        const searchEl = document.getElementById('searchOrders');
        if(searchEl) searchEl.addEventListener('input', (e)=>applySearch(e.target.value));
    }

    // Create a floating "New Order" button and modal (no HTML file edits required)
    function createOrderButtonAndModal() {
        const tbody = document.getElementById('ordersTableBody');
        if (!tbody) return;
        const container = tbody.closest('.table-container') || document.body;

        // Avoid duplicate button
        if (document.getElementById('newOrderBtn')) return;

        const btn = document.createElement('button');
        btn.id = 'newOrderBtn';
        btn.className = 'btn btn-sm btn-success';
        btn.style.marginBottom = '12px';
        btn.innerHTML = '<i class="fas fa-plus"></i> Nouvelle commande';
        btn.addEventListener('click', openNewOrderModal);

        // insert before the table responsive div if possible
        const tableResponsive = container.querySelector('.table-responsive');
        if (tableResponsive && tableResponsive.parentNode) tableResponsive.parentNode.insertBefore(btn, tableResponsive);
        else container.insertBefore(btn, container.firstChild);

        // Modal markup (dynamically created)
        if (document.getElementById('newOrderModal')) return;
        const modal = document.createElement('div');
        modal.id = 'newOrderModal';
        modal.className = 'modal fade';
        modal.tabIndex = -1;
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Créer une commande</h5>
                        <button type="button" class="btn-close" aria-label="Close" id="closeNewOrderModal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-2"><input class="form-control" id="no_customer" placeholder="Nom du client"></div>
                        <div class="mb-2"><input class="form-control" id="no_product" placeholder="Produit"></div>
                        <div class="mb-2"><input class="form-control" id="no_brand" placeholder="Marque"></div>
                        <div class="mb-2"><input class="form-control" id="no_amount" placeholder="Montant (MAD)" type="number"></div>
                        <div class="mb-2">
                            <select id="no_status" class="form-control">
                                <option value="pending">En attente</option>
                                <option value="completed">Complétée</option>
                                <option value="cancelled">Annulée</option>
                            </select>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="no_cancel">Annuler</button>
                        <button type="button" class="btn btn-primary" id="no_save">Enregistrer</button>
                    </div>
                </div>
            </div>`;

        document.body.appendChild(modal);

        // simple show/hide (no bootstrap JS dependency required)
        function showModal() { modal.style.display = 'block'; modal.classList.add('show'); }
        function hideModal() { modal.style.display = 'none'; modal.classList.remove('show'); }

        document.getElementById('closeNewOrderModal').addEventListener('click', hideModal);
        document.getElementById('no_cancel').addEventListener('click', hideModal);
        document.getElementById('no_save').addEventListener('click', function(){
            const customer = document.getElementById('no_customer').value.trim();
            const product = document.getElementById('no_product').value.trim();
            const brand = document.getElementById('no_brand').value.trim();
            const amount = Number(document.getElementById('no_amount').value) || 0;
            const status = document.getElementById('no_status').value;

            if (!customer || !product) return alert('Veuillez renseigner au moins le nom du client et le produit.');

            const newOrder = window.ordersAPI.addOrder({
                customer: customer,
                product: product,
                brand: brand,
                amount: amount,
                status: status,
                date: new Date().toISOString()
            });

            hideModal();
            refreshLocal();
            applySearch(document.getElementById('searchOrders')?.value || '');
            updateStats();
            // clear inputs
            document.getElementById('no_customer').value = '';
            document.getElementById('no_product').value = '';
            document.getElementById('no_brand').value = '';
            document.getElementById('no_amount').value = '';
            document.getElementById('no_status').value = 'pending';
        });

        // expose open function
        window.openNewOrderModal = function(){ showModal(); };
        function openNewOrderModal(){ showModal(); }
    }

    /* Clients UI: create button + modal and attach handlers */
    function createClientsUI(){
        const section = document.getElementById('customers-section');
        if(!section) return;
        // container area inside section
        const container = section.querySelector('.table-container') || section;

        if (!document.getElementById('newClientBtn')){
            const btn = document.createElement('button');
            btn.id = 'newClientBtn';
            btn.className = 'btn btn-sm btn-success';
            btn.style.marginBottom = '12px';
            btn.innerHTML = '<i class="fas fa-user-plus"></i> Nouveau client';
            btn.addEventListener('click', openNewClientModal);
            if(container.firstChild) container.insertBefore(btn, container.firstChild); else container.appendChild(btn);
        }

        if (document.getElementById('newClientModal')) return;
        const modal = document.createElement('div');
        modal.id = 'newClientModal';
        modal.className = 'modal fade';
        modal.tabIndex = -1;
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Créer un client</h5>
                        <button type="button" class="btn-close" aria-label="Close" id="closeNewClientModal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-2"><input class="form-control" id="nc_name" placeholder="Nom"></div>
                        <div class="mb-2"><input class="form-control" id="nc_email" placeholder="Email"></div>
                        <div class="mb-2"><input class="form-control" id="nc_phone" placeholder="Téléphone"></div>
                        <div class="mb-2"><input class="form-control" id="nc_address" placeholder="Adresse"></div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="nc_cancel">Annuler</button>
                        <button type="button" class="btn btn-primary" id="nc_save">Enregistrer</button>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(modal);

        function showModal(){ modal.style.display='block'; modal.classList.add('show'); }
        function hideModal(){ modal.style.display='none'; modal.classList.remove('show'); }

        document.getElementById('closeNewClientModal').addEventListener('click', hideModal);
        document.getElementById('nc_cancel').addEventListener('click', hideModal);
        document.getElementById('nc_save').addEventListener('click', function(){
            const name = document.getElementById('nc_name').value.trim();
            if(!name) return alert('Nom requis');
            const email = document.getElementById('nc_email').value.trim();
            const phone = document.getElementById('nc_phone').value.trim();
            const address = document.getElementById('nc_address').value.trim();
            window.clientsAPI.addClient({ name, email, phone, address });
            hideModal();
            refreshClients();
        });

        window.openNewClientModal = function(){ showModal(); };
        function openNewClientModal(){ showModal(); }

        // Clients table inside section
        if(!section.querySelector('#clientsTableBody')){
            const tableHtml = `
                <div class="table-responsive mt-3">
                  <table class="table table-hover">
                    <thead><tr><th>ID</th><th>Nom</th><th>Email</th><th>Téléphone</th><th>Adresse</th><th></th></tr></thead>
                    <tbody id="clientsTableBody"></tbody>
                  </table>
                </div>`;
            container.insertAdjacentHTML('beforeend', tableHtml);
        }

        // delegated handlers
        const tbody = document.getElementById('clientsTableBody');
        tbody && tbody.addEventListener('click', function(e){
            const edit = e.target.closest('.edit-client');
            const del = e.target.closest('.delete-client');
            if(edit){ openEditClientPrompt(edit.getAttribute('data-id')); }
            if(del){ if(confirm('Supprimer ce client ?')){ window.clientsAPI.deleteClient(del.getAttribute('data-id')); refreshClients(); } }
        });

        // helpers
        window.refreshClients = function(){
            const list = window.clientsAPI.getClients();
            const el = document.getElementById('clientsTableBody');
            if(!el) return;
            el.innerHTML = '';
            list.forEach(c=> el.innerHTML += `
                <tr data-id="${c.id}"><td>#${c.id}</td><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.email)}</td><td>${escapeHtml(c.phone)}</td><td>${escapeHtml(c.address)}</td><td class="text-end"><button class="btn btn-sm btn-primary edit-client" data-id="${c.id}"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger delete-client" data-id="${c.id}"><i class="fas fa-trash-alt"></i></button></td></tr>
            `);
        };

        function openEditClientPrompt(id){
            const c = window.clientsAPI.getClientById(id);
            if(!c) return alert('Client introuvable');
            const name = prompt('Nom:', c.name); if(name===null) return;
            const email = prompt('Email:', c.email); if(email===null) return;
            const phone = prompt('Téléphone:', c.phone); if(phone===null) return;
            const addr = prompt('Adresse:', c.address); if(addr===null) return;
            window.clientsAPI.updateClient(id, { name, email, phone, address: addr });
            refreshClients();
        }

        // initial fill
        refreshClients();
    }

    /* Products UI: create button + modal and attach handlers */
    function createProductsUI(){
        const section = document.getElementById('products-section');
        if(!section) return;
        const container = section.querySelector('.table-container') || section;

        if (!document.getElementById('newProductBtn')){
            const btn = document.createElement('button');
            btn.id = 'newProductBtn';
            btn.className = 'btn btn-sm btn-success';
            btn.style.marginBottom = '12px';
            btn.innerHTML = '<i class="fas fa-box-open"></i> Nouveau produit';
            btn.addEventListener('click', openNewProductModal);
            if(container.firstChild) container.insertBefore(btn, container.firstChild); else container.appendChild(btn);
        }

        if (document.getElementById('newProductModal')) return;
        const modal = document.createElement('div');
        modal.id = 'newProductModal';
        modal.className = 'modal fade';
        modal.tabIndex = -1;
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Créer un produit</h5>
                        <button type="button" class="btn-close" aria-label="Close" id="closeNewProductModal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-2"><input class="form-control" id="np_name" placeholder="Nom"></div>
                        <div class="mb-2"><input class="form-control" id="np_brand" placeholder="Marque"></div>
                        <div class="mb-2"><input class="form-control" id="np_price" placeholder="Prix (MAD)" type="number"></div>
                        <div class="mb-2"><input class="form-control" id="np_stock" placeholder="Stock" type="number"></div>
                        <div class="mb-2"><input class="form-control" id="np_image" placeholder="URL image ou base64"></div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="np_cancel">Annuler</button>
                        <button type="button" class="btn btn-primary" id="np_save">Enregistrer</button>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(modal);

        function showModal(){ modal.style.display='block'; modal.classList.add('show'); }
        function hideModal(){ modal.style.display='none'; modal.classList.remove('show'); }

        document.getElementById('closeNewProductModal').addEventListener('click', hideModal);
        document.getElementById('np_cancel').addEventListener('click', hideModal);
        document.getElementById('np_save').addEventListener('click', function(){
            const name = document.getElementById('np_name').value.trim();
            if(!name) return alert('Nom requis');
            const brand = document.getElementById('np_brand').value.trim();
            const price = Number(document.getElementById('np_price').value) || 0;
            const stock = Number(document.getElementById('np_stock').value) || 0;
            const image = document.getElementById('np_image').value.trim();
            window.productsAPI.addProduct({ name, brand, price, stock, image });
            hideModal();
            refreshProducts();
        });

        window.openNewProductModal = function(){ showModal(); };
        function openNewProductModal(){ showModal(); }

        if(!section.querySelector('#productsTableBody')){
            const tableHtml = `
                <div class="table-responsive mt-3">
                  <table class="table table-hover">
                    <thead><tr><th>ID</th><th>Nom</th><th>Marque</th><th>Prix</th><th>Stock</th><th></th></tr></thead>
                    <tbody id="productsTableBody"></tbody>
                  </table>
                </div>`;
            container.insertAdjacentHTML('beforeend', tableHtml);
        }

        const tbody = document.getElementById('productsTableBody');
        tbody && tbody.addEventListener('click', function(e){
            const edit = e.target.closest('.edit-product');
            const del = e.target.closest('.delete-product');
            if(edit) openEditProductPrompt(edit.getAttribute('data-id'));
            if(del){ if(confirm('Supprimer ce produit ?')){ window.productsAPI.deleteProduct(del.getAttribute('data-id')); refreshProducts(); } }
        });

        window.refreshProducts = function(){
            const list = window.productsAPI.getProducts();
            const el = document.getElementById('productsTableBody');
            if(!el) return;
            el.innerHTML = '';
            list.forEach(p=> el.innerHTML += `
                <tr data-id="${p.id}"><td>#${p.id}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.brand)}</td><td>${Number(p.price).toLocaleString()} MAD</td><td>${p.stock}</td><td class="text-end"><button class="btn btn-sm btn-primary edit-product" data-id="${p.id}"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger delete-product" data-id="${p.id}"><i class="fas fa-trash-alt"></i></button></td></tr>
            `);
        };

        function openEditProductPrompt(id){
            const p = window.productsAPI.getProductById(id);
            if(!p) return alert('Produit introuvable');
            const name = prompt('Nom:', p.name); if(name===null) return;
            const brand = prompt('Marque:', p.brand); if(brand===null) return;
            const priceStr = prompt('Prix (MAD):', p.price||0); if(priceStr===null) return;
            const stockStr = prompt('Stock:', p.stock||0); if(stockStr===null) return;
            window.productsAPI.updateProduct(id, { name, brand, price: Number(priceStr)||0, stock: Number(stockStr)||0 });
            refreshProducts();
        }

        refreshProducts();
    }

    // Wire HTML form buttons (orders, clients, products) to CRUD APIs
    function wireHtmlForms(){
        console.debug('dashboard: wiring HTML forms');

        function safeAddOrder(data){
            try{
                if(window.ordersAPI && typeof window.ordersAPI.addOrder === 'function') return window.ordersAPI.addOrder(data);
                // fallback: use storage directly
                const list = window.storage.getData(ORDERS_KEY) || [];
                const id = window.storage.generateId ? window.storage.generateId('order') : ('o'+Date.now());
                const order = Object.assign({ id, date: new Date().toISOString() }, data);
                list.unshift(order);
                window.storage.saveData(ORDERS_KEY, list);
                return order;
            }catch(e){ console.error('safeAddOrder error', e); }
        }

        function safeUpdateOrder(id, updates){
            try{
                if(window.ordersAPI && typeof window.ordersAPI.updateOrder === 'function') return window.ordersAPI.updateOrder(id, updates);
                const list = window.storage.getData(ORDERS_KEY) || [];
                const idx = list.findIndex(o=>String(o.id)===String(id));
                if(idx===-1) return false;
                list[idx] = Object.assign({}, list[idx], updates);
                window.storage.saveData(ORDERS_KEY, list);
                return true;
            }catch(e){ console.error('safeUpdateOrder error', e); }
        }
        // Order quick form at top of table
        const ofSave = document.getElementById('of_save');
        const ofCancel = document.getElementById('of_cancel');
        if(ofSave) ofSave.addEventListener('click', function(){
            const id = document.getElementById('of_id').value || null;
            const customer = document.getElementById('of_customer').value.trim();
            const product = document.getElementById('of_product').value.trim();
            const brand = document.getElementById('of_brand').value.trim();
            const amount = Number(document.getElementById('of_amount').value) || 0;
            const status = document.getElementById('of_status').value;
            if(!customer || !product) return alert('Nom du client et produit requis');
            if(id){
                const ok = safeUpdateOrder(id, { customer, product, brand, amount, status });
                if(!ok) console.warn('updateOrder failed for', id);
            } else {
                const newOrder = safeAddOrder({ customer, product, brand, amount, status, date: new Date().toISOString() });
                if(!newOrder) console.warn('addOrder failed');
            }
            refreshLocal(); applySearch(document.getElementById('searchOrders')?.value || ''); updateStats();
            // clear
            document.getElementById('of_id').value = '';
            document.getElementById('of_customer').value = '';
            document.getElementById('of_product').value = '';
            document.getElementById('of_brand').value = '';
            document.getElementById('of_amount').value = '';
            document.getElementById('of_status').value = 'pending';
        });
        if(ofCancel) ofCancel.addEventListener('click', function(){
            document.getElementById('of_id').value = '';
            document.getElementById('of_customer').value = '';
            document.getElementById('of_product').value = '';
            document.getElementById('of_brand').value = '';
            document.getElementById('of_amount').value = '';
            document.getElementById('of_status').value = 'pending';
        });

        // Orders section form
        const ordersNewBtn = document.getElementById('orders_new_btn');
        const ordersSave = document.getElementById('orders_save');
        if(ordersNewBtn) ordersNewBtn.addEventListener('click', function(){
            document.getElementById('orders_id').value = '';
            document.getElementById('orders_customer').value = '';
            document.getElementById('orders_product').value = '';
            document.getElementById('orders_brand').value = '';
            document.getElementById('orders_amount').value = '';
            document.getElementById('orders_status').value = 'pending';
        });
        if(ordersSave) ordersSave.addEventListener('click', function(){
            const id = document.getElementById('orders_id').value || null;
            const customer = document.getElementById('orders_customer').value.trim();
            const product = document.getElementById('orders_product').value.trim();
            const brand = document.getElementById('orders_brand').value.trim();
            const amount = Number(document.getElementById('orders_amount').value) || 0;
            const status = document.getElementById('orders_status').value;
            if(!customer || !product) return alert('Nom du client et produit requis');
            if(id) {
                const ok = safeUpdateOrder(id, { customer, product, brand, amount, status });
                if(!ok) console.warn('updateOrder failed for', id);
            }
            else {
                const newOrder = safeAddOrder({ customer, product, brand, amount, status, date: new Date().toISOString() });
                if(!newOrder) console.warn('addOrder failed');
            }
            refreshLocal(); applySearch(document.getElementById('searchOrders')?.value || ''); updateStats();
        });

        // Clients form
        const clientsNew = document.getElementById('clients_new_btn');
        const clientSave = document.getElementById('cf_save');
        if(clientsNew) clientsNew.addEventListener('click', function(){
            document.getElementById('cf_id').value = '';
            document.getElementById('cf_name').value = '';
            document.getElementById('cf_email').value = '';
            document.getElementById('cf_phone').value = '';
            document.getElementById('cf_address').value = '';
        });
        if(clientSave) clientSave.addEventListener('click', function(){
            const id = document.getElementById('cf_id').value || null;
            const name = document.getElementById('cf_name').value.trim();
            const email = document.getElementById('cf_email').value.trim();
            const phone = document.getElementById('cf_phone').value.trim();
            const address = document.getElementById('cf_address').value.trim();
            if(!name) return alert('Nom requis');
            if(id) window.clientsAPI.updateClient(id, { name, email, phone, address });
            else window.clientsAPI.addClient({ name, email, phone, address });
            window.refreshClients && window.refreshClients();
        });

        // Products form
        const productsNew = document.getElementById('products_new_btn');
        const pfSave = document.getElementById('pf_save');
        if(productsNew) productsNew.addEventListener('click', function(){
            document.getElementById('pf_id').value = '';
            document.getElementById('pf_name').value = '';
            document.getElementById('pf_brand').value = '';
            document.getElementById('pf_price').value = '';
            document.getElementById('pf_stock').value = '';
            document.getElementById('pf_image').value = '';
        });
        if(pfSave) pfSave.addEventListener('click', function(){
            const id = document.getElementById('pf_id').value || null;
            const name = document.getElementById('pf_name').value.trim();
            const brand = document.getElementById('pf_brand').value.trim();
            const price = Number(document.getElementById('pf_price').value) || 0;
            const stock = Number(document.getElementById('pf_stock').value) || 0;
            const image = document.getElementById('pf_image').value.trim();
            if(!name) return alert('Nom du produit requis');
            if(id) window.productsAPI.updateProduct(id, { name, brand, price, stock, image });
            else window.productsAPI.addProduct({ name, brand, price, stock, image });
            window.refreshProducts && window.refreshProducts();
        });
    }

    function init(){
        // If no stored orders, seed from inline sample `orders` if present
        const stored = getStoredOrders();
        if(!Array.isArray(stored) || stored.length===0){ if(Array.isArray(window.orders) && window.orders.length>0){ window.storage.saveData(ORDERS_KEY, window.orders.slice()); } }

        refreshLocal();
        attachHandlers();
        createOrderButtonAndModal();
        createClientsUI();
        createProductsUI();
        // Replace global helpers used in inline scripts
        window.displayOrders = function(list){ displayOrders(list || window.filteredOrders); };
        window.updateStats = function(){ updateStats(); };
        window.filterOrders = function(status){ applyFilter(status); };

        wireHtmlForms();
        updateStats();
        displayOrders(window.filteredOrders);
    }

    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init);
    else init();

})();
