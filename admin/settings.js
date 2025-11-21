// settings.js - Settings Module JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const userData = JSON.parse(sessionStorage.getItem('user'));
    if (!userData) {
        window.location.href = '/';
        return;
    }
    
    // Update user info in the sidebar
    document.getElementById('user-name').textContent = userData.username;
    document.getElementById('user-role').textContent = `${userData.role}@wanam.com`;
    document.getElementById('header-user-name').textContent = userData.username;
    document.getElementById('user-avatar').textContent = userData.username.charAt(0).toUpperCase();
    
    // Initialize settings tabs
    initializeSettingsTabs();
    
    // Initialize all event listeners
    initializeEventListeners();
    
    // Load saved settings
    loadSettings();
    
    // Initialize logout
    document.getElementById('logout-btn').addEventListener('click', function(e) {
        e.preventDefault();
        if (confirm('Are you sure you want to logout?')) {
            sessionStorage.removeItem('user');
            window.location.href = '/';
        }
    });
});

// Tab switching functionality
function initializeSettingsTabs() {
    const tabs = document.querySelectorAll('.settings-tab');
    const panels = document.querySelectorAll('.settings-panel');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const targetPanel = this.getAttribute('data-tab');
            
            // Remove active class from all tabs and panels
            tabs.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            
            // Add active class to clicked tab and corresponding panel
            this.classList.add('active');
            document.getElementById(targetPanel).classList.add('active');
            
            // Save active tab to localStorage
            localStorage.setItem('activeSettingsTab', targetPanel);
        });
    });
    
    // Restore last active tab
    const lastActiveTab = localStorage.getItem('activeSettingsTab');
    if (lastActiveTab) {
        const tab = document.querySelector(`[data-tab="${lastActiveTab}"]`);
        if (tab) {
            tab.click();
        }
    }
}

// Initialize all event listeners
function initializeEventListeners() {
    // Save all settings button
    const saveAllBtn = document.querySelector('.btn-save-all');
    if (saveAllBtn) {
        saveAllBtn.addEventListener('click', saveAllSettings);
    }
    
    // Business hours checkboxes
    const dayCheckboxes = document.querySelectorAll('.day-schedule input[type="checkbox"]');
    dayCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const timeInputs = this.closest('.day-schedule').querySelectorAll('input[type="time"]');
            timeInputs.forEach(input => {
                input.disabled = !this.checked;
            });
        });
    });
    
    // Color picker sync
    const colorPicker = document.getElementById('brand-color');
    const colorCode = document.querySelector('.color-code');
    if (colorPicker && colorCode) {
        colorPicker.addEventListener('change', function() {
            colorCode.value = this.value;
        });
        
        colorCode.addEventListener('change', function() {
            if (/^#[0-9A-F]{6}$/i.test(this.value)) {
                colorPicker.value = this.value;
            }
        });
    }
    
    // User management buttons
    document.querySelectorAll('.btn-icon').forEach(button => {
        button.addEventListener('click', handleUserAction);
    });
    
    // Add new user button
    const addUserBtn = document.querySelector('.btn-add');
    if (addUserBtn) {
        addUserBtn.addEventListener('click', openAddUserModal);
    }
    
    // Backup now button
    const backupBtn = document.querySelector('.backup-actions .btn-primary');
    if (backupBtn) {
        backupBtn.addEventListener('click', performBackup);
    }
    
    // Restore backup button
    const restoreBtn = document.querySelector('.backup-actions .btn-secondary');
    if (restoreBtn) {
        restoreBtn.addEventListener('click', restoreBackup);
    }
    
    // QR code generation
    updateQRCodePreview();
    const qrUrlInput = document.getElementById('qr-base-url');
    if (qrUrlInput) {
        qrUrlInput.addEventListener('input', updateQRCodePreview);
    }
    
    // Download QR codes button
    const downloadQRBtn = document.querySelector('.qr-preview .btn-primary');
    if (downloadQRBtn) {
        downloadQRBtn.addEventListener('click', downloadAllQRCodes);
    }
}

// Save all settings
async function saveAllSettings() {
    const settings = collectAllSettings();
    
    try {
        const response = await fetch('/api/settings/save', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(settings)
        });
        
        if (response.ok) {
            showNotification('Settings saved successfully!', 'success');
            // Save to localStorage as backup
            localStorage.setItem('restaurantSettings', JSON.stringify(settings));
        } else {
            showNotification('Failed to save settings', 'error');
        }
    } catch (error) {
        console.error('Error saving settings:', error);
        showNotification('Error saving settings', 'error');
        // Save to localStorage as fallback
        localStorage.setItem('restaurantSettings', JSON.stringify(settings));
        showNotification('Settings saved locally', 'warning');
    }
}

