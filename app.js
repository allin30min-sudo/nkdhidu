// Global State
const state = {
    cart: [],
    pincode: '400001',
    searchResults: [],
    currentQuery: ''
};

// Platform Configuration
const platforms = {
    blinkit: { name: 'Blinkit', color: '#ff6b35', url: 'https://blinkit.com' },
    zepto: { name: 'Zepto', color: '#8b5cf6', url: 'https://zepto.com' },
    instamart: { name: 'Instamart', color: '#10b981', url: 'https://www.swiggy.com/instamart' },
    bigbasket: { name: 'BigBasket', color: '#3b82f6', url: 'https://www.bigbasket.com' }
};

// Mock Data Fallback
const mockProducts = [
    {
        name: 'Amul Taaza Toned Milk 1L',
        image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400',
        platforms: {
            blinkit: { price: 58, delivery: '10 min', available: true, id: '123' },
            zepto: { price: 56, delivery: '12 min', available: true, id: '456' },
            instamart: { price: 59, delivery: '15 min', available: true, id: '789' },
            bigbasket: { price: 57, delivery: '2 hrs', available: true, id: '101' }
        }
    },
    {
        name: 'Aashirvaad Atta 5kg',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
        platforms: {
            blinkit: { price: 245, delivery: '10 min', available: true, id: '124' },
            zepto: { price: 242, delivery: '12 min', available: true, id: '457' },
            instamart: { price: 248, delivery: '15 min', available: false, id: '790' },
            bigbasket: { price: 240, delivery: '2 hrs', available: true, id: '102' }
        }
    },
    {
        name: 'Britannia Good Day Cookies',
        image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400',
        platforms: {
            blinkit: { price: 45, delivery: '10 min', available: true, id: '125' },
            zepto: { price: 44, delivery: '12 min', available: true, id: '458' },
            instamart: { price: 46, delivery: '15 min', available: true, id: '791' },
            bigbasket: { price: 43, delivery: '2 hrs', available: true, id: '103' }
        }
    }
];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadPincode();
    loadCart();
    updateCartUI();
    setupEventListeners();
    registerServiceWorker();
    detectLocation(); // Auto-detect location on load
});

// Event Listeners
function setupEventListeners() {
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    document.getElementById('pincode').addEventListener('change', savePincode);
    document.getElementById('cartBtn').addEventListener('click', openCart);

    // Add location button if it exists
    const locationBtn = document.getElementById('locationBtn');
    if (locationBtn) {
        locationBtn.addEventListener('click', detectLocation);
    }

    // Add header scroll effect
    window.addEventListener('scroll', () => {
        const header = document.getElementById('header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// Auto-detect Location
async function detectLocation() {
    const locationBtn = document.getElementById('locationBtn');
    if (locationBtn) {
        locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    }

    // Try browser geolocation first
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await getPincodeFromCoords(latitude, longitude);
            },
            async () => {
                // Fallback to IP-based location
                await getLocationFromIP();
            }
        );
    } else {
        // Fallback to IP-based location
        await getLocationFromIP();
    }
}

// Get pincode from coordinates using reverse geocoding
async function getPincodeFromCoords(lat, lon) {
    try {
        // Using OpenStreetMap Nominatim API (free)
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
        );
        const data = await response.json();

        const pincode = data.address?.postcode;
        if (pincode) {
            updatePincode(pincode.replace(/\s/g, ''));
            showNotification(`📍 Location detected: ${data.address?.city || 'India'}`);
        } else {
            await getLocationFromIP();
        }
    } catch (error) {
        console.error('Geocoding error:', error);
        await getLocationFromIP();
    } finally {
        resetLocationButton();
    }
}

// Get location from IP address
async function getLocationFromIP() {
    try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();

        if (data.postal) {
            updatePincode(data.postal);
            showNotification(`📍 Location detected: ${data.city}, ${data.region}`);
        } else {
            showNotification('⚠️ Could not detect location. Using default: 400001');
        }
    } catch (error) {
        console.error('IP location error:', error);
        showNotification('⚠️ Could not detect location. Using default: 400001');
    } finally {
        resetLocationButton();
    }
}

function updatePincode(pincode) {
    state.pincode = pincode;
    document.getElementById('pincode').value = pincode;
    localStorage.setItem('pincode', pincode);
}

function resetLocationButton() {
    const locationBtn = document.getElementById('locationBtn');
    if (locationBtn) {
        locationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i>';
    }
}

// Pincode Management
function loadPincode() {
    const saved = localStorage.getItem('pincode');
    if (saved) {
        state.pincode = saved;
        document.getElementById('pincode').value = saved;
    } else {
        document.getElementById('pincode').value = state.pincode;
    }
}

