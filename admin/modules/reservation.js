// Enhanced reservation.js - Complete Admin Reservation Management
document.addEventListener('DOMContentLoaded', function() {
    // Initialize calendar
    initializeCalendar();
    
    // Load today's reservations
    loadReservations(new Date());
    
    // Set up event listeners
    setupEventListeners();
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        const selectedDate = document.getElementById('calendar-selected-date');
        if (selectedDate) {
            loadReservations(new Date(selectedDate.value || new Date()));
        }
    }, 30000);
});

let currentDate = new Date();
let selectedDate = new Date();
let currentReservations = [];

function setupEventListeners() {
    // Calendar navigation
    document.getElementById('prev-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        updateCalendar();
    });
    
    document.getElementById('next-month').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        updateCalendar();
    });
    
    // New reservation button
    document.getElementById('new-reservation-btn').addEventListener('click', showNewReservationModal);
    
    // Search functionality
    const searchInput = document.querySelector('.search-bar input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filterReservations(e.target.value);
        });
    }
}

function initializeCalendar() {
    updateCalendar();
}

function updateCalendar() {
    const calendarGrid = document.getElementById('calendar-grid');
    calendarGrid.innerHTML = '';
    
    // Update month display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('current-month').textContent = 
        `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    
    // Get first day of month and number of days
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Add day headers
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayNames.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'calendar-day-header';
        dayHeader.textContent = day;
        calendarGrid.appendChild(dayHeader);
    });
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'calendar-day empty';
        calendarGrid.appendChild(emptyDay);
    }
    
    // Add days of the month
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = day;
        
        const dayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        
        // Mark today
        if (dayDate.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }
        
        // Mark selected date
        if (dayDate.toDateString() === selectedDate.toDateString()) {
            dayElement.classList.add('selected');
        }
        
        // Add click handler
        dayElement.addEventListener('click', () => {
            document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
            dayElement.classList.add('selected');
            selectedDate = dayDate;
            loadReservations(dayDate);
        });
        
        calendarGrid.appendChild(dayElement);
        
        // Mark days with reservations (will be updated after loading data)
        checkReservationsForDate(dayDate, dayElement);
    }
}

async function checkReservationsForDate(date, element) {
    try {
        const dateStr = date.toISOString().split('T')[0];
        const response = await fetch(`/api/admin/reservations?date=${dateStr}`);
        const data = await response.json();
        
        if (response.ok && data.reservations.length > 0) {
            element.classList.add('has-reservation');
            element.setAttribute('data-count', data.reservations.length);
        }
    } catch (error) {
        console.error('Error checking reservations:', error);
    }
}

async function loadReservations(date) {
    const dateStr = date.toISOString().split('T')[0];
    
    try {
        const response = await fetch(`/api/admin/reservations?date=${dateStr}`);
        const data = await response.json();
        
        if (response.ok) {
            currentReservations = data.reservations;
            displayReservations(data.reservations);
            updateSelectedDateDisplay(date, data.reservations.length);
        }
    } catch (error) {
        console.error('Error loading reservations:', error);
        showError('Failed to load reservations');
    }
}

function updateSelectedDateDisplay(date, count) {
    const dateStr = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    document.getElementById('selected-date').innerHTML = `
        ${dateStr} 
        <span class="reservation-count">(${count} ${count === 1 ? 'reservation' : 'reservations'})</span>
    `;
}

function displayReservations(reservations) {
    const container = document.getElementById('reservation-items');
    
    if (!reservations || reservations.length === 0) {
        container.innerHTML = '<div class="no-reservations"><i class="fas fa-calendar-times"></i><p>No reservations for this date</p></div>';
        return;
    }
    
    container.innerHTML = reservations.map(reservation => createReservationCard(reservation)).join('');
    
    // Add event listeners to all action buttons
    setupReservationActions();
}

function createReservationCard(reservation) {
    const statusClass = getStatusClass(reservation.status);
    const statusBadge = getStatusBadge(reservation.status);
    const bookingTypeIcon = reservation.booking_type === 'event-hall' ? 'fa-building' : 'fa-utensils';
    const bookingTypeText = reservation.booking_type === 'event-hall' ? 'Event Hall' : 'Dine-In';
    
    // Parse preorder items if they exist
    let preorderHTML = '';
    if (reservation.preorder_items && reservation.preorder_items.length > 0) {
        preorderHTML = `
            <div class="reservation-preorders">
                <h5><i class="fas fa-utensils"></i> Pre-Ordered Items:</h5>
                <ul class="preorder-list">
                    ${reservation.preorder_items.map(item => `
                        <li>${item.item_name} x${item.quantity} - ₱${parseFloat(item.subtotal).toFixed(2)}</li>
                    `).join('')}
                </ul>
            </div>
        `;
    }
    
    // Admin details section
    let adminDetailsHTML = '';
    if (reservation.status === 'approved' && reservation.assigned_table) {
        adminDetailsHTML = `
            <div class="admin-details-section">
                <h5><i class="fas fa-check-circle"></i> Approved Details:</h5>
                <div class="admin-detail-grid">
                    ${reservation.arrival_time ? `<p><strong>Arrival Time:</strong> ${formatTime(reservation.arrival_time)}</p>` : ''}
                    ${reservation.assigned_table ? `<p><strong>Table:</strong> ${reservation.assigned_table}</p>` : ''}
                    ${reservation.counter_payment_amount > 0 ? `<p><strong>Counter Payment:</strong> ₱${parseFloat(reservation.counter_payment_amount).toFixed(2)}</p>` : ''}
                    ${reservation.admin_transaction_number ? `<p><strong>Transaction #:</strong> ${reservation.admin_transaction_number}</p>` : ''}
                    ${reservation.payment_type ? `<p><strong>Payment Method:</strong> ${reservation.payment_type.toUpperCase()}</p>` : ''}
                </div>
                ${reservation.notes ? `<p class="admin-notes"><strong>Notes:</strong> ${reservation.notes}</p>` : ''}
                ${reservation.approved_at ? `<p class="approved-time"><i class="fas fa-clock"></i> Approved: ${new Date(reservation.approved_at).toLocaleString()}</p>` : ''}
            </div>
        `;
    }
    
    return `
        <div class="reservation-item" data-id="${reservation.id}">
            <div class="reservation-header">
                <div class="reservation-id">
                    <i class="fas fa-ticket-alt"></i>
                    <strong>${reservation.booking_id}</strong>
                </div>
                ${statusBadge}
                <div class="reservation-type">
                    <i class="fas ${bookingTypeIcon}"></i>
                    ${bookingTypeText}
                </div>
            </div>
            
            <div class="reservation-customer">
                <h4><i class="fas fa-user"></i> ${reservation.customer_name}</h4>
                <p><i class="fas fa-phone"></i> ${reservation.customer_contact}</p>
                <p><i class="fas fa-envelope"></i> ${reservation.customer_email}</p>
            </div>
            
            <div class="reservation-details">
                <div class="detail-row">
                    <span><i class="fas fa-calendar"></i> Date:</span>
                    <strong>${new Date(reservation.booking_date).toLocaleDateString()}</strong>
                </div>
                <div class="detail-row">
                    <span><i class="fas fa-clock"></i> Time:</span>
                    <strong>${formatTime(reservation.booking_time)}</strong>
                </div>
                ${reservation.end_time ? `
                    <div class="detail-row">
                        <span><i class="fas fa-clock"></i> End Time:</span>
                        <strong>${formatTime(reservation.end_time)}</strong>
                    </div>
                ` : ''}
                <div class="detail-row">
                    <span><i class="fas fa-users"></i> Guests:</span>
                    <strong>${reservation.guest_count} people</strong>
                </div>
                ${reservation.table_preference ? `
                    <div class="detail-row">
                        <span><i class="fas fa-table"></i> Preference:</span>
                        <strong>${reservation.table_preference}</strong>
                    </div>
                ` : ''}
                ${reservation.event_type ? `
                    <div class="detail-row">
                        <span><i class="fas fa-star"></i> Event Type:</span>
                        <strong>${reservation.event_type}</strong>
                    </div>
                ` : ''}
            </div>
            
            ${preorderHTML}
            ${adminDetailsHTML}
            
            ${reservation.special_requests ? `
                <div class="special-requests">
                    <h5><i class="fas fa-comment"></i> Special Requests:</h5>
                    <p>${reservation.special_requests}</p>
                </div>
            ` : ''}
            
            <div class="reservation-payment">
                <div class="payment-summary">
                    <div><strong>Total:</strong> ₱${parseFloat(reservation.total_amount).toFixed(2)}</div>
                    <div><strong>Downpayment:</strong> ₱${parseFloat(reservation.downpayment_amount).toFixed(2)}</div>
                    <div><strong>Remaining:</strong> ₱${parseFloat(reservation.remaining_amount).toFixed(2)}</div>
                </div>
                <div class="payment-method">
                    <i class="fas fa-credit-card"></i> ${reservation.payment_method.toUpperCase()}
                </div>
            </div>
            
            <div class="reservation-actions">
                ${reservation.status === 'pending' ? `
                    <button class="btn btn-approve" onclick="approveReservation(${reservation.id})">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button class="btn btn-reject" onclick="rejectReservation(${reservation.id})">
                        <i class="fas fa-times"></i> Reject
                    </button>
                ` : ''}
                ${reservation.status === 'approved' ? `
                    <button class="btn btn-edit" onclick="editReservationDetails(${reservation.id})">
                        <i class="fas fa-edit"></i> Edit Details
                    </button>
                    <button class="btn btn-complete" onclick="completeReservation(${reservation.id})">
                        <i class="fas fa-check-circle"></i> Mark Complete
                    </button>
                ` : ''}
                <button class="btn btn-info" onclick="viewReservationFull(${reservation.id})">
                    <i class="fas fa-eye"></i> View Full Details
                </button>
                <button class="btn btn-modify" onclick="modifyBookingInfo(${reservation.id})">
                    <i class="fas fa-edit"></i> Modify Booking
                </button>
            </div>
            
            <div class="reservation-timestamp">
                <small><i class="fas fa-calendar-plus"></i> Booked: ${new Date(reservation.created_at).toLocaleString()}</small>
            </div>
        </div>
    `;
}

function setupReservationActions() {
    // Actions are handled by onclick attributes in the HTML
    // This function can be used for additional setup if needed
}

// Approve Reservation
async function approveReservation(id) {
    if (!confirm('Are you sure you want to approve this reservation?')) return;
    
    const adminData = JSON.parse(sessionStorage.getItem('user'));
    
    try {
        const response = await fetch(`/api/admin/reservations/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'approved', adminId: adminData.id })
        });
        
        if (response.ok) {
            showSuccess('Reservation approved successfully');
            loadReservations(selectedDate);
            // Open modal to add admin details
            setTimeout(() => editReservationDetails(id), 500);
        } else {
            showError('Failed to approve reservation');
        }
    } catch (error) {
        console.error('Error approving reservation:', error);
        showError('Failed to approve reservation');
    }
}