// Collect all settings from the form
function collectAllSettings() {
    const settings = {
        general: {
            restaurantName: document.getElementById('restaurant-name')?.value,
            phone: document.getElementById('restaurant-phone')?.value,
            email: document.getElementById('restaurant-email')?.value,
            address: document.getElementById('restaurant-address')?.value,
            tin: document.getElementById('restaurant-tin')?.value,
            permit: document.getElementById('restaurant-permit')?.value,
            brandColor: document.getElementById('brand-color')?.value,
            currency: document.getElementById('currency')?.value,
            taxRate: document.getElementById('tax-rate')?.value,
            taxIncluded: document.getElementById('tax-included')?.checked
        },
        operations: {
            businessHours: collectBusinessHours(),
            totalTables: document.getElementById('total-tables')?.value,
            maxCapacity: document.getElementById('max-capacity')?.value,
            reservationDuration: document.getElementById('reservation-duration')?.value,
            autoAcceptOrders: document.getElementById('auto-accept-orders')?.checked,
            kitchenPrinter: document.getElementById('kitchen-printer')?.checked,
            orderPrefix: document.getElementById('order-prefix')?.value
        },
        payment: {
            acceptedMethods: collectPaymentMethods(),
            serviceCharge: document.getElementById('service-charge')?.value,
            minOrder: document.getElementById('min-order')?.value
        },
        notifications: {
            newOrderNotifications: document.querySelector('#notifications input[type="checkbox"]:nth-child(1)')?.checked,
            orderCancellationAlerts: document.querySelector('#notifications input[type="checkbox"]:nth-child(2)')?.checked,
            soundAlerts: document.querySelector('#notifications input[type="checkbox"]:nth-child(3)')?.checked,
            adminEmail: document.getElementById('admin-email')?.value
        },
        database: {
            autoBackup: document.querySelector('#database input[type="checkbox"]')?.checked,
            backupFrequency: document.getElementById('backup-frequency')?.value,
            backupTime: document.getElementById('backup-time')?.value
        },
        security: {
            strongPasswords: document.querySelector('#security input[type="checkbox"]:nth-child(1)')?.checked,
            forcePasswordChange: document.querySelector('#security input[type="checkbox"]:nth-child(2)')?.checked,
            sessionTimeout: document.getElementById('session-timeout')?.value,
            activityLogging: document.querySelector('#security .switch-control:nth-child(3) input')?.checked,
            logRetention: document.getElementById('log-retention')?.value
        },
        qrOrdering: {
            enabled: document.querySelector('#qr-ordering input[type="checkbox"]')?.checked,
            baseUrl: document.getElementById('qr-base-url')?.value,
            allowSpecialRequests: document.querySelector('#qr-ordering .switch-control:nth-child(2) input')?.checked,
            requireCustomerName: document.querySelector('#qr-ordering .switch-control:nth-child(3) input')?.checked,
            showPrepTime: document.querySelector('#qr-ordering .switch-control:nth-child(4) input')?.checked
        }
    };
    
    return settings;
}

