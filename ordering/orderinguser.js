// DOM Elements
const orderItemsContainer = document.querySelector('.order-items');
const subtotalAmount = document.getElementById('subtotal-amount');
const totalAmount = document.getElementById('total-amount');
const checkoutButton = document.getElementById('checkout-btn');
const clearOrderButton = document.getElementById('clear-order');
const checkoutModal = document.getElementById('checkout-modal');
const timerModal = document.getElementById('timer-modal');
const closeModalButtons = document.querySelectorAll('.close, .cancel-btn, #close-timer-modal');
const confirmOrderButton = document.getElementById('confirm-order');
const timeRemainingElement = document.getElementById('time-remaining');

// State
let order = [];
let timerInterval;
let syncInterval;
let timeRemaining = 3600;
let currentSessionId = null;
let currentTableNumber = null;
let isPausedByAdmin = false;
let menuData = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Ordering system starting...');
    
    // Extract session ID from URL path: /order/session/SESSID
    const pathParts = window.location.pathname.split('/');
    const sessionIndex = pathParts.indexOf('session');
    if (sessionIndex !== -1 && pathParts[sessionIndex + 1]) {
        currentSessionId = pathParts[sessionIndex + 1].trim();
    }
    
    console.log('📱 Session ID:', currentSessionId);
    
    loadMenuItems();
    setupEventListeners();
    
    if (currentSessionId) {
        validateAndStartSession();
    } else {
        startTimer();
    }
});

// Validate session and start sync
async function validateAndStartSession() {
    try {
        const response = await fetch(`/api/order-sessions/${currentSessionId}`);
        const data = await response.json();
        
        if (response.ok && data.session) {
            const session = data.session;
            
            if (session.is_finished) {
                showSessionEnded('This session has been ended by staff.');
                return;
            }
            
            currentTableNumber = session.table_number;
            isPausedByAdmin = session.is_paused;
            
            // Calculate time remaining
            const endTime = new Date(session.end_time);
            timeRemaining = Math.max(0, Math.floor((endTime - new Date()) / 1000));
            
            console.log('✅ Session valid, table:', currentTableNumber, 'time:', timeRemaining);
            
            startTimer();
            startSessionSync(); // Start syncing with server
        } else {
            showSessionEnded('Session not found. Please request a new QR code.');
        }
    } catch (error) {
        console.error('Session validation error:', error);
        startTimer();
    }
}

// Sync with server every 2 seconds to check session status
function startSessionSync() {
    if (syncInterval) clearInterval(syncInterval);
    
    syncInterval = setInterval(async () => {
        if (!currentSessionId) return;
        
        try {
            const response = await fetch(`/api/order-sessions/${currentSessionId}`);
            const data = await response.json();
            
            if (response.ok && data.session) {
                const session = data.session;
                
                // Check if session was stopped
                if (session.is_finished) {
                    clearInterval(syncInterval);
                    clearInterval(timerInterval);
                    showSessionEnded('This session has been ended by staff. Thank you!');
                    return;
                }
                
                // Check pause status
                isPausedByAdmin = session.is_paused;
                
                // Update timer from server
                const endTime = new Date(session.end_time);
                const serverTimeRemaining = Math.max(0, Math.floor((endTime - new Date()) / 1000));
                
                // Only update if significantly different (more than 5 seconds)
                if (Math.abs(timeRemaining - serverTimeRemaining) > 5) {
                    timeRemaining = serverTimeRemaining;
                }
                
                // Show/hide pause indicator
                updatePauseIndicator();
            }
        } catch (error) {
            console.error('Sync error:', error);
        }
    }, 2000);
}

function updatePauseIndicator() {
    let indicator = document.getElementById('pause-indicator');
    
    if (isPausedByAdmin) {
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'pause-indicator';
            indicator.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#ff9800;color:white;padding:10px;text-align:center;z-index:9999;font-weight:bold;';
            indicator.textContent = '⏸️ Ordering paused by staff. Please wait...';
            document.body.insertBefore(indicator, document.body.firstChild);
        }
    } else if (indicator) {
        indicator.remove();
    }
}

