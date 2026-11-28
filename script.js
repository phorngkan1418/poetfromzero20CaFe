'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Mobile navigation
  const menuToggle = $('.mobile-menu-toggle');
  const navigation = $('#primary-navigation');

  const closeMobileMenu = () => {
    if (!menuToggle || !navigation) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation menu');
    navigation.classList.remove('is-open');
  };

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation menu' : 'Close navigation menu');
    navigation?.classList.toggle('is-open', !isOpen);
  });

  $$('#primary-navigation a').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  // Searchable, filterable menu
  const menuSearch = $('#menu-search');
  const filterButtons = $$('.filter-button');
  const menuGroups = $$('.menu-group');
  const menuEmpty = $('#menu-empty');
  let activeCategory = 'all';

  const applyMenuFilters = () => {
    const query = (menuSearch?.value || '').trim().toLocaleLowerCase();
    let visibleCount = 0;

    menuGroups.forEach((group) => {
      let groupVisibleCount = 0;
      $$('.menu-row', group).forEach((row) => {
        const categoryMatches = activeCategory === 'all' || row.dataset.category === activeCategory;
        const searchText = `${row.dataset.search || ''} ${row.textContent || ''}`.toLocaleLowerCase();
        const searchMatches = !query || searchText.includes(query);
        const visible = categoryMatches && searchMatches;
        row.hidden = !visible;
        if (visible) {
          groupVisibleCount += 1;
          visibleCount += 1;
        }
      });
      group.hidden = groupVisibleCount === 0;
    });

    if (menuEmpty) menuEmpty.hidden = visibleCount !== 0;
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.filter || 'all';
      filterButtons.forEach((filter) => {
        const isActive = filter === button;
        filter.classList.toggle('is-active', isActive);
        filter.setAttribute('aria-pressed', String(isActive));
      });
      applyMenuFilters();
    });
  });
  menuSearch?.addEventListener('input', applyMenuFilters);

  // Basket state and rendering
  const cart = new Map();
  const cartDrawer = $('#cart-drawer');
  const cartBackdrop = $('#drawer-backdrop');
  const cartItems = $('#cart-items');
  const cartEmpty = $('#cart-empty');
  const cartFooter = $('#cart-footer');
  const cartSubtotal = $('#cart-subtotal');
  const cartTotal = $('#cart-total');
  const cartCount = $('.cart-count');
  const orderSuccess = $('#order-success');
  const confirmOrderButton = $('#confirm-order');
  const toast = $('#toast');
  let lastFocusedElement = null;
  let toastTimer = null;

  const money = (value) => `$${value.toFixed(2)}`;
  const cartQuantity = () => Array.from(cart.values()).reduce((sum, item) => sum + item.quantity, 0);
  const cartTotalValue = () => Array.from(cart.values()).reduce((sum, item) => sum + item.price * item.quantity, 0);

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2300);
  };

  const resetOrderConfirmation = () => {
    if (orderSuccess) orderSuccess.hidden = true;
    if (confirmOrderButton) {
      confirmOrderButton.disabled = false;
      confirmOrderButton.innerHTML = 'Confirm order <span aria-hidden="true">→</span>';
    }
  };

  const makeCartItem = (name, item) => {
    const article = document.createElement('article');
    article.className = 'cart-item';

    const details = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = name;
    const price = document.createElement('p');
    price.className = 'cart-item-price';
    price.textContent = `${money(item.price)} each`;
    details.append(heading, price);

    const controls = document.createElement('div');
    controls.className = 'cart-item-controls';

    const minus = document.createElement('button');
    minus.className = 'quantity-button';
    minus.type = 'button';
    minus.dataset.cartAction = 'decrease';
    minus.dataset.item = name;
    minus.setAttribute('aria-label', `Decrease quantity of ${name}`);
    minus.textContent = '−';

    const quantity = document.createElement('span');
    quantity.className = 'quantity-value';
    quantity.textContent = String(item.quantity);
    quantity.setAttribute('aria-label', 'Quantity');

    const plus = document.createElement('button');
    plus.className = 'quantity-button';
    plus.type = 'button';
    plus.dataset.cartAction = 'increase';
    plus.dataset.item = name;
    plus.setAttribute('aria-label', `Increase quantity of ${name}`);
    plus.textContent = '+';

    const remove = document.createElement('button');
    remove.className = 'remove-item';
    remove.type = 'button';
    remove.dataset.cartAction = 'remove';
    remove.dataset.item = name;
    remove.textContent = 'Remove';

    controls.append(minus, quantity, plus, remove);
    details.append(controls);

    const lineTotal = document.createElement('strong');
    lineTotal.className = 'cart-item-total';
    lineTotal.textContent = money(item.price * item.quantity);
    article.append(details, lineTotal);
    return article;
  };

  const renderCart = () => {
    const quantity = cartQuantity();
    const total = cartTotalValue();
    if (cartCount) {
      cartCount.textContent = String(quantity);
      cartCount.setAttribute('aria-label', `${quantity} ${quantity === 1 ? 'item' : 'items'} in basket`);
    }
    if (cartEmpty) cartEmpty.hidden = quantity > 0;
    if (cartFooter) cartFooter.hidden = quantity === 0;
    if (cartItems) {
      cartItems.replaceChildren();
      cart.forEach((item, name) => cartItems.append(makeCartItem(name, item)));
    }
    if (cartSubtotal) cartSubtotal.textContent = money(total);
    if (cartTotal) cartTotal.textContent = money(total);
  };

  const addToCart = (name, price) => {
    if (!name || !Number.isFinite(price) || price <= 0) return;
    const existing = cart.get(name);
    if (existing) existing.quantity += 1;
    else cart.set(name, { price, quantity: 1 });
    resetOrderConfirmation();
    renderCart();
    showToast(`${name} added to your basket`);
  };

  const openCart = () => {
    if (!cartDrawer || !cartBackdrop) return;
    lastFocusedElement = document.activeElement;
    cartBackdrop.hidden = false;
    requestAnimationFrame(() => cartBackdrop.classList.add('is-visible'));
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartDrawer.inert = false;
    document.body.classList.add('drawer-open');
    closeMobileMenu();
    window.setTimeout(() => $('[data-close-cart]', cartDrawer)?.focus(), 40);
  };

  const closeCart = () => {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartDrawer.inert = true;
    cartBackdrop.classList.remove('is-visible');
    document.body.classList.remove('drawer-open');
    window.setTimeout(() => { cartBackdrop.hidden = true; }, 300);
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
  };

  $$('[data-open-cart]').forEach((button) => button.addEventListener('click', openCart));
  $$('[data-close-cart]').forEach((button) => button.addEventListener('click', closeCart));
  cartBackdrop?.addEventListener('click', closeCart);
  $$('[data-continue-shopping]').forEach((button) => button.addEventListener('click', () => {
    closeCart();
    $('#menu')?.scrollIntoView({ behavior: 'smooth' });
  }));

  document.addEventListener('click', (event) => {
    const addButton = event.target.closest('[data-add-item]');
    if (addButton) {
      const name = addButton.dataset.addItem;
      const price = Number(addButton.dataset.price);
      addToCart(name, price);
      return;
    }

    const cartAction = event.target.closest('[data-cart-action]');
    if (!cartAction) return;
    const name = cartAction.dataset.item;
    const item = cart.get(name);
    if (!item) return;

    switch (cartAction.dataset.cartAction) {
      case 'increase':
        item.quantity += 1;
        break;
      case 'decrease':
        item.quantity -= 1;
        if (item.quantity <= 0) cart.delete(name);
        break;
      case 'remove':
        cart.delete(name);
        break;
      default:
        return;
    }
    resetOrderConfirmation();
    renderCart();
  });

  confirmOrderButton?.addEventListener('click', () => {
    if (cart.size === 0) return;
    if (orderSuccess) orderSuccess.hidden = false;
    confirmOrderButton.disabled = true;
    confirmOrderButton.textContent = 'Demo order received';
  });

  // Keyboard handling for the drawer
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (cartDrawer?.classList.contains('is-open')) closeCart();
      closeMobileMenu();
    }

    if (event.key === 'Tab' && cartDrawer?.classList.contains('is-open')) {
      const focusable = $$('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])', cartDrawer)
        .filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Reservation request validation (front-end demo only)
  const reservationForm = $('#reservation-form');
  const reservationError = $('#reservation-error');
  const reservationSuccess = $('#reservation-success');
  const dateInput = $('#reservation-date');

  const localDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  if (dateInput) dateInput.min = localDateString(new Date());

  const clearReservationErrors = () => {
    if (reservationError) {
      reservationError.hidden = true;
      reservationError.textContent = '';
    }
    $$('input, select, textarea', reservationForm).forEach((field) => field.classList.remove('field-invalid'));
  };

  reservationForm?.addEventListener('input', clearReservationErrors);
  reservationForm?.addEventListener('change', clearReservationErrors);

  reservationForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    clearReservationErrors();
    if (reservationSuccess) reservationSuccess.hidden = true;

    const name = $('#guest-name')?.value.trim() || '';
    const contact = $('#guest-contact')?.value.trim() || '';
    const date = dateInput?.value || '';
    const time = $('#reservation-time')?.value || '';
    const guests = $('#guest-count')?.value || '';
    const requiredFields = [$('#guest-name'), $('#guest-contact'), dateInput, $('#reservation-time'), $('#guest-count')];
    const missing = requiredFields.find((field) => !field?.value.trim());

    if (missing) {
      missing.classList.add('field-invalid');
      if (reservationError) {
        reservationError.textContent = 'Please complete all required fields before sending your request.';
        reservationError.hidden = false;
      }
      missing.focus();
      return;
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const phoneDigits = contact.replace(/\D/g, '');
    const phoneValid = phoneDigits.length >= 7;
    if (!emailValid && !phoneValid) {
      $('#guest-contact')?.classList.add('field-invalid');
      if (reservationError) {
        reservationError.textContent = 'Enter a valid email address or a phone number with at least 7 digits.';
        reservationError.hidden = false;
      }
      $('#guest-contact')?.focus();
      return;
    }

    if (date < localDateString(new Date())) {
      dateInput?.classList.add('field-invalid');
      if (reservationError) {
        reservationError.textContent = 'Please choose today or a future date.';
        reservationError.hidden = false;
      }
      dateInput?.focus();
      return;
    }

    const firstName = name.split(/\s+/)[0];
    if (reservationSuccess) {
      reservationSuccess.textContent = `Thank you, ${firstName}. Your table request for ${guests} ${guests === '1' ? 'guest' : 'guests'} on ${date} at ${time} has been recorded in this demo. Please contact the café directly to confirm your reservation.`;
      reservationSuccess.hidden = false;
    }
    reservationForm.reset();
    if (dateInput) dateInput.min = localDateString(new Date());
  });

  // Footer year and initial basket state
  const year = $('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());
  renderCart();
})();
