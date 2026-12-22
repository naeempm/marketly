// Marketly Interactive Storefront Logic
(() => {
  'use strict';

  // Product catalog (matches reference image items & pricing)
  const CATALOG = {
    smartwatch: {
      id: 'smartwatch',
      title: 'Marketly Smart Watch Pro',
      price: 149.99,
      oldPrice: 249.99,
      image: 'assets/flash-smartwatch.jpg',
      category: 'electronics',
    },
    sneakers: {
      id: 'sneakers',
      title: "Men's Air Sneakers Running Shoes",
      price: 59.99,
      oldPrice: 79.99,
      image: 'assets/prod-sneakers.webp',
      category: 'fashion',
    },
    earbuds: {
      id: 'earbuds',
      title: 'Premium Wireless Earbuds Pro',
      price: 69.99,
      oldPrice: 99.99,
      image: 'assets/prod-earbuds.jpg',
      category: 'electronics',
    },
    iphone: {
      id: 'iphone',
      title: 'iPhone 15 Pro Max 256GB',
      price: 999.99,
      oldPrice: 1299.99,
      image: 'assets/prod-iphone.webp',
      category: 'electronics',
    },
    macbook: {
      id: 'macbook',
      title: 'MacBook Air M2 13-inch',
      price: 1099.99,
      oldPrice: 1349.99,
      image: 'assets/prod-macbook.webp',
      category: 'electronics',
    },
    airfryer: {
      id: 'airfryer',
      title: 'Air Fryer 4.5L Digital Display',
      price: 75.99,
      oldPrice: 99.99,
      image: 'assets/prod-airfryer.jpg',
      category: 'home',
    },
    sofa: {
      id: 'sofa',
      title: 'Modern 3-Seater Fabric Sofa',
      price: 299.99,
      oldPrice: 379.99,
      image: 'assets/prod-sofa.webp',
      category: 'home',
    },
  };

  // Testimonials for carousel
  const TESTIMONIALS = [
    {
      name: 'Emily Johnson',
      role: 'Verified Buyer',
      quote:
        '"Great products, fast delivery, and excellent customer service. Marketly is my go-to shopping destination!"',
      avatar: 'assets/avatar-emily.jpg',
      initials: 'EJ',
    },
    {
      name: 'David Chen',
      role: 'Verified Buyer',
      quote:
        '"Ordered the Wireless Earbuds Pro during the flash sale—arrived in two days with great packaging and sound quality."',
      avatar: null,
      initials: 'DC',
    },
    {
      name: 'Sophia Martinez',
      role: 'Verified Buyer',
      quote:
        '"The checkout experience is super clean and returns are completely hassle-free. Highly recommend shopping here!"',
      avatar: null,
      initials: 'SM',
    },
  ];

  // State initialized to match exact header/bottom badges in the reference (2 wishlist, 3 cart)
  const state = {
    cart: [
      { id: 'sneakers', qty: 1 },
      { id: 'earbuds', qty: 1 },
      { id: 'airfryer', qty: 1 },
    ],
    wishlist: new Set(['sneakers', 'earbuds']),
    activeCategory: 'all',
    searchQuery: '',
    testimonialIndex: 0,
  };

  // DOM helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const toastEl = $('#toast');
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  function formatMoney(num) {
    return `$${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  // GSAP availability & plugin registration
  const hasGsap = typeof window.gsap !== 'undefined';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (hasGsap && window.ScrollTrigger && window.Flip && window.ScrollToPlugin) {
    gsap.registerPlugin(ScrollTrigger, Flip, ScrollToPlugin);
  }

  // Flash Deal Countdown (starts at 02d 12h 45m 30s to match reference)
  let remainingSeconds = 2 * 86400 + 12 * 3600 + 45 * 60 + 30;
  const daysEl = $('#timerDays');
  const hoursEl = $('#timerHours');
  const minsEl = $('#timerMins');
  const secsEl = $('#timerSecs');

  function updateCountdown(animateTick = false) {
    if (remainingSeconds < 0) remainingSeconds = 0;
    const d = Math.floor(remainingSeconds / 86400);
    const h = Math.floor((remainingSeconds % 86400) / 3600);
    const m = Math.floor((remainingSeconds % 3600) / 60);
    const s = remainingSeconds % 60;

    daysEl.textContent = String(d).padStart(2, '0');
    hoursEl.textContent = String(h).padStart(2, '0');
    minsEl.textContent = String(m).padStart(2, '0');
    secsEl.textContent = String(s).padStart(2, '0');
    if (animateTick && hasGsap && !prefersReduced) {
      gsap.fromTo(
        secsEl,
        { scale: 1.12 },
        { scale: 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' }
      );
    }
    remainingSeconds -= 1;
  }

  updateCountdown(false);
  setInterval(() => updateCountdown(true), 1000);

  // Badges & Drawers Sync
  function syncCountsAndUI() {
    const totalCartQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const wishCount = state.wishlist.size;

    $('#headerCartCount').textContent = String(totalCartQty);
    $('#drawerCartTotalQty').textContent = String(totalCartQty);
    $('#headerWishlistCount').textContent = String(wishCount);
    $('#bottomWishlistCount').textContent = String(wishCount);
    $('#drawerWishlistQty').textContent = String(wishCount);

    $$('.card-wish-btn').forEach((btn) => {
      const id = btn.dataset.wishId;
      btn.classList.toggle('active', state.wishlist.has(id));
    });

    renderCartDrawer();
    renderWishlistDrawer();
  }

  function renderCartDrawer() {
    const container = $('#cartItemsList');
    if (state.cart.length === 0) {
      container.innerHTML =
        '<p class="empty-drawer-state">Your cart is empty. Start adding great deals!</p>';
      $('#cartSubtotal').textContent = '$0.00';
      return;
    }

    let subtotal = 0;
    container.innerHTML = state.cart
      .map((entry) => {
        const p = CATALOG[entry.id];
        if (!p) return '';
        subtotal += p.price * entry.qty;
        return `
          <div class="drawer-item">
            <img src="${p.image}" alt="${p.title}" />
            <div>
              <p class="drawer-item-title">${p.title}</p>
              <p class="drawer-item-price">${formatMoney(p.price)}</p>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-qty-id="${p.id}" data-qty-delta="-1" aria-label="Decrease quantity">-</button>
                <span>${entry.qty}</span>
                <button type="button" class="qty-btn" data-qty-id="${p.id}" data-qty-delta="1" aria-label="Increase quantity">+</button>
              </div>
            </div>
            <button type="button" class="remove-btn" data-remove-cart="${p.id}" aria-label="Remove item">&times;</button>
          </div>
        `;
      })
      .join('');

    $('#cartSubtotal').textContent = formatMoney(subtotal);
  }

  function renderWishlistDrawer() {
    const container = $('#wishlistItemsList');
    if (state.wishlist.size === 0) {
      container.innerHTML =
        '<p class="empty-drawer-state">No saved items yet. Tap the heart icon on any product!</p>';
      return;
    }

    container.innerHTML = Array.from(state.wishlist)
      .map((id) => {
        const p = CATALOG[id];
        if (!p) return '';
        return `
          <div class="drawer-item">
            <img src="${p.image}" alt="${p.title}" />
            <div>
              <p class="drawer-item-title">${p.title}</p>
              <p class="drawer-item-price">${formatMoney(p.price)}</p>
              <button type="button" class="btn btn-primary" style="margin-top:6px;padding:5px 10px;font-size:11px;" data-move-cart="${p.id}">
                Add to Cart
              </button>
            </div>
            <button type="button" class="remove-btn" data-remove-wish="${p.id}" aria-label="Remove from wishlist">&times;</button>
          </div>
        `;
      })
      .join('');
  }

  // Cart & Wishlist mutations
  function pulseElement(el, fromScale = 1.3, ease = 'elastic.out(1, 0.5)') {
    if (!el || !hasGsap || prefersReduced) return;
    gsap.fromTo(
      el,
      { scale: fromScale },
      { scale: 1, duration: 0.42, ease, overwrite: 'auto' }
    );
  }

  function addToCart(id) {
    const product = CATALOG[id];
    if (!product) return;
    const existing = state.cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id, qty: 1 });
    }
    syncCountsAndUI();
    pulseElement($('#headerCartCount'), 1.32, 'elastic.out(1, 0.5)');
    showToast(`Added "${product.title}" to cart`);
  }

  function toggleWishlist(id) {
    const product = CATALOG[id];
    if (!product) return;
    if (state.wishlist.has(id)) {
      state.wishlist.delete(id);
      showToast('Removed from wishlist');
    } else {
      state.wishlist.add(id);
      showToast(`Saved "${product.title}" to wishlist`);
    }
    syncCountsAndUI();
    pulseElement($('#headerWishlistCount'), 1.3, 'back.out(3)');
    pulseElement($('#bottomWishlistCount'), 1.3, 'back.out(3)');
    $$(`[data-wish-id="${id}"]`).forEach((btn) => pulseElement(btn, 1.32, 'back.out(3)'));
  }

  // Drawers open / close
  const backdrop = $('#drawerBackdrop');
  const drawers = $$('.drawer');

  function openDrawer(drawerId) {
    const target = $(`#${drawerId}`);
    if (!target) return;
    drawers.forEach((d) => {
      if (d !== target) d.hidden = true;
    });
    backdrop.hidden = false;
    target.hidden = false;

    if (hasGsap && !prefersReduced) {
      const fromX = target.classList.contains('drawer-left') ? -100 : 100;
      gsap.fromTo(
        backdrop,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.24, ease: 'power2.out', overwrite: 'auto' }
      );
      gsap.fromTo(
        target,
        { xPercent: fromX },
        { xPercent: 0, duration: 0.36, ease: 'power3.out', overwrite: 'auto' }
      );
    }
  }

  function closeAllDrawers() {
    const visibleDrawers = drawers.filter((d) => !d.hidden);
    if (visibleDrawers.length === 0 && backdrop.hidden) return;

    if (hasGsap && !prefersReduced) {
      gsap.to(backdrop, {
        autoAlpha: 0,
        duration: 0.2,
        ease: 'power2.in',
        overwrite: 'auto',
        onComplete: () => {
          backdrop.hidden = true;
        },
      });
      visibleDrawers.forEach((d) => {
        const toX = d.classList.contains('drawer-left') ? -100 : 100;
        gsap.to(d, {
          xPercent: toX,
          duration: 0.26,
          ease: 'power3.in',
          overwrite: 'auto',
          onComplete: () => {
            d.hidden = true;
            gsap.set(d, { clearProps: 'xPercent,transform' });
          },
        });
      });
    } else {
      drawers.forEach((d) => {
        d.hidden = true;
      });
      backdrop.hidden = true;
    }
  }

  $('#menuToggleBtn').addEventListener('click', () => openDrawer('menuDrawer'));
  $('#cartBtn').addEventListener('click', () => openDrawer('cartDrawer'));
  $('#wishlistBtn').addEventListener('click', () => openDrawer('wishlistDrawer'));
  $('#bottomWishlistBtn').addEventListener('click', () => openDrawer('wishlistDrawer'));
  backdrop.addEventListener('click', closeAllDrawers);
  $$('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeAllDrawers));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllDrawers();
  });

  // Account & Checkout feedback
  const accountToast = () => showToast('Account dashboard coming soon — signed in as Guest');
  $('#accountBtn').addEventListener('click', accountToast);
  $('#bottomAccountBtn').addEventListener('click', accountToast);
  $('#checkoutBtn').addEventListener('click', () => {
    if (state.cart.length === 0) {
      showToast('Your cart is empty');
      return;
    }
    closeAllDrawers();
    showToast('Proceeding to secure checkout...');
  });

  // Flash deal button
  $('#flashDealBtn').addEventListener('click', () => {
    addToCart('smartwatch');
    openDrawer('cartDrawer');
  });

  // Delegated click handlers for product cards & drawers
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-id]');
    if (addBtn) {
      addToCart(addBtn.dataset.addId);
      return;
    }

    const wishBtn = e.target.closest('[data-wish-id]');
    if (wishBtn) {
      toggleWishlist(wishBtn.dataset.wishId);
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-id]');
    if (qtyBtn) {
      const id = qtyBtn.dataset.qtyId;
      const delta = Number(qtyBtn.dataset.qtyDelta);
      const item = state.cart.find((c) => c.id === id);
      if (item) {
        item.qty += delta;
        if (item.qty <= 0) {
          state.cart = state.cart.filter((c) => c.id !== id);
        }
        syncCountsAndUI();
      }
      return;
    }

    const removeCart = e.target.closest('[data-remove-cart]');
    if (removeCart) {
      state.cart = state.cart.filter((c) => c.id !== removeCart.dataset.removeCart);
      syncCountsAndUI();
      return;
    }

    const removeWish = e.target.closest('[data-remove-wish]');
    if (removeWish) {
      state.wishlist.delete(removeWish.dataset.removeWish);
      syncCountsAndUI();
      return;
    }

    const moveCart = e.target.closest('[data-move-cart]');
    if (moveCart) {
      addToCart(moveCart.dataset.moveCart);
      openDrawer('cartDrawer');
      return;
    }

    const catTrigger = e.target.closest('[data-category]');
    if (catTrigger) {
      setCategoryFilter(catTrigger.dataset.category);
      if (catTrigger.classList.contains('popular-card') || catTrigger.classList.contains('promo-btn')) {
        $('#featured').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });

  // Filtering & Search (with GSAP Flip)
  function applyFilters() {
    const query = state.searchQuery.trim().toLowerCase();
    const cat = state.activeCategory;
    const cards = $$('.product-card');
    const flipState =
      hasGsap && window.Flip && !prefersReduced ? Flip.getState(cards) : null;
    let visibleCount = 0;

    cards.forEach((card) => {
      const matchesCat = cat === 'all' || card.dataset.category === cat;
      const matchesQuery =
        !query ||
        card.dataset.title.toLowerCase().includes(query) ||
        card.dataset.category.toLowerCase().includes(query);
      const show = matchesCat && matchesQuery;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (flipState) {
      Flip.from(flipState, {
        duration: 0.42,
        ease: 'power2.inOut',
        scale: true,
        stagger: 0.03,
        clearProps: 'transform',
        onComplete: () => {
          if (window.ScrollTrigger) ScrollTrigger.refresh();
        },
      });
    } else if (hasGsap && window.ScrollTrigger) {
      ScrollTrigger.refresh();
    }

    const filterBar = $('#activeFilterBar');
    const filterText = $('#activeFilterText');
    const hasFilter = cat !== 'all' || query.length > 0;
    filterBar.hidden = !hasFilter;
    if (hasFilter) {
      const labelCat = cat === 'all' ? 'All categories' : cat.charAt(0).toUpperCase() + cat.slice(1);
      filterText.textContent = query
        ? `${visibleCount} result(s) for "${state.searchQuery.trim()}" in ${labelCat}`
        : `Showing ${visibleCount} product(s) in ${labelCat}`;
    }

    $('#emptySearchMsg').hidden = visibleCount > 0;
  }

  function setCategoryFilter(category) {
    state.activeCategory = category;
    $$('.quick-cat-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.category === category);
    });
    applyFilters();
  }

  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.searchQuery = $('#searchInput').value;
    applyFilters();
    if (state.searchQuery.trim()) {
      $('#featured').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  $('#searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    applyFilters();
  });

  $('#clearFilterBtn').addEventListener('click', () => {
    state.searchQuery = '';
    $('#searchInput').value = '';
    setCategoryFilter('all');
  });

  // Testimonial Carousel
  function setTestimonial(idx) {
    state.testimonialIndex = idx;
    const t = TESTIMONIALS[idx];
    const card = $('#testimonialCard');
    const applySlide = () => {
      const avatarEl = $('#testimonialAvatar');
      const initialsEl = $('#testimonialInitials');
      $('#testimonialName').textContent = t.name;
      $('#testimonialRole').textContent = t.role;
      $('#testimonialQuote').textContent = t.quote;
      if (t.avatar) {
        avatarEl.src = t.avatar;
        avatarEl.alt = t.name;
        avatarEl.hidden = false;
        initialsEl.hidden = true;
      } else {
        avatarEl.hidden = true;
        initialsEl.textContent = t.initials;
        initialsEl.hidden = false;
      }
    };

    if (hasGsap && !prefersReduced && card) {
      gsap.to(card, {
        autoAlpha: 0,
        y: -6,
        duration: 0.16,
        ease: 'power2.in',
        overwrite: 'auto',
        onComplete: () => {
          applySlide();
          gsap.fromTo(
            card,
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform' }
          );
        },
      });
    } else {
      applySlide();
    }

    $$('.testimonial-dots .dot').forEach((dot, i) => {
      const active = i === idx;
      dot.classList.toggle('active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  $$('.testimonial-dots .dot').forEach((dot) => {
    dot.addEventListener('click', () => setTestimonial(Number(dot.dataset.slide)));
  });

  // Newsletter form
  $('#newsletterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#newsletterEmail');
    const email = input.value.trim();
    if (!email) return;
    input.value = '';
    showToast(`Subscribed ${email} for exclusive Marketly offers!`);
  });

  // Bottom nav active state
  $$('.bottom-nav-item[href]').forEach((item) => {
    item.addEventListener('click', () => {
      $$('.bottom-nav-item').forEach((n) => n.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Initial sync
  syncCountsAndUI();

  // GSAP Scroll-Craft & Motion Choreography
  if (hasGsap && window.ScrollTrigger && window.ScrollToPlugin) {
    // Smooth anchor navigation via ScrollToPlugin
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const targetEl = href === '#top' ? document.body : document.querySelector(href);
        if (!targetEl) return;
        e.preventDefault();
        if (prefersReduced) {
          targetEl.scrollIntoView();
        } else {
          gsap.to(window, {
            duration: 0.75,
            scrollTo: { y: targetEl, offsetY: href === '#top' ? 0 : 16 },
            ease: 'power3.inOut',
          });
        }
      });
    });

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1. Scroll progress bar scrub
      const progressBar = $('#scrollProgressBar');
      if (progressBar) {
        gsap.to(progressBar, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });
      }

      // 2. Hero choreographed entrance timeline
      const heroTl = gsap.timeline({
        defaults: { duration: 0.7, ease: 'power3.out' },
      });

      heroTl
        .addLabel('intro', 0)
        .from(
          '.quick-cat-item',
          { y: 14, autoAlpha: 0, stagger: 0.04, duration: 0.45, clearProps: 'transform' },
          'intro'
        )
        .from(
          ['.hero-eyebrow', '.hero-title', '.hero-subtitle', '.hero-actions'],
          { y: 22, autoAlpha: 0, stagger: 0.07, clearProps: 'transform' },
          'intro+=0.06'
        )
        .addLabel('stage', 'intro+=0.12')
        .from(
          '.hero-image',
          { y: 26, scale: 0.96, autoAlpha: 0, duration: 0.85 },
          'stage'
        )
        .from(
          '.hero-badge',
          { scale: 0.6, rotation: -14, autoAlpha: 0, duration: 0.65, ease: 'back.out(1.7)' },
          'stage+=0.2'
        );

      // Gentle ambient float on hero badge
      gsap.to('.hero-badge', {
        y: -6,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.0,
      });

      // Hero scroll-linked depth parallax (uses yPercent so pointer quickTo x/y never collides)
      gsap.to('.hero-image', {
        yPercent: 7,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-card',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      });
      gsap.to('.hero-badge', {
        yPercent: -26,
        rotation: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-card',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      });

      // 3. Trust Strip — subtle horizontal glide
      gsap.from('.trust-item', {
        x: -16,
        autoAlpha: 0,
        stagger: 0.1,
        duration: 0.55,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.trust-strip',
          start: 'top 92%',
          once: true,
        },
      });

      // 4. Flash Deal Banner — lift + scale + smartwatch pop
      const flashTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.flash-deal',
          start: 'top 90%',
          once: true,
        },
      });
      flashTl
        .from('.flash-deal', {
          y: 28,
          scale: 0.985,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform',
        })
        .from(
          '.flash-product-box',
          {
            scale: 0.9,
            rotation: -4,
            duration: 0.5,
            ease: 'back.out(1.6)',
            clearProps: 'transform',
          },
          '<0.15'
        );

      // 5. Popular Categories — batched stagger rise
      ScrollTrigger.batch('.popular-card', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.from(batch, {
            y: 20,
            scale: 0.97,
            autoAlpha: 0,
            stagger: 0.07,
            duration: 0.55,
            ease: 'power2.out',
            clearProps: 'transform',
          }),
      });

      // 6. Featured Products — opposing horizontal split reveal
      const featuredCards = $$('.featured-card');
      if (featuredCards.length >= 2) {
        gsap.from(featuredCards[0], {
          x: -28,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: '.featured-grid', start: 'top 88%', once: true },
        });
        gsap.from(featuredCards[1], {
          x: 28,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: '.featured-grid', start: 'top 88%', once: true },
        });
      }

      // 7. Trusted by Top Brands — clip-path wipe + scrubbed bg parallax
      gsap.from('.promo-banner', {
        clipPath: 'inset(0 0 12% 0 round 12px)',
        autoAlpha: 0,
        stagger: 0.14,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'clipPath,transform',
        scrollTrigger: {
          trigger: '.promo-banners-grid',
          start: 'top 88%',
          once: true,
        },
      });
      $$('.promo-bg-img').forEach((bg) => {
        gsap.fromTo(
          bg,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: bg.closest('.promo-banner'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      });

      // 8. Best Sellers — batched wave rise
      ScrollTrigger.batch('.bestseller-card', {
        batchMax: 4,
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.from(batch, {
            y: 24,
            autoAlpha: 0,
            stagger: 0.08,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform',
          }),
      });

      // 9. Testimonial & Newsletter — smooth fade-lift
      gsap.from('.testimonial-section', {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.testimonial-section',
          start: 'top 92%',
          once: true,
        },
      });
      gsap.from('.newsletter-card', {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.newsletter-card',
          start: 'top 92%',
          once: true,
        },
      });
    });

    // Desktop-only pointer depth parallax on Hero Card (quickTo + mapRange)
    mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
      const heroCard = $('.hero-card');
      const heroImg = $('.hero-image');
      const heroBadge = $('.hero-badge');
      if (!heroCard || !heroImg || !heroBadge) return undefined;

      const imgX = gsap.quickTo(heroImg, 'x', { duration: 0.5, ease: 'power3.out' });
      const imgY = gsap.quickTo(heroImg, 'y', { duration: 0.5, ease: 'power3.out' });
      const badgeX = gsap.quickTo(heroBadge, 'x', { duration: 0.5, ease: 'power3.out' });
      const badgeY = gsap.quickTo(heroBadge, 'y', { duration: 0.5, ease: 'power3.out' });

      const mapImg = gsap.utils.mapRange(0, 1, -10, 10);
      const mapBadge = gsap.utils.mapRange(0, 1, 14, -14);

      const onMove = (e) => {
        const rect = heroCard.getBoundingClientRect();
        const nx = gsap.utils.clamp(0, 1, (e.clientX - rect.left) / rect.width);
        const ny = gsap.utils.clamp(0, 1, (e.clientY - rect.top) / rect.height);
        imgX(mapImg(nx));
        imgY(mapImg(ny));
        badgeX(mapBadge(nx));
        badgeY(mapBadge(ny));
      };
      const onLeave = () => {
        imgX(0);
        imgY(0);
        badgeX(0);
        badgeY(0);
      };

      heroCard.addEventListener('pointermove', onMove);
      heroCard.addEventListener('pointerleave', onLeave);
      return () => {
        heroCard.removeEventListener('pointermove', onMove);
        heroCard.removeEventListener('pointerleave', onLeave);
      };
    });

    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }
})();
