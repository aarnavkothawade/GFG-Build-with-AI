// API_BASE_URL is injected at runtime via /config.js (see Dockerfile & nginx.conf).
// Falls back to localhost for local development.
const API_BASE_URL = (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL)
    ? window.APP_CONFIG.API_BASE_URL
    : 'http://localhost:8000';
let cart = JSON.parse(localStorage.getItem('Collections_cart')) || [];

// Wait for DOM
document.addEventListener('DOMContentLoaded', () => {
    initScrollHeader();
    initIntersectionObserver();
    initCart();
    initChatUI();
    
    // Page specific initializers
    if (document.getElementById('product-grid')) {
        fetchProducts();
    }
    
    if (document.getElementById('contact-form')) {
        initContactForm();
    }
    
    if (document.getElementById('checkout-form')) {
        initCheckout();
    }
});

// --- UI Enhancements ---

function initScrollHeader() {
    const header = document.querySelector('header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

function initIntersectionObserver() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.fade-in').forEach(el => {
        observer.observe(el);
    });
}

// --- Cart Logic ---

function initCart() {
    updateCartCount();
    renderCartDrawer();

    const cartIcon = document.querySelector('.cart-icon');
    const cartDrawer = document.getElementById('cart-drawer');
    const closeCart = document.getElementById('close-cart');

    if(cartIcon) {
        cartIcon.addEventListener('click', () => {
            cartDrawer.classList.add('open');
        });
    }

    if(closeCart) {
        closeCart.addEventListener('click', () => {
            cartDrawer.classList.remove('open');
        });
    }
}

function addToCart(product) {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    saveCart();
    updateCartCount();
    renderCartDrawer();
    document.getElementById('cart-drawer').classList.add('open');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    renderCartDrawer();
    if(document.getElementById('checkout-items')) {
        renderCheckout();
    }
}

function saveCart() {
    localStorage.setItem('Collections_cart', JSON.stringify(cart));
}

function updateCartCount() {
    const countEl = document.querySelector('.cart-count');
    if (countEl) {
        const total = cart.reduce((sum, item) => sum + item.quantity, 0);
        countEl.textContent = total;
        countEl.style.display = total > 0 ? 'flex' : 'none';
    }
}

function renderCartDrawer() {
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartTotalEl = document.getElementById('cart-total-amount');
    
    if (!cartItemsContainer || !cartTotalEl) return;

    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p>Your curated selection is empty.</p>';
    } else {
        cart.forEach(item => {
            total += item.price * item.quantity;
            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <img src="${item.image_url}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${item.name}</h4>
                    <p class="cart-item-price">$${item.price.toFixed(2)} (x${item.quantity})</p>
                    <span class="cart-item-remove" onclick="removeFromCart(${item.id})">Remove</span>
                </div>
            `;
            cartItemsContainer.appendChild(itemEl);
        });
    }

    cartTotalEl.textContent = `$${total.toFixed(2)}`;
}

// --- API Calls ---

async function fetchProducts() {
    const grid = document.getElementById('product-grid');
    try {
        const response = await fetch(`${API_BASE_URL}/products`);
        const products = await response.json();
        
        grid.innerHTML = '';
        products.forEach((product, index) => {
            const delay = index * 0.2;
            const card = document.createElement('div');
            card.className = 'product-card fade-in';
            card.style.transitionDelay = `${delay}s`;
            
            const saleBadge = product.original_price ? `<div class="sale-badge">Sale</div>` : '';
            const priceHtml = product.original_price 
                ? `<span class="original-price">$${product.original_price.toFixed(2)}</span>$${product.price.toFixed(2)}`
                : `$${product.price.toFixed(2)}`;

            card.innerHTML = `
                ${saleBadge}
                <div class="product-image-wrapper">
                    <img src="${product.image_url}" alt="${product.name}">
                </div>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-price">${priceHtml}</p>
                <button class="btn-primary" onclick='addToCart(${JSON.stringify(product)})'>Add to Cart</button>
            `;
            grid.appendChild(card);
            
            // Observe the newly added card
            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if(entry.isIntersecting) {
                        entry.target.classList.add('visible');
                    }
                });
            }, { threshold: 0.1 });
            observer.observe(card);
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        grid.innerHTML = '<p>Currently updating our collection. Please return shortly.</p>';
    }
}

// --- Chat UI ---

function initChatUI() {
    const fab = document.getElementById('chat-fab');
    const chatWindow = document.getElementById('chat-window');
    const closeChat = document.getElementById('close-chat');
    const sendBtn = document.getElementById('send-chat');
    const chatInput = document.getElementById('chat-input');

    if (!fab || !chatWindow) return;

    fab.addEventListener('click', () => {
        chatWindow.classList.add('open');
        chatInput.focus();
    });

    closeChat.addEventListener('click', () => {
        chatWindow.classList.remove('open');
    });

    const sendMessage = async () => {
        const msg = chatInput.value.trim();
        if (!msg) return;

        appendMessage('user', msg);
        chatInput.value = '';

        try {
            const response = await fetch(`${API_BASE_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: msg })
            });
            const data = await response.json();
            setTimeout(() => {
                appendMessage('bot', data.reply);
            }, 600); // Slight delay for realism
        } catch (error) {
            console.error('Chat error:', error);
            appendMessage('bot', 'Pardon the interruption, our concierge service is currently unavailable.');
        }
    };

    sendBtn.addEventListener('click', sendMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
}

