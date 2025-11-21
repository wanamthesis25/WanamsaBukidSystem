// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        // Remove active class from all tabs
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        // Add active class to clicked tab
        tab.classList.add('active');
        
        // Hide all forms
        document.querySelectorAll('.form-container').forEach(form => {
            form.classList.remove('active');
        });
        
        // Show the corresponding form
        const tabName = tab.getAttribute('data-tab');
        document.getElementById(`${tabName}-form`).classList.add('active');
    });
});

// Show notification
function showNotification(message, type) {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = 'notification ' + type;
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 5000);
}

// Test server connection
async function testServerConnection() {
    try {
        const response = await fetch('/api/health');
        if (response.ok) {
            const data = await response.json();
            return data.status === 'OK';
        }
        return false;
    } catch (error) {
        console.error('Server connection test failed:', error);
        return false;
    }
}

// Login form submission
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    // Basic validation
    if (!username || !password) {
        showNotification('Please enter both username and password', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = this.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
    submitBtn.disabled = true;
    
    try {
        // Test server connection first
        const serverConnected = await testServerConnection();
        if (!serverConnected) {
            throw new Error('Cannot connect to server. Please make sure the server is running.');
        }
        
        // Try to connect to the server
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        // Handle response
        let data;
        try {
            data = await response.json();
        } catch (jsonError) {
            console.error('JSON parsing error:', jsonError);
            throw new Error('Server returned an invalid response. Please try again.');
        }
        
        if (response.ok) {
            showNotification('Login successful! Redirecting to dashboard...', 'success');
            // Store user data in session storage
            sessionStorage.setItem('user', JSON.stringify(data.user));
            setTimeout(() => {
                window.location.href = '/admin/dashboard';
            }, 1500);
        } else {
            showNotification(data.message || 'Invalid username or password', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification(error.message || 'Error connecting to server', 'error');
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Signup form submission
document.getElementById('signupForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const username = document.getElementById('signup-username').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm').value;
    const role = document.getElementById('admin-role').value;
    
    // Validation
    if (!username || !password || !confirmPassword || !role) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match. Please try again.', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters long.', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = this.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
    submitBtn.disabled = true;
    
    try {
        // Test server connection first
        const serverConnected = await testServerConnection();
        if (!serverConnected) {
            throw new Error('Cannot connect to server. Please make sure the server is running.');
        }
        
        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password, role })
        });
        
        // Handle response
        let data;
        try {
            data = await response.json();
        } catch (jsonError) {
            console.error('JSON parsing error:', jsonError);
            throw new Error('Server returned an invalid response. Please try again.');
        }
        
        if (response.ok) {
            showNotification(`${role} account for ${username} created successfully!`, 'success');
            this.reset();
            // Switch to login tab
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelector('.tab[data-tab="login"]').classList.add('active');
            document.querySelectorAll('.form-container').forEach(form => form.classList.remove('active'));
            document.getElementById('login-form').classList.add('active');
        } else {
            showNotification(data.message || 'Error creating account', 'error');
        }
    } catch (error) {
        console.error('Signup error:', error);
        showNotification(error.message || 'Error connecting to server', 'error');
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Demo login for testing
document.addEventListener('DOMContentLoaded', function() {
    // Add demo credentials for testing
    const demoLoginBtn = document.createElement('button');
    demoLoginBtn.textContent = 'Use Demo Credentials';
    demoLoginBtn.style.marginTop = '15px';
    demoLoginBtn.style.padding = '10px';
    demoLoginBtn.style.background = '#6c757d';
    demoLoginBtn.style.color = 'white';
    demoLoginBtn.style.border = 'none';
    demoLoginBtn.style.borderRadius = '5px';
    demoLoginBtn.style.cursor = 'pointer';
    demoLoginBtn.style.width = '100%';
    
    demoLoginBtn.addEventListener('click', function() {
        document.getElementById('login-username').value = 'demo';
        document.getElementById('login-password').value = 'demo';
        showNotification('Demo credentials filled. Click Login to continue.', 'success');
    });
    
    document.getElementById('login-form').appendChild(demoLoginBtn);
    
    // Check if we're coming from a redirect with an error
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    if (error) {
        showNotification(error, 'error');
    }
    
    // Test server connection on page load
    testServerConnection().then(connected => {
        if (!connected) {
            showNotification('Server connection failed. Please make sure the server is running.', 'error');
        }
    });
});