// Collect business hours
function collectBusinessHours() {
    const hours = {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    document.querySelectorAll('.day-schedule').forEach((schedule, index) => {
        const checkbox = schedule.querySelector('input[type="checkbox"]');
        const timeInputs = schedule.querySelectorAll('input[type="time"]');
        
        hours[days[index]] = {
            open: checkbox.checked,
            from: timeInputs[0]?.value || '00:00',
            to: timeInputs[1]?.value || '00:00'
        };
    });
    
    return hours;
}

// Collect payment methods
function collectPaymentMethods() {
    const methods = [];
    document.querySelectorAll('.payment-option input[type="checkbox"]:checked').forEach(checkbox => {
        const methodName = checkbox.nextElementSibling.querySelector('span').textContent;
        methods.push(methodName);
    });
    return methods;
}

// Load saved settings
function loadSettings() {
    try {
        const savedSettings = localStorage.getItem('restaurantSettings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            applySettings(settings);
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Apply loaded settings to form
function applySettings(settings) {
    if (!settings) return;
    
    // General settings
    if (settings.general) {
        setValueIfExists('restaurant-name', settings.general.restaurantName);
        setValueIfExists('restaurant-phone', settings.general.phone);
        setValueIfExists('restaurant-email', settings.general.email);
        setValueIfExists('restaurant-address', settings.general.address);
        setValueIfExists('restaurant-tin', settings.general.tin);
        setValueIfExists('restaurant-permit', settings.general.permit);
        setValueIfExists('brand-color', settings.general.brandColor);
        setValueIfExists('currency', settings.general.currency);
        setValueIfExists('tax-rate', settings.general.taxRate);
        setCheckedIfExists('tax-included', settings.general.taxIncluded);
    }
    
    // Add similar blocks for other settings categories...
}

// Helper functions
function setValueIfExists(id, value) {
    const element = document.getElementById(id);
    if (element && value !== undefined) {
        element.value = value;
    }
}

function setCheckedIfExists(id, checked) {
    const element = document.getElementById(id);
    if (element && checked !== undefined) {
        element.checked = checked;
    }
}

// Handle user management actions
function handleUserAction(event) {
    const button = event.currentTarget;
    const action = button.title;
    const row = button.closest('tr');
    const username = row.querySelector('.user-cell span').textContent;
    
    switch(action) {
        case 'Edit':
            editUser(username);
            break;
        case 'Reset Password':
            resetPassword(username);
            break;
        case 'Deactivate':
            deactivateUser(username);
            break;
        case 'Activate':
            activateUser(username);
            break;
    }
}

// User management functions
function editUser(username) {
    // In a real application, this would open a modal or form
    console.log('Editing user:', username);
    showNotification(`Edit user: ${username}`, 'info');
}

function resetPassword(username) {
    if (confirm(`Reset password for ${username}?`)) {
        // API call to reset password
        showNotification(`Password reset link sent to ${username}`, 'success');
    }
}

function deactivateUser(username) {
    if (confirm(`Deactivate user ${username}?`)) {
        // API call to deactivate user
        showNotification(`User ${username} deactivated`, 'warning');
    }
}

function activateUser(username) {
    // API call to activate user
    showNotification(`User ${username} activated`, 'success');
}

function openAddUserModal() {
    // In a real application, this would open a modal
    console.log('Opening add user modal');
    showNotification('Add user feature coming soon', 'info');
}

// Backup functions
async function performBackup() {
    showNotification('Starting backup...', 'info');
    
    try {
        const response = await fetch('/api/database/backup', {
            method: 'POST'
        });
        
        if (response.ok) {
            const result = await response.json();
            showNotification('Backup completed successfully!', 'success');
        } else {
            showNotification('Backup failed', 'error');
        }
    } catch (error) {
        console.error('Backup error:', error);
        showNotification('Backup failed', 'error');
    }
}

function restoreBackup() {
    if (confirm('This will restore the database from the last backup. Current data will be lost. Continue?')) {
        // In a real application, this would handle file upload and restoration
        showNotification('Restore feature coming soon', 'info');
    }
}

// Reset database function (called from HTML)
async function resetDatabase() {
    try {
        const response = await fetch('/api/reset-sales', {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Sales data has been reset', 'success');
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } else {
            showNotification('Failed to reset data', 'error');
        }
    } catch (error) {
        console.error('Reset error:', error);
        showNotification('Error resetting data', 'error');
    }
}

// QR Code functions
function updateQRCodePreview() {
    const baseUrl = document.getElementById('qr-base-url')?.value;
    if (!baseUrl) return;
    
    const qrImage = document.querySelector('.qr-code-display img');
    if (qrImage) {
        const qrData = encodeURIComponent(`${baseUrl}?table=1`);
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrData}`;
    }
}

function downloadAllQRCodes() {
    const baseUrl = document.getElementById('qr-base-url')?.value;
    const totalTables = parseInt(document.getElementById('total-tables')?.value) || 12;
    
    showNotification(`Generating QR codes for ${totalTables} tables...`, 'info');
    
    // In a real application, this would generate and download a ZIP file
    // For now, we'll just show a message
    setTimeout(() => {
        showNotification('QR codes downloaded successfully!', 'success');
    }, 2000);
}

// Notification system
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
        <button class="close-notification">&times;</button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${getNotificationColor(type)};
        color: white;
        border-radius: 5px;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Close button
    notification.querySelector('.close-notification').addEventListener('click', () => {
        notification.remove();
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Helper functions for notifications
function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'times-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function getNotificationColor(type) {
    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        warning: '#FF9800',
        info: '#2196F3'
    };
    return colors[type] || '#2196F3';
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .close-notification {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        margin-left: 10px;
        line-height: 1;
    }
`;
document.head.appendChild(style);