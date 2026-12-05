(() => {
  const CATEGORY_PRIORITY = ['Entradas', 'Principales', 'Postres', 'Tragos', 'Bebidas'];

  const state = {
    currentUser: null,
    activeTab: 'catalogo',
    sort: 'name_asc',
    searchQuery: '',
    selectedCategory: 'Todas',
    products: [],
    cart: [],
    orders: [],
    users: [],
    isCartOpen: false
  };

  const els = {
    loadingView: document.getElementById('loading-view'),
    loginView: document.getElementById('login-view'),
    dashboardView: document.getElementById('dashboard-view'),

    loginForm: document.getElementById('login-form'),
    loginUsername: document.getElementById('login-username'),
    loginPin: document.getElementById('login-pin'),
    loginError: document.getElementById('login-error'),
    loginSubmit: document.getElementById('login-submit'),

    logoutBtn: document.getElementById('logout-btn'),
    currentUserName: document.getElementById('current-user-name'),
    currentUserRole: document.getElementById('current-user-role'),

    navTabs: Array.from(document.querySelectorAll('.nav-tab')),
    navTabUsers: document.getElementById('nav-tab-users'),
    ordersCountBadge: document.getElementById('orders-count-badge'),
    globalToast: document.getElementById('global-toast'),

    menuSection: document.getElementById('menu-section'),
    menuHeading: document.getElementById('menu-heading'),
    menuSubheading: document.getElementById('menu-subheading'),
    toggleNewProductBtn: document.getElementById('toggle-new-product-btn'),
    newProductForm: document.getElementById('new-product-form'),
    prodName: document.getElementById('prod-name'),
    prodKind: document.getElementById('prod-kind'),
    prodCategory: document.getElementById('prod-category'),
    prodPrice: document.getElementById('prod-price'),
    prodDescription: document.getElementById('prod-description'),
    prodAvailable: document.getElementById('prod-available'),
    newProductFeedback: document.getElementById('new-product-feedback'),
    cancelNewProductBtn: document.getElementById('cancel-new-product-btn'),

    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    sortButtons: Array.from(document.querySelectorAll('.sort-btn')),
    categoryChips: document.getElementById('category-chips'),
    catalogContainer: document.getElementById('catalog-container'),

    ordersSection: document.getElementById('orders-section'),
    refreshOrdersBtn: document.getElementById('refresh-orders-btn'),
    ordersList: document.getElementById('orders-list'),

    usersSection: document.getElementById('users-section'),
    createUserForm: document.getElementById('create-user-form'),
    newUserFullname: document.getElementById('new-user-fullname'),
    newUserUsername: document.getElementById('new-user-username'),
    newUserPin: document.getElementById('new-user-pin'),
    newUserRole: document.getElementById('new-user-role'),
    userFormFeedback: document.getElementById('user-form-feedback'),
    usersList: document.getElementById('users-list'),

    cartBackdrop: document.getElementById('cart-backdrop'),
    cartPanel: document.getElementById('cart-panel'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    cartHeaderCount: document.getElementById('cart-header-count'),
    orderTableInput: document.getElementById('order-table-input'),
    quickTableButtons: Array.from(document.querySelectorAll('.table-chip')),
    orderNotesInput: document.getElementById('order-notes-input'),
    cartItemsList: document.getElementById('cart-items-list'),
    cartFeedback: document.getElementById('cart-feedback'),
    cartTotalAmount: document.getElementById('cart-total-amount'),
    clearCartBtn: document.getElementById('clear-cart-btn'),
    confirmOrderBtn: document.getElementById('confirm-order-btn'),

    mobileCartBar: document.getElementById('mobile-cart-bar'),
    mobileCartCount: document.getElementById('mobile-cart-count'),
    mobileCartTotal: document.getElementById('mobile-cart-total'),
    openCartBtn: document.getElementById('open-cart-btn')
  };

  function showView(viewName) {
    els.loadingView.classList.add('hidden');
    els.loginView.classList.add('hidden');
    els.dashboardView.classList.add('hidden');

    if (viewName === 'loading') els.loadingView.classList.remove('hidden');
    if (viewName === 'login') els.loginView.classList.remove('hidden');
    if (viewName === 'dashboard') els.dashboardView.classList.remove('hidden');
  }

  function showAlert(element, message, type) {
    if (!message) {
      element.textContent = '';
      element.classList.add('hidden');
      element.classList.remove('alert-error', 'alert-success');
      return;
    }

    element.textContent = message;
    element.classList.remove('hidden', 'alert-error', 'alert-success');
    element.classList.add(type === 'success' ? 'alert-success' : 'alert-error');
  }

  let toastTimeout = null;
  function showGlobalToast(message, type = 'success') {
    showAlert(els.globalToast, message, type);
    if (toastTimeout) clearTimeout(toastTimeout);
    if (message) {
      toastTimeout = setTimeout(() => {
        showAlert(els.globalToast, '', 'success');
      }, 4500);
    }
  }

  function formatPrice(amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return '$ 0';
    return '$ ' + num.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function formatDateTime(isoString) {
    if (!isoString) return '';
    const normalized = isoString.includes('T') ? isoString : isoString.replace(' ', 'T') + 'Z';
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function handleSessionExpired(message) {
    state.currentUser = null;
    state.products = [];
    state.cart = [];
    state.orders = [];
    state.users = [];
    setCartDrawerOpen(false);
    showAlert(els.userFormFeedback, '', 'success');
    showAlert(els.loginError, message || 'Tu sesión finalizó. Volvé a ingresar.', 'error');
    showView('login');
  }

  async function apiRequest(url, options = {}) {
    const fetchOptions = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    };

    let response;
    try {
      response = await fetch(url, fetchOptions);
    } catch {
      throw new Error(
        'No se pudo conectar con el servidor local. Verificá que la PC siga encendida y en la misma red Wi-Fi.'
      );
    }

    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const error = new Error(data.error || `Error ${response.status}`);
      error.status = response.status;
      throw error;
    }

    return data;
  }

  function setCartDrawerOpen(isOpen) {
    state.isCartOpen = isOpen;
    if (isOpen) {
      els.cartPanel.classList.add('is-open');
      els.cartBackdrop.classList.remove('hidden');
    } else {
      els.cartPanel.classList.remove('is-open');
      els.cartBackdrop.classList.add('hidden');
    }
  }

  function sortProductsList(items, sortKey) {
    const copy = [...items];
    copy.sort((a, b) => {
      if (sortKey === 'price_asc') {
        if (a.price !== b.price) return a.price - b.price;
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      }
      if (sortKey === 'price_desc') {
        if (a.price !== b.price) return b.price - a.price;
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      }
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    });
    return copy;
  }

  function sortCategories(categories) {
    return [...categories].sort((a, b) => {
      const idxA = CATEGORY_PRIORITY.indexOf(a);
      const idxB = CATEGORY_PRIORITY.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b, 'es', { sensitivity: 'base' });
    });
  }

  function getCartQuantity(productId) {
    const entry = state.cart.find((item) => item.product.id === productId);
    return entry ? entry.quantity : 0;
  }

  function changeCartQuantity(product, delta) {
    showAlert(els.cartFeedback, '', 'error');
    const existingIndex = state.cart.findIndex((item) => item.product.id === product.id);

    if (existingIndex === -1) {
      if (delta > 0) {
        state.cart.push({ product, quantity: delta });
      }
    } else {
      const nextQuantity = state.cart[existingIndex].quantity + delta;
      if (nextQuantity <= 0) {
        // Al llegar a 0, se elimina automáticamente del carrito sin afectar al resto
        state.cart.splice(existingIndex, 1);
      } else {
        state.cart[existingIndex].quantity = Math.min(99, nextQuantity);
      }
    }

    renderCart();
    renderCatalog();
  }

  function createStepper(product, quantity) {
    const stepper = document.createElement('div');
    stepper.className = 'stepper';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'stepper-btn';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', `Restar ${product.name}`);
    minusBtn.addEventListener('click', () => changeCartQuantity(product, -1));

    const qtySpan = document.createElement('span');
    qtySpan.className = 'stepper-qty';
    qtySpan.textContent = String(quantity);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'stepper-btn is-plus';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', `Sumar ${product.name}`);
    plusBtn.addEventListener('click', () => changeCartQuantity(product, 1));

    stepper.appendChild(minusBtn);
    stepper.appendChild(qtySpan);
    stepper.appendChild(plusBtn);
    return stepper;
  }

  function renderCart() {
    els.cartItemsList.replaceChildren();

    let totalItems = 0;
    let totalAmount = 0;

    for (const entry of state.cart) {
      totalItems += entry.quantity;
      totalAmount += Number(entry.product.price) * entry.quantity;
    }

    const itemLabel = totalItems === 1 ? '1 ítem' : `${totalItems} ítems`;
    els.cartHeaderCount.textContent = itemLabel;
    els.cartTotalAmount.textContent = formatPrice(totalAmount);
    els.mobileCartCount.textContent = `${itemLabel} en pedido`;
    els.mobileCartTotal.textContent = formatPrice(totalAmount);

    const hasItems = state.cart.length > 0;
    els.clearCartBtn.disabled = !hasItems;
    els.confirmOrderBtn.disabled = !hasItems;

    if (!hasItems) {
      const empty = document.createElement('div');
      empty.className = 'cart-empty';
      empty.textContent = 'Todavía no agregaste productos. Tocá "+ Agregar" en el catálogo o la carta.';
      els.cartItemsList.appendChild(empty);
      return;
    }

    for (const entry of state.cart) {
      const { product, quantity } = entry;
      const subtotal = Number(product.price) * quantity;

      const row = document.createElement('div');
      row.className = 'cart-item-row';

      const top = document.createElement('div');
      top.className = 'cart-item-top';

      const nameEl = document.createElement('div');
      nameEl.className = 'cart-item-name';
      nameEl.textContent = product.name;

      const unitEl = document.createElement('span');
      unitEl.className = 'cart-item-unit';
      unitEl.textContent = `${formatPrice(product.price)} c/u`;

      top.appendChild(nameEl);
      top.appendChild(unitEl);

      const bottom = document.createElement('div');
      bottom.className = 'cart-item-bottom';

      const subtotalEl = document.createElement('strong');
      subtotalEl.className = 'cart-item-subtotal';
      subtotalEl.textContent = formatPrice(subtotal);

      bottom.appendChild(createStepper(product, quantity));
      bottom.appendChild(subtotalEl);

      row.appendChild(top);
      row.appendChild(bottom);
      els.cartItemsList.appendChild(row);
    }
  }

  function renderCategoryChips(allKindProducts) {
    els.categoryChips.replaceChildren();

    const uniqueCategories = sortCategories(
      Array.from(new Set(allKindProducts.map((item) => item.category)))
    );

    if (state.selectedCategory !== 'Todas' && !uniqueCategories.includes(state.selectedCategory)) {
      state.selectedCategory = 'Todas';
    }

    const chipNames = ['Todas', ...uniqueCategories];
    for (const catName of chipNames) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `filter-chip${state.selectedCategory === catName ? ' is-active' : ''}`;
      chip.textContent = catName;
      chip.addEventListener('click', () => {
        state.selectedCategory = catName;
        renderCatalog();
      });
      els.categoryChips.appendChild(chip);
    }
  }

  function createProductCard(product) {
    const card = document.createElement('article');
    card.className = `product-card${product.available ? '' : ' is-unavailable'}`;

    const body = document.createElement('div');
    body.className = 'stack';
    body.style.gap = '6px';

    const top = document.createElement('div');
    top.className = 'product-top';

    const nameEl = document.createElement('div');
    nameEl.className = 'product-name';
    nameEl.textContent = product.name;

    const priceEl = document.createElement('div');
    priceEl.className = 'product-price';
    priceEl.textContent = formatPrice(product.price);

    top.appendChild(nameEl);
    top.appendChild(priceEl);
    body.appendChild(top);

    if (product.description) {
      const descEl = document.createElement('p');
      descEl.className = 'product-desc';
      descEl.textContent = product.description;
      body.appendChild(descEl);
    }

    const badges = document.createElement('div');
    badges.className = 'product-badges';

    const catBadge = document.createElement('span');
    catBadge.className = 'badge badge-nostock';
    catBadge.textContent = product.category;
    badges.appendChild(catBadge);

    const availBadge = document.createElement('span');
    availBadge.className = `badge ${product.available ? 'badge-active' : 'badge-inactive'}`;
    availBadge.textContent = product.available ? 'Disponible' : 'No disponible';
    badges.appendChild(availBadge);

    body.appendChild(badges);
    card.appendChild(body);

    const actions = document.createElement('div');
    actions.className = 'product-actions';

    if (product.available) {
      const qtyInCart = getCartQuantity(product.id);
      if (qtyInCart > 0) {
        actions.appendChild(createStepper(product, qtyInCart));
      } else {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn-primary btn-sm';
        addBtn.textContent = '+ Agregar';
        addBtn.addEventListener('click', () => changeCartQuantity(product, 1));
        actions.appendChild(addBtn);
      }
    } else {
      const disabledBtn = document.createElement('button');
      disabledBtn.type = 'button';
      disabledBtn.className = 'btn btn-outline btn-sm';
      disabledBtn.textContent = 'No disponible';
      disabledBtn.disabled = true;
      actions.appendChild(disabledBtn);
    }

    if (state.currentUser && state.currentUser.role === 'dueño') {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = `btn btn-sm ${product.available ? 'btn-danger-outline' : 'btn-success-outline'}`;
      toggleBtn.textContent = product.available ? 'Pausar' : 'Habilitar';
      toggleBtn.addEventListener('click', () => toggleProductAvailability(product, !product.available, toggleBtn));
      actions.appendChild(toggleBtn);
    }

    card.appendChild(actions);
    return card;
  }

  function renderCatalog() {
    if (state.activeTab !== 'catalogo' && state.activeTab !== 'carta') {
      return;
    }

    const activeKind = state.activeTab === 'carta' ? 'comida' : 'bebida';
    const allKindProducts = state.products.filter((item) => item.kind === activeKind);

    renderCategoryChips(allKindProducts);

    const query = state.searchQuery.trim().toLowerCase();
    const filtered = allKindProducts.filter((item) => {
      if (state.selectedCategory !== 'Todas' && item.category !== state.selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query)) ||
        item.category.toLowerCase().includes(query)
      );
    });

    els.catalogContainer.replaceChildren();

    if (filtered.length === 0) {
      const emptyCard = document.createElement('div');
      emptyCard.className = 'card';

      const msg = document.createElement('p');
      msg.className = 'muted';
      msg.textContent = query
        ? `No se encontraron resultados para "${state.searchQuery}" en esta sección.`
        : 'No hay productos cargados en esta categoría.';
      emptyCard.appendChild(msg);

      if (query) {
        const otherKind = activeKind === 'bebida' ? 'comida' : 'bebida';
        const otherTab = activeKind === 'bebida' ? 'carta' : 'catalogo';
        const otherLabel = activeKind === 'bebida' ? 'Carta de comidas' : 'Catálogo · Bebidas';
        const otherMatches = state.products.filter(
          (item) =>
            item.kind === otherKind &&
            (item.name.toLowerCase().includes(query) ||
              (item.description && item.description.toLowerCase().includes(query)))
        );

        if (otherMatches.length > 0) {
          const jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'btn btn-outline btn-sm';
          jumpBtn.style.marginTop = '10px';
          jumpBtn.textContent = `Ver ${otherMatches.length} coincidencia(s) en ${otherLabel}`;
          jumpBtn.addEventListener('click', () => switchTab(otherTab));
          emptyCard.appendChild(jumpBtn);
        }
      }

      els.catalogContainer.appendChild(emptyCard);
      return;
    }

    // En la Carta de comidas (o si "Todas" está activo en Carta), agrupamos por categorías respetando RF-12 y RF-01
    if (activeKind === 'comida') {
      const grouped = new Map();
      for (const item of filtered) {
        if (!grouped.has(item.category)) {
          grouped.set(item.category, []);
        }
        grouped.get(item.category).push(item);
      }

      const orderedCategories = sortCategories(Array.from(grouped.keys()));
      for (const categoryName of orderedCategories) {
        const groupSection = document.createElement('section');
        groupSection.className = 'category-group';

        const heading = document.createElement('div');
        heading.className = 'category-heading';

        const h3 = document.createElement('h3');
        h3.textContent = categoryName;

        const sortedItems = sortProductsList(grouped.get(categoryName), state.sort);
        const count = document.createElement('span');
        count.className = 'category-count';
        count.textContent = sortedItems.length === 1 ? '1 plato' : `${sortedItems.length} platos`;

        heading.appendChild(h3);
        heading.appendChild(count);
        groupSection.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'products-grid';
        for (const dish of sortedItems) {
          grid.appendChild(createProductCard(dish));
        }
        groupSection.appendChild(grid);

        els.catalogContainer.appendChild(groupSection);
      }
      return;
    }

    // En Catálogo (Bebidas y Tragos), mostramos ordenamiento automático directo según RF-01
    const sorted = sortProductsList(filtered, state.sort);
    const grid = document.createElement('div');
    grid.className = 'products-grid';
    for (const item of sorted) {
      grid.appendChild(createProductCard(item));
    }
    els.catalogContainer.appendChild(grid);
  }

  function renderOrders() {
    els.ordersList.replaceChildren();
    els.ordersCountBadge.textContent = String(state.orders.length);
    els.ordersCountBadge.classList.toggle('hidden', state.orders.length === 0);

    if (!state.orders.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'Todavía no hay pedidos confirmados en esta sesión del sistema.';
      els.ordersList.appendChild(empty);
      return;
    }

    for (const order of state.orders) {
      const card = document.createElement('article');
      card.className = 'order-card';

      const top = document.createElement('div');
      top.className = 'order-top';

      const title = document.createElement('div');
      title.className = 'order-title';
      title.textContent = `Pedido #${order.id} · ${order.table_ref}`;

      const total = document.createElement('div');
      total.className = 'order-total';
      total.textContent = formatPrice(order.total_amount);

      top.appendChild(title);
      top.appendChild(total);

      const meta = document.createElement('div');
      meta.className = 'order-meta';
      meta.textContent = `Tomado por: ${order.waiter_name} (@${order.waiter_username}) · ${formatDateTime(order.created_at)}`;

      card.appendChild(top);
      card.appendChild(meta);

      if (order.notes) {
        const noteEl = document.createElement('div');
        noteEl.className = 'order-meta';
        noteEl.textContent = `Nota: ${order.notes}`;
        card.appendChild(noteEl);
      }

      const ul = document.createElement('ul');
      ul.className = 'order-items-ul';
      for (const item of order.items || []) {
        const li = document.createElement('li');
        li.textContent = `${item.quantity}x ${item.product_name} — ${formatPrice(item.subtotal)}`;
        ul.appendChild(li);
      }

      card.appendChild(ul);
      els.ordersList.appendChild(card);
    }
  }

  function createRoleBadge(role) {
    const badge = document.createElement('span');
    const isOwner = role === 'dueño';
    badge.className = `badge ${isOwner ? 'badge-owner' : 'badge-waiter'}`;
    badge.textContent = isOwner ? 'Dueño' : 'Mozo';
    return badge;
  }

  function renderUsers() {
    els.usersList.replaceChildren();

    if (!state.users.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No hay usuarios registrados.';
      els.usersList.appendChild(empty);
      return;
    }

    for (const user of state.users) {
      const row = document.createElement('div');
      row.className = `user-row${user.active ? '' : ' is-disabled'}`;

      const meta = document.createElement('div');
      meta.className = 'user-meta';

      const titleLine = document.createElement('div');
      titleLine.className = 'user-title-line';

      const nameEl = document.createElement('strong');
      nameEl.textContent = user.full_name;
      titleLine.appendChild(nameEl);
      titleLine.appendChild(createRoleBadge(user.role));

      const statusBadge = document.createElement('span');
      statusBadge.className = `badge ${user.active ? 'badge-active' : 'badge-inactive'}`;
      statusBadge.textContent = user.active ? 'Habilitado' : 'Deshabilitado';
      titleLine.appendChild(statusBadge);

      const subline = document.createElement('div');
      subline.className = 'user-subline';
      subline.textContent = `Usuario: @${user.username}`;

      meta.appendChild(titleLine);
      meta.appendChild(subline);
      row.appendChild(meta);

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      const isSelf = state.currentUser && user.id === state.currentUser.id;

      if (isSelf) {
        actionBtn.className = 'btn btn-outline btn-sm';
        actionBtn.textContent = 'Sesión actual';
        actionBtn.disabled = true;
      } else if (user.active) {
        actionBtn.className = 'btn btn-danger-outline btn-sm';
        actionBtn.textContent = 'Deshabilitar';
        actionBtn.addEventListener('click', () => toggleUserStatus(user, false, actionBtn));
      } else {
        actionBtn.className = 'btn btn-success-outline btn-sm';
        actionBtn.textContent = 'Habilitar';
        actionBtn.addEventListener('click', () => toggleUserStatus(user, true, actionBtn));
      }

      row.appendChild(actionBtn);
      els.usersList.appendChild(row);
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    state.selectedCategory = 'Todas';

    for (const btn of els.navTabs) {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    }

    els.menuSection.classList.add('hidden');
    els.ordersSection.classList.add('hidden');
    els.usersSection.classList.add('hidden');

    if (tabName === 'catalogo' || tabName === 'carta') {
      els.menuSection.classList.remove('hidden');
      if (tabName === 'carta') {
        els.menuHeading.textContent = 'Carta de comidas';
        els.menuSubheading.textContent =
          'Platos agrupados por categoría con disponibilidad y agregado directo.';
        els.prodKind.value = 'comida';
      } else {
        els.menuHeading.textContent = 'Catálogo · Bebidas y tragos';
        els.menuSubheading.textContent =
          'Ordenamiento automático y armado rápido de pedidos.';
        els.prodKind.value = 'bebida';
      }
      renderCatalog();
    } else if (tabName === 'pedidos') {
      els.ordersSection.classList.remove('hidden');
      loadOrders();
    } else if (tabName === 'usuarios' && state.currentUser && state.currentUser.role === 'dueño') {
      els.usersSection.classList.remove('hidden');
      loadUsers();
    }
  }

  async function loadProducts() {
    try {
      const data = await apiRequest(`/api/products?sort=${encodeURIComponent(state.sort)}`);
      state.products = data.products || [];
      renderCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showGlobalToast(err.message, 'error');
    }
  }

  async function loadOrders() {
    try {
      const data = await apiRequest('/api/orders');
      state.orders = data.orders || [];
      renderOrders();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showGlobalToast(err.message, 'error');
    }
  }

  async function loadUsers() {
    if (!state.currentUser || state.currentUser.role !== 'dueño') return;

    try {
      const data = await apiRequest('/api/users');
      state.users = data.users || [];
      renderUsers();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showAlert(els.userFormFeedback, err.message, 'error');
    }
  }

  async function toggleProductAvailability(product, nextAvailable, button) {
    button.disabled = true;
    try {
      const data = await apiRequest(`/api/products/${product.id}/availability`, {
        method: 'PATCH',
        body: { available: nextAvailable }
      });

      const updated = data.product;
      state.products = state.products.map((item) => (item.id === updated.id ? updated : item));

      // Si dejó de estar disponible, actualizamos su referencia en el carrito
      state.cart = state.cart.map((entry) =>
        entry.product.id === updated.id ? { ...entry, product: updated } : entry
      );

      renderCatalog();
      renderCart();
      showGlobalToast(
        `"${updated.name}" ahora figura ${updated.available ? 'disponible' : 'no disponible'}.`,
        'success'
      );
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showGlobalToast(err.message, 'error');
      button.disabled = false;
    }
  }

  async function toggleUserStatus(user, nextActive, button) {
    button.disabled = true;
    showAlert(els.userFormFeedback, '', 'success');

    try {
      const data = await apiRequest(`/api/users/${user.id}/status`, {
        method: 'PATCH',
        body: { active: nextActive }
      });

      const updated = data.user;
      state.users = state.users.map((item) => (item.id === updated.id ? updated : item));
      renderUsers();
      showAlert(
        els.userFormFeedback,
        `Usuario @${updated.username} ${updated.active ? 'habilitado' : 'deshabilitado'}.`,
        'success'
      );
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showAlert(els.userFormFeedback, err.message, 'error');
      button.disabled = false;
    }
  }

  async function enterDashboard(user) {
    state.currentUser = user;
    const isOwner = user.role === 'dueño';

    els.currentUserName.textContent = user.full_name;
    els.currentUserRole.className = `badge ${isOwner ? 'badge-owner' : 'badge-waiter'}`;
    els.currentUserRole.textContent = isOwner ? 'Dueño' : 'Mozo';

    els.navTabUsers.classList.toggle('hidden', !isOwner);
    els.toggleNewProductBtn.classList.toggle('hidden', !isOwner);
    els.newProductForm.classList.add('hidden');

    showView('dashboard');
    renderCart();
    switchTab('catalogo');

    const tasks = [loadProducts(), loadOrders()];
    if (isOwner) {
      tasks.push(loadUsers());
    }
    await Promise.all(tasks);
  }

  // Eventos de login / logout
  els.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(els.loginError, '', 'error');

    const username = els.loginUsername.value.trim();
    const pin = els.loginPin.value.trim();

    if (!username || !pin) {
      showAlert(els.loginError, 'Completá usuario y PIN.', 'error');
      return;
    }

    els.loginSubmit.disabled = true;
    els.loginSubmit.textContent = 'Verificando...';

    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { username, pin }
      });
      els.loginForm.reset();
      await enterDashboard(data.user);
    } catch (err) {
      showAlert(els.loginError, err.message, 'error');
    } finally {
      els.loginSubmit.disabled = false;
      els.loginSubmit.textContent = 'Ingresar al sistema';
    }
  });

  els.logoutBtn.addEventListener('click', async () => {
    els.logoutBtn.disabled = true;
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Limpieza local aunque falle la red
    } finally {
      els.logoutBtn.disabled = false;
      state.currentUser = null;
      state.products = [];
      state.cart = [];
      state.orders = [];
      state.users = [];
      setCartDrawerOpen(false);
      showAlert(els.loginError, '', 'error');
      showView('login');
      els.loginUsername.focus();
    }
  });

  // Navegación principal
  for (const tabBtn of els.navTabs) {
    tabBtn.addEventListener('click', () => {
      switchTab(tabBtn.dataset.tab);
    });
  }

  // Buscador y ordenamiento automático (RF-01 / RF-02)
  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    els.clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
    renderCatalog();
  });

  els.clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    els.searchInput.value = '';
    els.clearSearchBtn.classList.add('hidden');
    renderCatalog();
    els.searchInput.focus();
  });

  for (const sortBtn of els.sortButtons) {
    sortBtn.addEventListener('click', () => {
      state.sort = sortBtn.dataset.sort;
      for (const btn of els.sortButtons) {
        btn.classList.toggle('is-active', btn.dataset.sort === state.sort);
      }
      renderCatalog();
    });
  }

  // Alta de producto (dueño) con ubicación automática según orden activo
  els.toggleNewProductBtn.addEventListener('click', () => {
    showAlert(els.newProductFeedback, '', 'success');
    els.newProductForm.classList.toggle('hidden');
    if (!els.newProductForm.classList.contains('hidden')) {
      els.prodKind.value = state.activeTab === 'carta' ? 'comida' : 'bebida';
      els.prodName.focus();
    }
  });

  els.cancelNewProductBtn.addEventListener('click', () => {
    els.newProductForm.classList.add('hidden');
    showAlert(els.newProductFeedback, '', 'success');
  });

  els.newProductForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(els.newProductFeedback, '', 'success');

    const payload = {
      name: els.prodName.value.trim(),
      kind: els.prodKind.value,
      category: els.prodCategory.value.trim(),
      price: Number(els.prodPrice.value),
      description: els.prodDescription.value.trim(),
      available: els.prodAvailable.checked
    };

    try {
      const data = await apiRequest('/api/products', {
        method: 'POST',
        body: payload
      });

      const created = data.product;
      state.products.push(created);
      els.newProductForm.reset();
      els.prodAvailable.checked = true;
      els.newProductForm.classList.add('hidden');

      const targetTab = created.kind === 'comida' ? 'carta' : 'catalogo';
      switchTab(targetTab);
      showGlobalToast(`Producto "${created.name}" agregado y ordenado automáticamente.`, 'success');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showAlert(els.newProductFeedback, err.message, 'error');
    }
  });

  // Carrito móvil y escritorio (RF-03)
  els.openCartBtn.addEventListener('click', () => setCartDrawerOpen(true));
  els.closeCartBtn.addEventListener('click', () => setCartDrawerOpen(false));
  els.cartBackdrop.addEventListener('click', () => setCartDrawerOpen(false));

  for (const tableBtn of els.quickTableButtons) {
    tableBtn.addEventListener('click', () => {
      els.orderTableInput.value = tableBtn.dataset.table;
      for (const btn of els.quickTableButtons) {
        btn.classList.toggle('is-selected', btn === tableBtn);
      }
      showAlert(els.cartFeedback, '', 'error');
    });
  }

  els.orderTableInput.addEventListener('input', () => {
    const val = els.orderTableInput.value.trim();
    for (const btn of els.quickTableButtons) {
      btn.classList.toggle('is-selected', btn.dataset.table === val);
    }
  });

  els.clearCartBtn.addEventListener('click', () => {
    state.cart = [];
    showAlert(els.cartFeedback, '', 'error');
    renderCart();
    renderCatalog();
  });

  els.confirmOrderBtn.addEventListener('click', async () => {
    showAlert(els.cartFeedback, '', 'error');

    if (state.cart.length === 0) {
      showAlert(els.cartFeedback, 'Agregá al menos un producto antes de confirmar.', 'error');
      return;
    }

    const tableRef = els.orderTableInput.value.trim();
    if (tableRef.length < 2) {
      showAlert(els.cartFeedback, 'Indicá la mesa o referencia rápida (ej. Mesa 2 o Barra).', 'error');
      els.orderTableInput.focus();
      return;
    }

    const payload = {
      table_ref: tableRef,
      notes: els.orderNotesInput.value.trim(),
      items: state.cart.map((entry) => ({
        product_id: entry.product.id,
        quantity: entry.quantity
      }))
    };

    els.confirmOrderBtn.disabled = true;
    els.confirmOrderBtn.textContent = 'Guardando...';

    try {
      const data = await apiRequest('/api/orders', {
        method: 'POST',
        body: payload
      });

      const saved = data.order;
      state.cart = [];
      els.orderTableInput.value = '';
      els.orderNotesInput.value = '';
      for (const btn of els.quickTableButtons) {
        btn.classList.remove('is-selected');
      }

      if (saved) {
        state.orders = [saved, ...state.orders];
        renderOrders();
      } else {
        await loadOrders();
      }

      renderCart();
      renderCatalog();
      setCartDrawerOpen(false);
      showGlobalToast(
        `Pedido #${saved.id} confirmado (${saved.table_ref}) · Total ${formatPrice(saved.total_amount)}.`,
        'success'
      );
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showAlert(els.cartFeedback, err.message, 'error');
    } finally {
      els.confirmOrderBtn.textContent = 'Confirmar pedido';
      els.confirmOrderBtn.disabled = state.cart.length === 0;
    }
  });

  els.refreshOrdersBtn.addEventListener('click', async () => {
    els.refreshOrdersBtn.disabled = true;
    await loadOrders();
    els.refreshOrdersBtn.disabled = false;
  });

  // Creación de usuarios (Bloque 1, rol dueño)
  els.createUserForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(els.userFormFeedback, '', 'success');

    const payload = {
      full_name: els.newUserFullname.value.trim(),
      username: els.newUserUsername.value.trim().toLowerCase(),
      pin: els.newUserPin.value.trim(),
      role: els.newUserRole.value
    };

    try {
      const data = await apiRequest('/api/users', {
        method: 'POST',
        body: payload
      });
      els.createUserForm.reset();
      els.newUserRole.value = 'mozo';
      state.users = [...state.users, data.user];
      renderUsers();
      showAlert(
        els.userFormFeedback,
        `Usuario @${data.user.username} (${data.user.role}) creado correctamente.`,
        'success'
      );
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleSessionExpired(err.message);
        return;
      }
      showAlert(els.userFormFeedback, err.message, 'error');
    }
  });

  async function bootstrap() {
    showView('loading');
    try {
      const data = await apiRequest('/api/auth/me');
      await enterDashboard(data.user);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        showAlert(els.loginError, '', 'error');
      } else {
        showAlert(els.loginError, err.message, 'error');
      }
      showView('login');
    }
  }

  bootstrap();
})();