function savePincode() {
    const pincode = document.getElementById('pincode').value;
    if (pincode.length === 6) {
        state.pincode = pincode;
        localStorage.setItem('pincode', pincode);
    }
}

// Search Functionality
async function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;

    state.currentQuery = query;
    showLoading(true);

    try {
        // Fetch real data from backend
        const products = await fetchProducts(query, state.pincode);
        state.searchResults = products;

        if (products.length === 0) {
            showNotification('⚠️ No products found. Try different search.');
        }
    } catch (error) {
        console.error('API Error:', error);
        showNotification('❌ Failed to fetch products. Please try again.');
        state.searchResults = [];
    }

    showLoading(false);
    displayResults();
}

async function fetchProducts(query, pincode) {
    const API_BASE = 'http://localhost:3000/api';

    try {
        const response = await fetch(`${API_BASE}/search?query=${encodeURIComponent(query)}&pincode=${pincode}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Backend error (${response.status}): ${errorData.error || 'Unknown error'}`);
        }

        const data = await response.json();
        console.log('✅ Real Data from Backend:', data);
        console.log(`📊 Source: ${data.source || 'unknown'}`);
        console.log(`🔢 Products found: ${data.products?.length || 0}`);

        // Return ONLY real products from backend
        return data.products || [];

    } catch (error) {
        console.error('❌ Backend API Error:', error.message);
        throw error; // Throw error instead of returning mock data
    }
}