function showSessionEnded(message) {
    clearInterval(timerInterval);
    clearInterval(syncInterval);
    
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.8);z-index:10000;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = `
        <div style="background:white;padding:40px;border-radius:15px;text-align:center;max-width:400px;margin:20px;">
            <div style="font-size:60px;margin-bottom:20px;">🛑</div>
            <h2 style="color:#d32f2f;margin-bottom:15px;">Session Ended</h2>
            <p style="color:#666;margin-bottom:20px;">${message}</p>
            <p style="color:#999;font-size:14px;">Please see staff for assistance.</p>
        </div>
    `;
    document.body.appendChild(overlay);
    
    // Disable all interactions
    document.querySelectorAll('button').forEach(btn => btn.disabled = true);
}

// Load menu items
async function loadMenuItems() {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) loadingOverlay.style.display = 'flex';
    
    try {
        const response = await fetch('/api/menu-items');
        const data = await response.json();
        
        if (response.ok && data.items) {
            menuData = data.items.filter(item => item.available === 1 || item.available === true);
            console.log('✅ Loaded', menuData.length, 'menu items');
            buildMenuInterface();
        } else {
            showError('Failed to load menu. Please refresh.');
        }
    } catch (error) {
        console.error('Menu load error:', error);
        showError('Cannot connect to server.');
    } finally {
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }
}

function buildMenuInterface() {
    const categories = [...new Set(menuData.map(item => item.category))].filter(Boolean);
    const categoryNav = document.getElementById('category-nav');
    const menuContainer = document.getElementById('menu-categories');
    
    if (!categoryNav || !menuContainer) return;
    
    categoryNav.innerHTML = '';
    menuContainer.innerHTML = '';
    
    if (categories.length === 0) {
        menuContainer.innerHTML = '<p style="text-align:center;padding:40px;color:#666;">No menu items available.</p>';
        return;
    }
    
    categories.forEach((category, index) => {
        const btn = document.createElement('button');
        btn.className = `nav-btn ${index === 0 ? 'active' : ''}`;
        btn.setAttribute('data-category', category.toLowerCase().replace(/\s+/g, '-'));
        btn.textContent = category;
        btn.onclick = () => showCategory(category.toLowerCase().replace(/\s+/g, '-'));
        categoryNav.appendChild(btn);
        
        const section = document.createElement('section');
        section.id = category.toLowerCase().replace(/\s+/g, '-');
        section.className = `category-section ${index === 0 ? 'active' : ''}`;
        section.innerHTML = `<h2>${category}</h2>`;
        
        const grid = document.createElement('div');
        grid.className = 'menu-items-grid';
        
        menuData.filter(item => item.category === category).forEach(item => {
            grid.appendChild(createMenuItem(item));
        });
        
        section.appendChild(grid);
        menuContainer.appendChild(section);
    });
}

function createMenuItem(item) {
    const div = document.createElement('div');
    div.className = 'menu-item';
    const hasSizes = item.price_half && item.price_whole;
    
    div.innerHTML = `
        <div class="item-details">
            <h3>${item.name}</h3>
            <p class="item-description">${item.description || ''}</p>
            ${hasSizes ? `
                <div class="price-options">
                    <button class="add-btn" onclick="addToCart('${item.name} (Half)', ${item.price_half})">Half ₱${parseFloat(item.price_half).toFixed(0)}</button>
                    <button class="add-btn" onclick="addToCart('${item.name} (Whole)', ${item.price_whole})">Whole ₱${parseFloat(item.price_whole).toFixed(0)}</button>
                </div>
            ` : `
                <div class="price">
                    <span>₱${parseFloat(item.price).toFixed(2)}</span>
                    <button class="add-btn" onclick="addToCart('${item.name}', ${item.price})">Add</button>
                </div>
            `}
        </div>
    `;
    return div;
}

function showCategory(categoryId) {
    document.querySelectorAll('.nav-btn').forEach(btn => 
        btn.classList.toggle('active', btn.getAttribute('data-category') === categoryId));
    document.querySelectorAll('.category-section').forEach(section => 
        section.classList.toggle('active', section.id === categoryId));
}

