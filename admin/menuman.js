// Menu Management JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const userData = JSON.parse(sessionStorage.getItem('user'));
    if (!userData) {
        window.location.href = '/admin/';
        return;
    }
    
    // Update user info
    document.getElementById('user-name').textContent = userData.username;
    document.getElementById('user-role').textContent = `${userData.role}@wanam.com`;
    document.getElementById('header-user-name').textContent = userData.username;
    document.getElementById('user-avatar').textContent = userData.username.charAt(0).toUpperCase();
    
    // Logout functionality
    document.getElementById('logout-btn').addEventListener('click', function(e) {
        e.preventDefault();
        sessionStorage.removeItem('user');
        window.location.href = '/admin/';
    });
    
    // Initialize menu management
    initializeMenuManagement();
});

let allMenuItems = [];
let currentEditingId = null;

function initializeMenuManagement() {
    // Load all menu items
    loadMenuItems();
    
    // Set up event listeners
    setupEventListeners();
}

function setupEventListeners() {
    // Add menu button
    document.getElementById('add-menu-btn').addEventListener('click', openAddModal);
    
    // Modal close buttons
    document.querySelectorAll('.close, .cancel-btn').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    // Form submission
    document.getElementById('menu-form').addEventListener('submit', saveMenuItem);
    
    // Delete confirmation
    document.getElementById('confirm-delete-btn').addEventListener('click', confirmDelete);
    
    // Size options checkbox
    document.getElementById('has-size-options').addEventListener('change', toggleSizeOptions);
    
    // Filter controls
    document.getElementById('filter-category').addEventListener('change', applyFilters);
    document.getElementById('filter-subcategory').addEventListener('change', applyFilters);
    document.getElementById('filter-availability').addEventListener('change', applyFilters);
    document.getElementById('clear-filters').addEventListener('click', clearFilters);
    
    // Search functionality
    document.getElementById('search-input').addEventListener('input', applyFilters);
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        const menuModal = document.getElementById('menu-modal');
        const deleteModal = document.getElementById('delete-modal');
        if (event.target === menuModal) {
            closeModals();
        }
        if (event.target === deleteModal) {
            closeModals();
        }
    });
}