function displayResults() {
    const grid = document.getElementById('resultsGrid');
    grid.innerHTML = '';

    if (state.searchResults.length === 0) {
        grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;padding:3rem;color:#6b7280;">No products found. Try a different search.</p>';
        return;
    }

    state.searchResults.forEach(product => {
        const card = createProductCard(product);
        grid.appendChild(card);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';

    const cheapest = getCheapestPlatform(product.platforms);

    card.innerHTML = `
        <img src="${product.image || 'https://via.placeholder.com/300x300/e2e8f0/64748b?text=No+Image'}" alt="${product.name}" class="product-img" loading="lazy" onerror="this.onerror=null; this.src='https://via.placeholder.com/300x300/e2e8f0/64748b?text='+encodeURIComponent('${product.name}');">
        <div class="product-info">
            <div class="product-name">${product.name}</div>
            <div class="platform-prices">
                ${Object.keys(product.platforms).map(key => {
        const p = product.platforms[key];
        const isCheapest = key === cheapest;
        return `
                        <div class="platform-item ${isCheapest ? 'cheapest' : ''}">
                            <div class="platform-info">
                                <span class="platform-badge ${key}">${platforms[key].name}</span>
                                <span class="platform-price">₹${p.price}</span>
                                <small>${p.delivery}</small>
                            </div>
                            <div style="display: flex; gap: 0.5rem;">
                                <button class="add-btn" 
                                    onclick='addToCart(${JSON.stringify({ product: product.name, image: product.image, platform: key, price: p.price, id: p.id, link: p.link })})' 
                                    ${!p.available ? 'disabled' : ''}>
                                    ${p.available ? 'Add' : 'Out of Stock'}
                                </button>
                                ${p.link ? `<button class="add-btn" style="background: linear-gradient(135deg, #10b981, #059669);" onclick="window.open('${p.link}', '_blank')">Buy</button>` : ''}
                            </div>
                        </div>
                    `;
    }).join('')}
            </div>
        </div>
    `;

    return card;
}

function getCheapestPlatform(platformData) {
    let cheapest = null;
    let minPrice = Infinity;

    Object.keys(platformData).forEach(key => {
        if (platformData[key].available && platformData[key].price < minPrice) {
            minPrice = platformData[key].price;
            cheapest = key;
        }
    });

    return cheapest;
}

// Cart Management
function addToCart(item) {
    const existing = state.cart.find(i => i.product === item.product && i.platform === item.platform);

    if (existing) {
        existing.quantity++;
    } else {
        state.cart.push({ ...item, quantity: 1 });
    }

    saveCart();
    updateCartUI();
    showNotification('Added to cart!');
}

function removeFromCart(index) {
    state.cart.splice(index, 1);
    saveCart();
    updateCartUI();
}

function updateQuantity(index, delta) {
    state.cart[index].quantity += delta;
    if (state.cart[index].quantity <= 0) {
        removeFromCart(index);
    } else {
        saveCart();
        updateCartUI();
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(state.cart));
}

function loadCart() {
    const saved = localStorage.getItem('cart');
    if (saved) {
        state.cart = JSON.parse(saved);
    }
}

function updateCartUI() {
    const badge = document.getElementById('cartBadge');
    const total = document.getElementById('cartTotal');

    const itemCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    badge.textContent = itemCount;
    total.textContent = `₹${totalPrice}`;

    updateCartModal();
}

function updateCartModal() {
    const container = document.getElementById('cartItems');
    const footer = document.getElementById('cartFooter');

    if (state.cart.length === 0) {
        container.innerHTML = '<div class="empty-cart"><i class="fas fa-shopping-cart"></i><p>Your cart is empty</p></div>';
        footer.innerHTML = '';
        return;
    }

    const grouped = groupByPlatform();
    let html = '';

    Object.keys(grouped).forEach(platform => {
        html += `
            <div class="cart-platform-section">
                <div class="platform-header">
                    <span class="platform-badge ${platform}">${platforms[platform].name}</span>
                    <span>₹${calculatePlatformTotal(grouped[platform])}</span>
                </div>
                ${grouped[platform].map((item, idx) => `
                    <div class="cart-item">
                        <img src="${item.image}" class="cart-item-img" alt="${item.product}">
                        <div class="cart-item-info">
                            <div class="cart-item-name">${item.product}</div>
                            <div class="cart-item-price">₹${item.price} x ${item.quantity}</div>
                            <div class="quantity-controls">
                                <button class="qty-btn" onclick="updateQuantity(${state.cart.indexOf(item)}, -1)">-</button>
                                <span>${item.quantity}</span>
                                <button class="qty-btn" onclick="updateQuantity(${state.cart.indexOf(item)}, 1)">+</button>
                            </div>
                        </div>
                        <button class="remove-btn" onclick="removeFromCart(${state.cart.indexOf(item)})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
    });

    container.innerHTML = html;

    const grandTotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const savings = calculateSavings();

    footer.innerHTML = `
        <div class="cart-totals">
            <div class="total-row"><span>Subtotal:</span><span>₹${grandTotal}</span></div>
            ${savings > 0 ? `<div class="total-row" style="color:#10b981"><span>Savings:</span><span>₹${savings}</span></div>` : ''}
            <div class="total-row grand"><span>Total:</span><span>₹${grandTotal}</span></div>
            <p style="font-size:0.85rem;color:#6b7280;margin-top:0.5rem;">
                Checkout pe alag-alag platforms pe orders place honge. Payment har platform pe separately.
            </p>
        </div>
        <button class="checkout-btn" onclick="initiateCheckout()">
            <i class="fas fa-check-circle"></i> Proceed to Checkout
        </button>
    `;
}

function groupByPlatform() {
    const grouped = {};
    state.cart.forEach(item => {
        if (!grouped[item.platform]) grouped[item.platform] = [];
        grouped[item.platform].push(item);
    });
    return grouped;
}

function calculatePlatformTotal(items) {
    return items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function calculateSavings() {
    // Simplified: compare with highest price
    let highest = 0;
    let current = 0;

    state.cart.forEach(item => {
        current += item.price * item.quantity;
        highest += (item.price * 1.15) * item.quantity; // Assume 15% higher
    });

    return Math.max(0, Math.round(highest - current));
}

// Modal Functions
function openCart() {
    document.getElementById('cartModal').classList.add('active');
}

function closeCart() {
    document.getElementById('cartModal').classList.remove('active');
}

function initiateCheckout() {
    closeCart();
    showCheckoutModal();
}

function showCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    const summary = document.getElementById('checkoutSummary');

    const grouped = groupByPlatform();
    const grandTotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    let html = `
        <h4 style="margin-bottom:1rem;">Order Summary</h4>
        <div style="background:#f9fafb;padding:1rem;border-radius:8px;">
    `;

    Object.keys(grouped).forEach(platform => {
        const total = calculatePlatformTotal(grouped[platform]);
        html += `
            <div style="display:flex;justify-content:space-between;margin-bottom:0.5rem;">
                <span><span class="platform-badge ${platform}">${platforms[platform].name}</span></span>
                <strong>₹${total}</strong>
            </div>
        `;
    });

    html += `
        <div style="border-top:2px solid #1f2937;margin-top:1rem;padding-top:1rem;display:flex;justify-content:space-between;font-size:1.25rem;font-weight:700;">
            <span>Grand Total:</span>
            <span>₹${grandTotal}</span>
        </div>
        </div>
        <p style="margin-top:1rem;color:#6b7280;">
            Total ₹${grandTotal} – Alag-alag platforms pe orders place ho rahe hain...
        </p>
    `;

    summary.innerHTML = html;
    modal.classList.add('active');
}

function closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('active');
}

function confirmCheckout() {
    closeCheckout();
    placeOrders();
}

async function placeOrders() {
    showLoading(true);
    const grouped = groupByPlatform();

    // Simulate order placement
    await new Promise(resolve => setTimeout(resolve, 2000));

    showLoading(false);
    showConfetti();

    // Show success alerts
    Object.keys(grouped).forEach((platform, idx) => {
        setTimeout(() => {
            alert(`✅ Order placed on ${platforms[platform].name}!`);
        }, idx * 500);
    });

    // Open platform search pages
    setTimeout(() => {
        Object.keys(grouped).forEach(platform => {
            const items = grouped[platform];
            const firstItem = items[0];

            // Use real product link if available
            let url = firstItem.link;

            if (!url) {
                // Fallback: build search URL
                const searchQuery = items.map(i => i.product).join(' ');

                // Build correct URLs for each platform
                if (platform === 'blinkit') {
                    url = `https://blinkit.com/s/?q=${encodeURIComponent(searchQuery)}`;
                } else if (platform === 'zepto') {
                    url = `https://www.zeptonow.com/search?query=${encodeURIComponent(searchQuery)}`;
                } else if (platform === 'instamart') {
                    url = `https://www.swiggy.com/instamart/search?query=${encodeURIComponent(searchQuery)}`;
                } else if (platform === 'bigbasket') {
                    url = `https://www.bigbasket.com/ps/?q=${encodeURIComponent(searchQuery)}`;
                }
            }

            if (url) window.open(url, '_blank');
        });
    }, Object.keys(grouped).length * 500 + 1000);

    // Clear cart
    setTimeout(() => {
        state.cart = [];
        saveCart();
        updateCartUI();
    }, 3000);
}

// Utilities
function showLoading(show) {
    document.getElementById('loadingOverlay').classList.toggle('active', show);
}

function showNotification(message) {
    // Simple notification - could be enhanced
    const notif = document.createElement('div');
    notif.style = 'position:fixed;top:100px;right:20px;background:#10b981;color:white;padding:1rem 1.5rem;border-radius:8px;z-index:500;animation:slideIn 0.3s;';
    notif.textContent = message;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 2000);
}