function setupEventListeners() {
    if (clearOrderButton) clearOrderButton.onclick = clearOrder;
    if (checkoutButton) checkoutButton.onclick = showCheckoutModal;
    if (confirmOrderButton) confirmOrderButton.onclick = confirmOrder;
    closeModalButtons.forEach(btn => btn.onclick = closeModals);
    window.onclick = (e) => { if (e.target.classList.contains('modal')) closeModals(); };
}

function addToCart(name, price) {
    if (isPausedByAdmin) { alert('Ordering is paused. Please wait.'); return; }
    
    const existing = order.find(item => item.name === name);
    if (existing) existing.quantity++;
    else order.push({ name, price, quantity: 1 });
    
    updateOrderDisplay();
    showNotification(`${name} added!`);
}

function showNotification(msg) {
    const n = document.createElement('div');
    n.textContent = msg;
    n.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#4CAF50;color:white;padding:12px 20px;border-radius:5px;z-index:1000;';
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 2000);
}

function updateOrderDisplay() {
    if (!orderItemsContainer) return;
    
    if (order.length === 0) {
        orderItemsContainer.innerHTML = '<p style="text-align:center;color:#999;">Cart empty</p>';
        if (checkoutButton) checkoutButton.disabled = true;
    } else {
        orderItemsContainer.innerHTML = order.map((item, i) => `
            <div class="order-item">
                <div><strong>${item.name}</strong><br>₱${item.price.toFixed(2)}</div>
                <div class="item-quantity">
                    <button onclick="updateQty(${i},-1)">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="updateQty(${i},1)">+</button>
                    <button onclick="removeItem(${i})">×</button>
                </div>
            </div>
        `).join('');
        if (checkoutButton) checkoutButton.disabled = false;
    }
    updateTotals();
}

function updateQty(i, change) {
    order[i].quantity += change;
    if (order[i].quantity <= 0) order.splice(i, 1);
    updateOrderDisplay();
}

function removeItem(i) { order.splice(i, 1); updateOrderDisplay(); }
function clearOrder() { if (order.length && confirm('Clear order?')) { order = []; updateOrderDisplay(); } }

function updateTotals() {
    const total = order.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (subtotalAmount) subtotalAmount.textContent = `₱${total.toFixed(2)}`;
    if (totalAmount) totalAmount.textContent = `₱${total.toFixed(2)}`;
}

function showCheckoutModal() {
    if (!order.length) return;
    const summary = document.getElementById('checkout-summary');
    const total = order.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (summary) summary.innerHTML = `<ul>${order.map(i => `<li>${i.quantity}x ${i.name} - ₱${(i.price * i.quantity).toFixed(2)}</li>`).join('')}</ul><h3>Total: ₱${total.toFixed(2)}</h3>`;
    if (checkoutModal) checkoutModal.style.display = 'block';
}

async function confirmOrder() {
    if (!order.length) return;
    const total = order.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionId: currentSessionId,
                tableNumber: currentTableNumber || 1,
                items: order,
                totalAmount: total
            })
        });
        
        const data = await response.json();
        if (response.ok) {
            closeModals();
            document.getElementById('order-id').textContent = data.orderId || 'ORD-' + Date.now();
            document.getElementById('success-modal').style.display = 'block';
            order = [];
            updateOrderDisplay();
        } else {
            alert('Error: ' + data.message);
        }
    } catch (error) {
        alert('Failed to place order.');
    }
}

function closeModals() { document.querySelectorAll('.modal').forEach(m => m.style.display = 'none'); }

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (!isPausedByAdmin && timeRemaining > 0) {
            timeRemaining--;
            updateTimerDisplay();
            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                showSessionEnded('Session expired.');
            }
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(timeRemaining / 60);
    const secs = timeRemaining % 60;
    if (timeRemainingElement) {
        timeRemainingElement.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        timeRemainingElement.style.color = timeRemaining < 300 ? '#ff0000' : '';
    }
}

function showError(msg) {
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:white;padding:30px;border-radius:10px;box-shadow:0 5px 15px rgba(0,0,0,0.3);z-index:10000;text-align:center;';
    div.innerHTML = `<h2 style="color:#d32f2f">Error</h2><p>${msg}</p><button onclick="location.reload()" style="margin-top:15px;padding:10px 20px;background:#2d5016;color:white;border:none;border-radius:5px;">Refresh</button>`;
    document.body.appendChild(div);
}