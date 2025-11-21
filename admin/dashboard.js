// dashboard.js
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const userData = JSON.parse(sessionStorage.getItem('user'));
    if (!userData) {
        window.location.href = '/admin/';
        return;
    }
    
    // Update user info in the dashboard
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
    
    // Initialize the sales chart
    const salesChart = new Chart(document.getElementById('salesChart'), {
        type: 'bar',
        data: {
            labels: ['6am', '9am', '12pm', '3pm', '6pm', '9pm'],
            datasets: [{
                label: 'Sales (₱)',
                data: [0, 0, 0, 0, 0, 0],
                backgroundColor: 'rgba(241, 31, 31, 0.5)',
                borderColor: 'rgba(241, 31, 31, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₱' + value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
    
    // Load all dashboard data
    loadDashboardStats();
    loadSalesSummary();
    loadChartData('daily', salesChart);
    
    // Tab switching for sales reports
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            tabButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            loadChartData(this.textContent.toLowerCase(), salesChart);
        });
    });
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        loadDashboardStats();
        loadSalesSummary();
        const activeTab = document.querySelector('.tab-btn.active');
        if (activeTab) {
            loadChartData(activeTab.textContent.toLowerCase(), salesChart);
        }
    }, 30000);
});

async function loadDashboardStats() {
    try {
        const response = await fetch('/api/dashboard-stats');
        const data = await response.json();
        
        if (response.ok) {
            // Update revenue
            document.getElementById('today-revenue').textContent = `₱${(data.revenue || 0).toLocaleString()}`;
            
            // Update reservations count
            document.getElementById('today-reservations').textContent = data.reservations || 0;
            
            // Update menu items count
            document.getElementById('menu-items').textContent = data.menuItems || 0;
            
            // Update the badge in the sales module header
            const badge = document.querySelector('.module-header .badge');
            if (badge) {
                badge.textContent = `Today: ₱${(data.revenue || 0).toLocaleString()}`;
            }
            
            console.log('📊 Dashboard updated:', data);
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

async function loadSalesSummary() {
    try {
        const response = await fetch('/api/sales-summary');
        const data = await response.json();
        
        if (response.ok) {
            const summaryItems = document.querySelectorAll('.summary-item h4');
            if (summaryItems.length >= 4) {
                summaryItems[0].textContent = `₱${(data.todayRevenue || 0).toLocaleString()}`;
                summaryItems[1].textContent = `₱${(data.weeklyRevenue || 0).toLocaleString()}`;
                summaryItems[2].textContent = data.ordersToday || 0;
                summaryItems[3].textContent = `₱${Math.round(data.avgOrderValue || 0).toLocaleString()}`;
            }
        }
    } catch (error) {
        console.error('Error loading sales summary:', error);
    }
}

async function loadChartData(period, chart) {
    try {
        const response = await fetch(`/api/sales-data?period=${period}`);
        const result = await response.json();
        
        if (response.ok) {
            let labels = [];
            let data = [];
            
            switch(period) {
                case 'daily':
                    labels = ['6am', '9am', '12pm', '3pm', '6pm', '9pm'];
                    data = [0, 0, 0, 0, 0, 0];
                    if (result.data) {
                        result.data.forEach(item => {
                            const hour = item.hour;
                            if (hour >= 6 && hour < 9) data[0] += item.total;
                            else if (hour >= 9 && hour < 12) data[1] += item.total;
                            else if (hour >= 12 && hour < 15) data[2] += item.total;
                            else if (hour >= 15 && hour < 18) data[3] += item.total;
                            else if (hour >= 18 && hour < 21) data[4] += item.total;
                            else if (hour >= 21) data[5] += item.total;
                        });
                    }
                    break;
                    
                case 'weekly':
                    labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                    data = [0, 0, 0, 0, 0, 0, 0];
                    if (result.data) {
                        result.data.forEach(item => {
                            const dayIndex = item.day_num - 1;
                            if (dayIndex >= 0 && dayIndex < 7) {
                                data[dayIndex] = item.total;
                            }
                        });
                    }
                    break;
                    
                case 'monthly':
                    const weeksInMonth = Math.ceil(new Date().getDate() / 7);
                    labels = [];
                    data = [];
                    for (let i = 1; i <= weeksInMonth; i++) {
                        labels.push(`Week ${i}`);
                        data.push(0);
                    }
                    if (result.data) {
                        result.data.forEach(item => {
                            const weekIndex = item.week_num - 1;
                            if (weekIndex >= 0 && weekIndex < data.length) {
                                data[weekIndex] = item.total;
                            }
                        });
                    }
                    break;
                    
                case 'yearly':
                    labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                    data = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
                    if (result.data) {
                        result.data.forEach(item => {
                            const monthIndex = item.month_num - 1;
                            if (monthIndex >= 0 && monthIndex < 12) {
                                data[monthIndex] = item.total;
                            }
                        });
                    }
                    break;
            }
            
            chart.data.labels = labels;
            chart.data.datasets[0].data = data;
            chart.update();
        }
    } catch (error) {
        console.error('Error loading chart data:', error);
    }
}