async function loadMenuItems() {
    try {
        const response = await fetch('/api/menu-items');
        const data = await response.json();
        
        if (response.ok) {
            allMenuItems = data.items;
            displayMenuItems(allMenuItems);
            console.log('✅ Loaded', allMenuItems.length, 'menu items');
        } else {
            showAlert('Error loading menu items: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error loading menu items:', error);
        showAlert('Failed to load menu items. Please refresh the page.', 'error');
    }
}

function displayMenuItems(items) {
    const tbody = document.getElementById('menu-table-body');
    
    if (items.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <i class="fas fa-utensils"></i>
                    <h3>No menu items found</h3>
                    <p>Add your first menu item to get started!</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = items.map(item => `
        <tr>
            <td>${item.id}</td>
            <td><strong>${item.name}</strong></td>
            <td>${item.category}</td>
            <td>${item.subcategory || '-'}</td>
            <td>${item.description || '-'}</td>
            <td>
                <div class="price-options">
                    ${item.price_half && item.price_whole ? `
                        <span class="price-tag">Half: ₱${parseFloat(item.price_half).toFixed(2)}</span>
                        <span class="price-tag">Whole: ₱${parseFloat(item.price_whole).toFixed(2)}</span>
                    ` : `
                        <span class="price-tag">₱${parseFloat(item.price).toFixed(2)}</span>
                    `}
                </div>
            </td>
            <td>
                <span class="status-badge ${item.available ? 'available' : 'unavailable'}">
                    ${item.available ? 'Available' : 'Unavailable'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit-btn" onclick="openEditModal(${item.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="action-btn delete-btn" onclick="openDeleteModal(${item.id}, '${item.name.replace(/'/g, "\\'")}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function openAddModal() {
    currentEditingId = null;
    document.getElementById('modal-title').innerHTML = '<i class="fas fa-plus"></i> Add New Menu Item';
    document.getElementById('menu-form').reset();
    document.getElementById('menu-id').value = '';
    document.getElementById('menu-available').checked = true;
    document.getElementById('has-size-options').checked = false;
    toggleSizeOptions();
    document.getElementById('menu-modal').style.display = 'block';
}

function openEditModal(id) {
    currentEditingId = id;
    const item = allMenuItems.find(i => i.id === id);
    
    if (!item) {
        showAlert('Menu item not found', 'error');
        return;
    }
    
    document.getElementById('modal-title').innerHTML = '<i class="fas fa-edit"></i> Edit Menu Item';
    document.getElementById('menu-id').value = item.id;
    document.getElementById('menu-name').value = item.name;
    document.getElementById('menu-category').value = item.category;
    document.getElementById('menu-subcategory').value = item.subcategory || '';
    document.getElementById('menu-description').value = item.description || '';
    document.getElementById('menu-available').checked = item.available;
    
    // Check if item has size options
    if (item.price_half && item.price_whole) {
        document.getElementById('has-size-options').checked = true;
        document.getElementById('menu-price-half').value = item.price_half;
        document.getElementById('menu-price-whole').value = item.price_whole;
    } else {
        document.getElementById('has-size-options').checked = false;
        document.getElementById('menu-price').value = item.price;
    }
    
    toggleSizeOptions();
    document.getElementById('menu-modal').style.display = 'block';
}

function openDeleteModal(id, name) {
    currentEditingId = id;
    document.getElementById('delete-item-name').textContent = name;
    document.getElementById('delete-modal').style.display = 'block';
}

function closeModals() {
    document.getElementById('menu-modal').style.display = 'none';
    document.getElementById('delete-modal').style.display = 'none';
    currentEditingId = null;
}

function toggleSizeOptions() {
    const hasSizeOptions = document.getElementById('has-size-options').checked;
    const singlePriceSection = document.getElementById('single-price-section');
    const sizeOptionsSection = document.getElementById('size-options-section');
    
    if (hasSizeOptions) {
        singlePriceSection.style.display = 'none';
        sizeOptionsSection.style.display = 'block';
        document.getElementById('menu-price').removeAttribute('required');
        document.getElementById('menu-price-half').setAttribute('required', 'required');
        document.getElementById('menu-price-whole').setAttribute('required', 'required');
    } else {
        singlePriceSection.style.display = 'block';
        sizeOptionsSection.style.display = 'none';
        document.getElementById('menu-price').setAttribute('required', 'required');
        document.getElementById('menu-price-half').removeAttribute('required');
        document.getElementById('menu-price-whole').removeAttribute('required');
    }
}

async function saveMenuItem(event) {
    event.preventDefault();
    
    const hasSizeOptions = document.getElementById('has-size-options').checked;
    const menuData = {
        name: document.getElementById('menu-name').value.trim(),
        category: document.getElementById('menu-category').value,
        subcategory: document.getElementById('menu-subcategory').value || null,
        description: document.getElementById('menu-description').value.trim() || null,
        available: document.getElementById('menu-available').checked ? 1 : 0
    };
    
    if (hasSizeOptions) {
        menuData.price_half = parseFloat(document.getElementById('menu-price-half').value);
        menuData.price_whole = parseFloat(document.getElementById('menu-price-whole').value);
        menuData.price = null;
    } else {
        menuData.price = parseFloat(document.getElementById('menu-price').value);
        menuData.price_half = null;
        menuData.price_whole = null;
    }
    
    try {
        let response;
        if (currentEditingId) {
            // Update existing item
            response = await fetch(`/api/menu-items/${currentEditingId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(menuData)
            });
        } else {
            // Create new item
            response = await fetch('/api/menu-items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(menuData)
            });
        }
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModals();
            loadMenuItems(); // Reload the table
        } else {
            showAlert('Error: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error saving menu item:', error);
        showAlert('Failed to save menu item. Please try again.', 'error');
    }
}

async function confirmDelete() {
    if (!currentEditingId) return;
    
    try {
        const response = await fetch(`/api/menu-items/${currentEditingId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModals();
            loadMenuItems(); // Reload the table
        } else {
            showAlert('Error: ' + data.message, 'error');
        }
    } catch (error) {
        console.error('Error deleting menu item:', error);
        showAlert('Failed to delete menu item. Please try again.', 'error');
    }
}

function applyFilters() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const categoryFilter = document.getElementById('filter-category').value;
    const subcategoryFilter = document.getElementById('filter-subcategory').value;
    const availabilityFilter = document.getElementById('filter-availability').value;
    
    let filteredItems = allMenuItems.filter(item => {
        // Search filter
        const matchesSearch = !searchTerm || 
            item.name.toLowerCase().includes(searchTerm) ||
            (item.description && item.description.toLowerCase().includes(searchTerm));
        
        // Category filter
        const matchesCategory = !categoryFilter || item.category === categoryFilter;
        
        // Subcategory filter
        const matchesSubcategory = !subcategoryFilter || item.subcategory === subcategoryFilter;
        
        // Availability filter
        const matchesAvailability = !availabilityFilter || 
            item.available === parseInt(availabilityFilter);
        
        return matchesSearch && matchesCategory && matchesSubcategory && matchesAvailability;
    });
    
    displayMenuItems(filteredItems);
}

function clearFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('filter-category').value = '';
    document.getElementById('filter-subcategory').value = '';
    document.getElementById('filter-availability').value = '';
    displayMenuItems(allMenuItems);
}

function showAlert(message, type) {
    // Remove any existing alerts
    const existingAlert = document.querySelector('.alert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    // Create new alert
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Insert at the top of the menu management section
    const menuManagement = document.querySelector('.menu-management');
    menuManagement.insertBefore(alert, menuManagement.firstChild);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        alert.style.opacity = '0';
        setTimeout(() => alert.remove(), 300);
    }, 5000);
}

console.log('✅ Menu Management system loaded');