function appendMessage(sender, text) {
    const messagesContainer = document.getElementById('chat-messages');
    const msgEl = document.createElement('div');
    msgEl.className = `message ${sender}`;
    msgEl.textContent = text;
    messagesContainer.appendChild(msgEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// --- Contact Form ---

function initContactForm() {
    const form = document.getElementById('contact-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        const originalText = btn.textContent;
        btn.textContent = 'Sending...';
        btn.disabled = true;

        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            inquiry: document.getElementById('inquiry').value
        };

        try {
            const response = await fetch(`${API_BASE_URL}/contact-submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await response.json();
            
            form.innerHTML = `<div class="fade-in visible" style="text-align:center; padding: 3rem 0;">
                <h3>Message Received</h3>
                <p style="margin-top:1rem; color: var(--color-gray);">${data.message}</p>
            </div>`;
        } catch (error) {
            console.error(error);
            btn.textContent = 'Error. Try Again';
            btn.disabled = false;
        }
    });
}

// --- Checkout Logic ---

function initCheckout() {
    renderCheckout();

    const form = document.getElementById('checkout-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (cart.length === 0) {
            alert('Your cart is empty.');
            return;
        }

        const btn = form.querySelector('button');
        btn.textContent = 'Processing...';
        btn.disabled = true;

        const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const payload = {
            cart: cart.map(item => ({ product_id: item.id, quantity: item.quantity })),
            total_amount: totalAmount,
            customer_name: document.getElementById('checkout-name').value,
            customer_email: document.getElementById('checkout-email').value
        };

        try {
            const response = await fetch(`${API_BASE_URL}/process-payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            
            if (response.ok) {
                cart = [];
                saveCart();
                updateCartCount();
                document.querySelector('.checkout-container').innerHTML = `
                    <div class="fade-in visible" style="text-align:center; padding: 5rem 0;">
                        <h2 class="display-title" style="font-size:2.5rem;">${data.message}</h2>
                        <p style="margin-top:1rem; color: var(--color-gray); margin-bottom: 2rem;">Your luxury items are being prepared for dispatch.</p>
                        <a href="index.html" class="btn-primary">Return to Store</a>
                    </div>
                `;
            } else {
                throw new Error(data.detail || 'Payment failed');
            }
        } catch (error) {
            console.error(error);
            alert('Payment processing error.');
            btn.textContent = 'Complete Purchase';
            btn.disabled = false;
        }
    });
}

function renderCheckout() {
    const checkoutItems = document.getElementById('checkout-items');
    const checkoutTotal = document.getElementById('checkout-total');
    if (!checkoutItems || !checkoutTotal) return;

    checkoutItems.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        checkoutItems.innerHTML = '<p>No items to checkout.</p>';
    } else {
        cart.forEach(item => {
            total += item.price * item.quantity;
            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <img src="${item.image_url}" alt="${item.name}" style="width:60px; height:60px;">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${item.name}</h4>
                    <p class="cart-item-price">$${item.price.toFixed(2)} x ${item.quantity}</p>
                </div>
            `;
            checkoutItems.appendChild(itemEl);
        });
    }

    checkoutTotal.textContent = `Total: $${total.toFixed(2)}`;
}