function showConfetti() {
    const canvas = document.getElementById('confetti');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.display = 'block';

    const confetti = [];
    const colors = ['#ff6b35', '#8b5cf6', '#10b981', '#3b82f6', '#fbbf24'];

    for (let i = 0; i < 100; i++) {
        confetti.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            r: Math.random() * 6 + 4,
            d: Math.random() * 10 + 5,
            color: colors[Math.floor(Math.random() * colors.length)],
            tilt: Math.random() * 10 - 10
        });
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confetti.forEach((c, i) => {
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
            ctx.fillStyle = c.color;
            ctx.fill();

            c.y += c.d;
            c.x += Math.sin(c.y / 50) * 2;

            if (c.y > canvas.height) {
                confetti[i] = {
                    x: Math.random() * canvas.width,
                    y: -10,
                    r: c.r,
                    d: c.d,
                    color: c.color,
                    tilt: c.tilt
                };
            }
        });

        requestAnimationFrame(draw);
    }

    draw();
    setTimeout(() => { canvas.style.display = 'none'; }, 5000);
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(() => console.log('Service Worker registered'))
            .catch(err => console.error('SW registration failed:', err));
    }
}

// Filter and Sort Functions
function applyFilters() {
    if (!state.searchResults || state.searchResults.length === 0) return;
    const sortBy = document.getElementById('sortBy').value;
    const filterBy = document.getElementById('filterBy').value;
    let filtered = [...state.searchResults];
    if (filterBy !== 'all') {
        filtered = filtered.filter(product => {
            const prices = Object.values(product.platforms).filter(p => p.available).map(p => p.price);
            if (prices.length === 0) return false;
            const minPrice = Math.min(...prices);
            switch (filterBy) {
                case 'available': return Object.values(product.platforms).some(p => p.available);
                case 'below-50': return minPrice < 50;
                case '50-100': return minPrice >= 50 && minPrice <= 100;
                case 'above-100': return minPrice > 100;
                default: return true;
            }
        });
    }
    filtered.sort((a, b) => {
        switch (sortBy) {
            case 'price-low': return getCheapestPrice(a) - getCheapestPrice(b);
            case 'price-high': return getCheapestPrice(b) - getCheapestPrice(a);
            case 'name': return a.name.localeCompare(b.name);
            default: return 0;
        }
    });
    const resultsGrid = document.getElementById('resultsGrid');
    resultsGrid.innerHTML = '';
    filtered.forEach(product => { resultsGrid.innerHTML += createProductCard(product); });
    document.getElementById('resultsCount').textContent = filtered.length + ' product' + (filtered.length !== 1 ? 's' : '') + ' found';
}

function getCheapestPrice(product) {
    const prices = Object.values(product.platforms).filter(p => p.available).map(p => p.price);
    return prices.length > 0 ? Math.min(...prices) : Infinity;
}
