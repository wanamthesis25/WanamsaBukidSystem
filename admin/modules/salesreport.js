document.addEventListener('DOMContentLoaded', function() {
    const ctx = document.getElementById('salesChart').getContext('2d');
    
    let salesChart;
    
    // Initialize chart with empty data
    function initializeChart() {
        salesChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Sales (₱)',
                    data: [],
                    backgroundColor: 'rgba(241, 31, 31, 0.5)',
                    borderColor: 'rgba(241, 31, 31, 1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return `₱${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: function(value) {
                                return '₱' + value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
    
    initializeChart();
    
    // Load real sales data
    async function loadSalesData(period = 'daily') {
        try {
            const response = await fetch(`/api/sales-data?period=${period}`);
            const data = await response.json();
            
            if (response.ok) {
                updateChartWithRealData(period, data.data);
            } else {
                console.error('Failed to load sales data');
                showEmptyChart(period);
            }
        } catch (error) {
            console.error('Error loading sales data:', error);
            showEmptyChart(period);
        }
    }
    
    // Load sales summary
    async function loadSalesSummary() {
        try {
            const response = await fetch('/api/sales-summary');
            const data = await response.json();
            
            if (response.ok) {
                // Update summary cards with REAL data
                document.querySelector('.summary-card:nth-child(1) h4').textContent = `₱${data.todayRevenue.toLocaleString()}`;
                document.querySelector('.summary-card:nth-child(2) h4').textContent = `₱${data.weeklyRevenue.toLocaleString()}`;
                document.querySelector('.summary-card:nth-child(3) h4').textContent = data.ordersToday;
                document.querySelector('.summary-card:nth-child(4) h4').textContent = `₱${Math.round(data.avgOrderValue).toLocaleString()}`;
                
                // Update module header badge
                const badge = document.querySelector('.module-header .badge');
                if (badge) {
                    badge.textContent = `Today: ₱${data.todayRevenue.toLocaleString()}`;
                }
            }
        } catch (error) {
            console.error('Error loading sales summary:', error);
        }
    }
    
    // Load detailed sales report
    async function loadDetailedSales() {
        try {
            const response = await fetch('/api/detailed-sales');
            const data = await response.json();
            
            if (response.ok && data.sales && data.sales.length > 0) {
                const tbody = document.querySelector('.report-table tbody');
                tbody.innerHTML = '';
                
                data.sales.forEach(sale => {
                    const date = new Date(sale.sale_date);
                    const formattedDate = date.toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                    });
                    
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${formattedDate}</td>
                        <td>₱${parseFloat(sale.total_sales).toLocaleString()}</td>
                        <td>${sale.order_count}</td>
                        <td>₱${Math.round(sale.avg_order).toLocaleString()}</td>
                        <td>N/A</td>
                    `;
                    tbody.appendChild(row);
                });
            } else {
                const tbody = document.querySelector('.report-table tbody');
                tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">No sales data available</td></tr>';
            }
        } catch (error) {
            console.error('Error loading detailed sales:', error);
        }
    }
    
    // Update chart with real data
    function updateChartWithRealData(period, data) {
        let labels = [];
        let values = [];
        
        switch(period) {
            case 'daily':
                // 3-hour intervals
                labels = ['6am', '9am', '12pm', '3pm', '6pm', '9pm'];
                values = [0, 0, 0, 0, 0, 0];
                
                data.forEach(item => {
                    const hour = item.hour;
                    if (hour >= 6 && hour < 9) values[0] += parseFloat(item.total || 0);
                    else if (hour >= 9 && hour < 12) values[1] += parseFloat(item.total || 0);
                    else if (hour >= 12 && hour < 15) values[2] += parseFloat(item.total || 0);
                    else if (hour >= 15 && hour < 18) values[3] += parseFloat(item.total || 0);
                    else if (hour >= 18 && hour < 21) values[4] += parseFloat(item.total || 0);
                    else if (hour >= 21) values[5] += parseFloat(item.total || 0);
                });
                
                salesChart.type = 'bar';
                salesChart.data.datasets[0].label = 'Hourly Sales (₱)';
                break;
                
            case 'weekly':
                // Daily data
                labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                values = [0, 0, 0, 0, 0, 0, 0];
                
                data.forEach(item => {
                    const dayIndex = item.day_num - 1;
                    if (dayIndex >= 0 && dayIndex < 7) {
                        values[dayIndex] = parseFloat(item.total || 0);
                    }
                });
                
                salesChart.type = 'line';
                salesChart.data.datasets[0].label = 'Daily Sales (₱)';
                break;
                
            case 'monthly':
                // Weekly data
                const weeksInMonth = Math.ceil(new Date().getDate() / 7);
                labels = [];
                values = [];
                
                for (let i = 1; i <= weeksInMonth; i++) {
                    labels.push(`Week ${i}`);
                    values.push(0);
                }
                
                data.forEach(item => {
                    const weekIndex = item.week_num - 1;
                    if (weekIndex >= 0 && weekIndex < values.length) {
                        values[weekIndex] = parseFloat(item.total || 0);
                    }
                });
                
                salesChart.type = 'line';
                salesChart.data.datasets[0].label = 'Weekly Sales (₱)';
                break;
                
            case 'yearly':
                // Monthly data
                labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                values = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
                
                data.forEach(item => {
                    const monthIndex = item.month_num - 1;
                    if (monthIndex >= 0 && monthIndex < 12) {
                        values[monthIndex] = parseFloat(item.total || 0);
                    }
                });
                
                salesChart.type = 'line';
                salesChart.data.datasets[0].label = 'Monthly Sales (₱)';
                break;
                
            case 'summary':
                // Show summary - same as daily
                labels = ['6am', '9am', '12pm', '3pm', '6pm', '9pm'];
                values = [0, 0, 0, 0, 0, 0];
                
                data.forEach(item => {
                    const hour = item.hour;
                    if (hour >= 6 && hour < 9) values[0] += parseFloat(item.total || 0);
                    else if (hour >= 9 && hour < 12) values[1] += parseFloat(item.total || 0);
                    else if (hour >= 12 && hour < 15) values[2] += parseFloat(item.total || 0);
                    else if (hour >= 15 && hour < 18) values[3] += parseFloat(item.total || 0);
                    else if (hour >= 18 && hour < 21) values[4] += parseFloat(item.total || 0);
                    else if (hour >= 21) values[5] += parseFloat(item.total || 0);
                });
                
                salesChart.type = 'bar';
                salesChart.data.datasets[0].label = 'Today\'s Sales (₱)';
                break;
        }
        
        salesChart.data.labels = labels;
        salesChart.data.datasets[0].data = values;
        salesChart.data.datasets[0].backgroundColor = 'rgba(241, 31, 31, 0.5)';
        salesChart.data.datasets[0].borderColor = 'rgba(241, 31, 31, 1)';
        salesChart.data.datasets[0].borderWidth = 2;
        salesChart.data.datasets[0].fill = period !== 'daily' && period !== 'summary';
        salesChart.update();
    }
    
    // Show empty chart
    function showEmptyChart(period) {
        let labels, values;
        
        switch(period) {
            case 'daily':
            case 'summary':
                labels = ['6am', '9am', '12pm', '3pm', '6pm', '9pm'];
                salesChart.type = 'bar';
                break;
            case 'weekly':
                labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                salesChart.type = 'line';
                break;
            case 'monthly':
                labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
                salesChart.type = 'line';
                break;
            case 'yearly':
                labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                salesChart.type = 'line';
                break;
        }
        
        values = new Array(labels.length).fill(0);
        
        salesChart.data.labels = labels;
        salesChart.data.datasets[0].data = values;
        salesChart.data.datasets[0].backgroundColor = 'rgba(241, 31, 31, 0.5)';
        salesChart.data.datasets[0].borderColor = 'rgba(241, 31, 31, 1)';
        salesChart.update();
    }
    
    // Tab switching functionality
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            tabButtons.forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            this.classList.add('active');
            
            // Update chart based on selected period
            const period = this.getAttribute('data-period');
            loadSalesData(period);
        });
    });
    
    // Apply date filter
    const applyFilterBtn = document.querySelector('.date-range-selector .btn-export');
    if (applyFilterBtn) {
        applyFilterBtn.addEventListener('click', function() {
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            alert(`Filter applied for dates: ${startDate} to ${endDate}\n\nNote: Date filtering will be implemented in future update.`);
        });
    }
    
    // Export and print buttons
    const exportBtn = document.querySelectorAll('.btn-export')[1]; // Second export button
    if (exportBtn) {
        exportBtn.addEventListener('click', function() {
            alert('Exporting sales report as CSV...\n\nThis feature will be implemented in future update.');
        });
    }
    
    const printBtn = document.querySelector('.btn-print');
    if (printBtn) {
        printBtn.addEventListener('click', function() {
            window.print();
        });
    }
    
    // Initial load - load REAL data from database
    loadSalesData('daily');
    loadSalesSummary();
    loadDetailedSales();
    
    // Auto-refresh every 30 seconds to get latest data
    setInterval(() => {
        const activeTab = document.querySelector('.tab-btn.active');
        const period = activeTab ? activeTab.getAttribute('data-period') : 'daily';
        loadSalesData(period);
        loadSalesSummary();
        loadDetailedSales();
    }, 30000);
});

async function loadOrderingTransactions() {
    try {
        const response = await fetch('/api/session-history?date=' + new Date().toISOString().split('T')[0]);
        const data = await response.json();
        
        if (response.ok && data.sessions) {
            // Process ordering transactions for sales report
            const orderingTransactions = data.sessions.flatMap(session => 
                session.orders.map(order => ({
                    type: 'ordering',
                    table_number: session.table_number,
                    session_id: session.session_id,
                    total_amount: order.total_amount,
                    items: order.items,
                    created_at: order.created_at,
                    order_type: order.order_type
                }))
            );
            
            // You can now use orderingTransactions in your sales report
            console.log('Ordering transactions:', orderingTransactions);
        }
    } catch (error) {
        console.error('Error loading ordering transactions:', error);
    }
}