// Reject Reservation
async function rejectReservation(id) {
    const reason = prompt('Please enter reason for rejection:');
    if (!reason) return;
    
    const adminData = JSON.parse(sessionStorage.getItem('user'));
    
    try {
        const response = await fetch(`/api/admin/reservations/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'rejected', adminId: adminData.id })
        });
        
        if (response.ok) {
            showSuccess('Reservation rejected');
            loadReservations(selectedDate);
        } else {
            showError('Failed to reject reservation');
        }
    } catch (error) {
        console.error('Error rejecting reservation:', error);
        showError('Failed to reject reservation');
    }
}

// Edit Reservation Details (Admin)
function editReservationDetails(id) {
    const reservation = currentReservations.find(r => r.id === id);
    if (!reservation) return;
    
    const modal = createEditDetailsModal(reservation);
    document.body.appendChild(modal);
}

function createEditDetailsModal(reservation) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal large">
            <div class="modal-header">
                <h3><i class="fas fa-edit"></i> Edit Reservation Details - ${reservation.booking_id}</h3>
                <button class="close-modal" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <form id="edit-details-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="arrival-time">Required Arrival Time</label>
                            <input type="time" id="arrival-time" value="${reservation.arrival_time || ''}">
                        </div>
                        
                        <div class="form-group">
                            <label for="assigned-table">Assigned Table</label>
                            <select id="assigned-table">
                                <option value="">Select Table</option>
                                ${generateTableOptions(reservation.assigned_table)}
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="counter-payment">Counter Payment Amount</label>
                            <input type="number" id="counter-payment" step="0.01" min="0" 
                                   value="${reservation.counter_payment_amount || 0}"
                                   placeholder="Remaining amount to pay at counter">
                        </div>
                        
                        <div class="form-group">
                            <label for="transaction-number">Transaction Number</label>
                            <input type="text" id="transaction-number" 
                                   value="${reservation.admin_transaction_number || ''}"
                                   placeholder="Payment reference number">
                        </div>
                        
                        <div class="form-group">
                            <label for="payment-type">Payment Method</label>
                            <select id="payment-type">
                                <option value="gcash" ${reservation.payment_type === 'gcash' ? 'selected' : ''}>GCash</option>
                                <option value="paymaya" ${reservation.payment_type === 'paymaya' ? 'selected' : ''}>PayMaya</option>
                                <option value="bank" ${reservation.payment_type === 'bank' ? 'selected' : ''}>Bank Transfer</option>
                                <option value="cash" ${reservation.payment_type === 'cash' ? 'selected' : ''}>Cash</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="admin-notes">Admin Notes</label>
                        <textarea id="admin-notes" rows="3">${reservation.notes || ''}</textarea>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button class="btn btn-cancel" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
                <button class="btn btn-confirm" onclick="saveReservationDetails(${reservation.id})">
                    <i class="fas fa-save"></i> Save Details
                </button>
            </div>
        </div>
    `;
    return modal;
}

function generateTableOptions(selectedTable) {
    const tables = [
        '01', '02', '03', '04', '05', '06', '07', '08', '09', '10',
        'Outdoor 1', 'Outdoor 2', 'Outdoor 3', 'Private Room'
    ];
    
    return tables.map(table => 
        `<option value="${table}" ${table === selectedTable ? 'selected' : ''}>${table}</option>`
    ).join('');
}

async function saveReservationDetails(id) {
    const adminData = JSON.parse(sessionStorage.getItem('user'));
    
    const details = {
        arrivalTime: document.getElementById('arrival-time').value,
        assignedTable: document.getElementById('assigned-table').value,
        counterPaymentAmount: document.getElementById('counter-payment').value || 0,
        transactionNumber: document.getElementById('transaction-number').value,
        paymentType: document.getElementById('payment-type').value,
        notes: document.getElementById('admin-notes').value,
        adminId: adminData.id
    };
    
    try {
        const response = await fetch(`/api/admin/reservations/${id}/details`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(details)
        });
        
        if (response.ok) {
            showSuccess('Reservation details updated successfully');
            document.querySelector('.modal-overlay').remove();
            loadReservations(selectedDate);
        } else {
            showError('Failed to update reservation details');
        }
    } catch (error) {
        console.error('Error updating details:', error);
        showError('Failed to update reservation details');
    }
}

// Modify Booking Information
function modifyBookingInfo(id) {
    const reservation = currentReservations.find(r => r.id === id);
    if (!reservation) return;
    
    const modal = createModifyBookingModal(reservation);
    document.body.appendChild(modal);
}

function createModifyBookingModal(reservation) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal large">
            <div class="modal-header">
                <h3><i class="fas fa-edit"></i> Modify Booking Information - ${reservation.booking_id}</h3>
                <button class="close-modal" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <form id="modify-booking-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="mod-booking-date">Booking Date</label>
                            <input type="date" id="mod-booking-date" value="${reservation.booking_date}" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="mod-booking-time">Booking Time</label>
                            <input type="time" id="mod-booking-time" value="${reservation.booking_time}" required>
                        </div>
                        
                        ${reservation.booking_type === 'event-hall' ? `
                            <div class="form-group">
                                <label for="mod-end-time">End Time</label>
                                <input type="time" id="mod-end-time" value="${reservation.end_time || ''}">
                            </div>
                        ` : ''}
                        
                        <div class="form-group">
                            <label for="mod-guest-count">Number of Guests</label>
                            <input type="number" id="mod-guest-count" value="${reservation.guest_count}" min="1" required>
                        </div>
                        
                        ${reservation.booking_type === 'dine-in' ? `
                            <div class="form-group">
                                <label for="mod-table-pref">Table Preference</label>
                                <select id="mod-table-pref">
                                    <option value="Indoor" ${reservation.table_preference === 'Indoor' ? 'selected' : ''}>Indoor</option>
                                    <option value="Outdoor" ${reservation.table_preference === 'Outdoor' ? 'selected' : ''}>Outdoor</option>
                                    <option value="Private Room" ${reservation.table_preference === 'Private Room' ? 'selected' : ''}>Private Room</option>
                                </select>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="form-group">
                        <label for="mod-special-requests">Special Requests</label>
                        <textarea id="mod-special-requests" rows="3">${reservation.special_requests || ''}</textarea>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button class="btn btn-cancel" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
                <button class="btn btn-confirm" onclick="saveBookingModifications(${reservation.id})">
                    <i class="fas fa-save"></i> Save Changes
                </button>
            </div>
        </div>
    `;
    return modal;
}

async function saveBookingModifications(id) {
    const adminData = JSON.parse(sessionStorage.getItem('user'));
    
    const modifications = {
        bookingDate: document.getElementById('mod-booking-date').value,
        bookingTime: document.getElementById('mod-booking-time').value,
        endTime: document.getElementById('mod-end-time')?.value || null,
        guestCount: document.getElementById('mod-guest-count').value,
        tablePreference: document.getElementById('mod-table-pref')?.value || null,
        specialRequests: document.getElementById('mod-special-requests').value,
        adminId: adminData.id
    };
    
    try {
        const response = await fetch(`/api/admin/reservations/${id}/booking-info`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(modifications)
        });
        
        if (response.ok) {
            showSuccess('Booking information updated successfully');
            document.querySelector('.modal-overlay').remove();
            loadReservations(selectedDate);
        } else {
            showError('Failed to update booking information');
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        showError('Failed to update booking information');
    }
}

// Complete Reservation
async function completeReservation(id) {
    if (!confirm('Mark this reservation as completed?')) return;
    
    const adminData = JSON.parse(sessionStorage.getItem('user'));
    
    try {
        const response = await fetch(`/api/admin/reservations/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'completed', adminId: adminData.id })
        });
        
        if (response.ok) {
            showSuccess('Reservation marked as completed');
            loadReservations(selectedDate);
        } else {
            showError('Failed to complete reservation');
        }
    } catch (error) {
        console.error('Error completing reservation:', error);
        showError('Failed to complete reservation');
    }
}

// View Full Reservation Details
function viewReservationFull(id) {
    const reservation = currentReservations.find(r => r.id === id);
    if (!reservation) return;
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal large">
            <div class="modal-header">
                <h3><i class="fas fa-file-alt"></i> Full Reservation Details</h3>
                <button class="close-modal" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body">
                ${createReservationCard(reservation)}
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" onclick="window.print()">
                    <i class="fas fa-print"></i> Print
                </button>
                <button class="btn btn-cancel" onclick="this.closest('.modal-overlay').remove()">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Filter Reservations
function filterReservations(searchTerm) {
    const filteredReservations = currentReservations.filter(reservation => {
        const searchLower = searchTerm.toLowerCase();
        return (
            reservation.booking_id.toLowerCase().includes(searchLower) ||
            reservation.customer_name.toLowerCase().includes(searchLower) ||
            reservation.customer_contact.includes(searchTerm) ||
            reservation.customer_email.toLowerCase().includes(searchLower)
        );
    });
    
    displayReservations(filteredReservations);
}

// Utility Functions
function getStatusClass(status) {
    const statusMap = {
        'pending': 'warning',
        'approved': 'success',
        'rejected': 'danger',
        'completed': 'info',
        'cancelled': 'secondary'
    };
    return statusMap[status] || 'default';
}

function getStatusBadge(status) {
    const badgeMap = {
        'pending': '<span class="status-badge badge-warning"><i class="fas fa-clock"></i> Pending</span>',
        'approved': '<span class="status-badge badge-success"><i class="fas fa-check"></i> Approved</span>',
        'rejected': '<span class="status-badge badge-danger"><i class="fas fa-times"></i> Rejected</span>',
        'completed': '<span class="status-badge badge-info"><i class="fas fa-check-circle"></i> Completed</span>',
        'cancelled': '<span class="status-badge badge-secondary"><i class="fas fa-ban"></i> Cancelled</span>'
    };
    return badgeMap[status] || '';
}

function formatTime(timeString) {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'error');
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showNewReservationModal() {
    alert('New reservation feature - redirect to walk-in booking form');
}