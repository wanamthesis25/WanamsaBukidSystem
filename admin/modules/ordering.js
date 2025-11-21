let timerInterval;
let minutes = 60;
let seconds = 0;
let isPaused = false;
let currentSessionId = null;
let currentTableNumber = null;
let sessionEndTime = null;

const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const customerMinutes = document.getElementById('customer-minutes');
const customerSeconds = document.getElementById('customer-seconds');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const generateBtn = document.getElementById('generateBtn');
const qrDiv = document.getElementById('qrcode');

// Get the network IP for QR codes
async function getNetworkIP() {
    try {
        const response = await fetch('/api/network-info');
        if (response.ok) {
            const data = await response.json();
            return data.fullUrl;
        }
    } catch (error) {
        console.error('Failed to get network IP:', error);
    }
    return window.location.origin;
}

// Generate QR Code visually
async function generateQRCode(text) {
    console.log('📱 Generating QR code for:', text);
    qrDiv.innerHTML = '<div style="padding:20px;text-align:center;color:#666;">Generating...</div>';
    
    if (typeof QRCode !== 'undefined') {
        try {
            qrDiv.innerHTML = '';
            new QRCode(qrDiv, {
                text: text,
                width: 200,
                height: 200,
                colorDark: "#f11f1f",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
            return true;
        } catch (error) {
            console.error('QRCode library error:', error);
        }
    }
    
    // Fallback to Google Charts API
    const img = document.createElement('img');
    img.src = `https://chart.googleapis.com/chart?chs=200x200&cht=qr&chl=${encodeURIComponent(text)}&choe=UTF-8`;
    img.alt = `QR Code for Table ${currentTableNumber}`;
    img.style.cssText = 'width:200px;height:200px;border-radius:10px;border:2px solid #f11f1f';
    qrDiv.innerHTML = '';
    qrDiv.appendChild(img);
}


function showQRCodeFallback(url) {
    qrDiv.innerHTML = `
        <div class="css-qr-code" style="
            width: 200px; 
            height: 200px; 
            background: white;
            border: 3px solid #f11f1f;
            border-radius: 15px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 15px;
            text-align: center;
        ">
            <div style="font-size: 18px; font-weight: bold; color: #f11f1f; margin-bottom: 10px;">
                📱 SCAN ME
            </div>
            <div style="font-size: 14px; font-weight: bold; color: #333; margin-bottom: 5px;">
                Table #${currentTableNumber}
            </div>
            <div style="font-size: 10px; color: #666; word-break: break-all; line-height: 1.2;">
                ${url}
            </div>
            <div style="
                position: absolute;
                bottom: 10px;
                font-size: 10px;
                color: #f11f1f;
                background: white;
                padding: 2px 8px;
                border-radius: 10px;
                border: 1px solid #f11f1f;
            ">WANAM SA BUKID</div>
        </div>
    `;
}

// Create session and generate QR code
async function createSessionAndQR() {
    if (!currentTableNumber) {
        alert('Please select a table first!');
        return;
    }
    
    console.log('Creating session for table:', currentTableNumber);
    qrDiv.innerHTML = '<div style="padding:20px;text-align:center;color:#666;">Creating session...</div>';
    
    try {
        const response = await fetch('/api/order-sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tableNumber: currentTableNumber, durationMinutes: 60 })
        });
        
        if (!response.ok) throw new Error('Failed to create session');
        
        const data = await response.json();
        currentSessionId = data.sessionId;
        sessionEndTime = new Date(data.endTime);
        
        console.log('✅ Session created:', currentSessionId);
        
        // Get network IP for QR code URL
        const networkUrl = await getNetworkIP();
        const qrUrl = `${networkUrl}/order/session/${currentSessionId}`;
        
        console.log('📱 QR URL:', qrUrl);
        
        setTimeout(() => generateQRCode(qrUrl), 100);
        updateQRInfo();
        startTimer();
        
        if (pauseBtn) pauseBtn.disabled = false;
        if (stopBtn) stopBtn.disabled = false;
        
        alert(`✅ QR Code generated for Table #${currentTableNumber}!\n\nPhones on the same WiFi network can now scan to order.`);
        
    } catch (error) {
        console.error('Error creating session:', error);
        qrDiv.innerHTML = '<div style="padding:20px;text-align:center;color:red;">Failed to create session.</div>';
    }
}

// Update QR info display
function updateQRInfo() {
    const h4 = document.querySelector('.qr-info h4');
    const p = document.querySelector('.qr-info p');
    if (h4) h4.textContent = `Table #${currentTableNumber}`;
    if (p) p.textContent = `Session: ${currentSessionId}`;
}

// Timer functions
function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    updateTimerFromSession();
    timerInterval = setInterval(() => {
        if (!isPaused) {
            updateTimerFromSession();
            if (minutes <= 0 && seconds <= 0) {
                clearInterval(timerInterval);
                alert('Session expired!');
            }
        }
    }, 1000);
}

function updateTimerFromSession() {
    if (!sessionEndTime) return;
    const remaining = Math.max(0, Math.floor((sessionEndTime - new Date()) / 1000));
    minutes = Math.floor(remaining / 60);
    seconds = remaining % 60;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const minStr = minutes.toString().padStart(2, '0');
    const secStr = seconds.toString().padStart(2, '0');
    if (minutesDisplay) minutesDisplay.textContent = minStr;
    if (secondsDisplay) secondsDisplay.textContent = secStr;
    if (customerMinutes) customerMinutes.textContent = minStr;
    if (customerSeconds) customerSeconds.textContent = secStr;
}

// Stop QR Code - Ends session immediately
async function stopQRCode() {
    if (!currentSessionId) { alert('No active session!'); return; }
    
    if (confirm('Stop this session? Customers will no longer be able to order.')) {
        try {
            await fetch(`/api/order-sessions/${currentSessionId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'stop' })
            });
            
            if (timerInterval) clearInterval(timerInterval);
            minutes = 0; seconds = 0;
            updateTimerDisplay();
            
            if (pauseBtn) pauseBtn.disabled = true;
            if (stopBtn) stopBtn.disabled = true;
            
            qrDiv.innerHTML = `
                <div style="padding:40px 20px;text-align:center;color:#666;background:#f9f9f9;border-radius:10px;border:2px solid #f11f1f;">
                    <i class="fas fa-stop-circle" style="font-size:48px;color:#f11f1f;margin-bottom:15px;"></i>
                    <div style="font-size:16px;font-weight:bold;color:#f11f1f;">QR Code Stopped</div>
                    <div style="font-size:14px;color:#999;">Session ended</div>
                </div>
            `;
            
            alert('✅ Session stopped!');
        } catch (error) {
            console.error('Error stopping session:', error);
            alert('Failed to stop session.');
        }
    }
}

async function togglePause() {
    if (!currentSessionId) { alert('No active session!'); return; }
    
    isPaused = !isPaused;
    
    try {
        await fetch(`/api/order-sessions/${currentSessionId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: isPaused ? 'pause' : 'resume' })
        });
        
        if (pauseBtn) {
            pauseBtn.innerHTML = isPaused ? '<i class="fas fa-play"></i> Resume' : '<i class="fas fa-pause"></i> Pause';
            pauseBtn.classList.toggle('btn-resume', isPaused);
            pauseBtn.classList.toggle('btn-pause', !isPaused);
        }
    } catch (error) {
        console.error('Error toggling pause:', error);
        isPaused = !isPaused;
        alert('Failed to update pause status.');
    }
}

function setupTableSelection() {
    const tables = document.querySelectorAll('.table');
    tables.forEach(table => {
        table.addEventListener('click', function() {
            const tableNum = this.getAttribute('data-table');
            tables.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentTableNumber = tableNum;
            
            const h4 = document.querySelector('.qr-info h4');
            if (h4) h4.textContent = `Table #${tableNum} - Selected`;
            
            qrDiv.innerHTML = `
                <div style="padding:40px 20px;text-align:center;color:#666;background:#f9f9f9;border-radius:10px;border:2px dashed #ddd;">
                    <i class="fas fa-qrcode" style="font-size:48px;color:#ccc;margin-bottom:15px;"></i>
                    <div style="font-size:16px;font-weight:bold;color:#333;">Table #${tableNum} Selected</div>
                    <div style="font-size:14px;color:#999;">Click "Generate New QR Code" to start</div>
                </div>
            `;
        });
    });
}

// Initialize module - IDLE state
function initOrderingModule() {
    console.log('🚀 Initializing ordering module...');
    
    if (!qrDiv) { console.error('QR div not found!'); return; }
    
    qrDiv.innerHTML = `
        <div style="padding:40px 20px;text-align:center;color:#666;background:#f9f9f9;border-radius:10px;border:2px dashed #ddd;">
            <i class="fas fa-hand-pointer" style="font-size:48px;color:#ccc;margin-bottom:15px;"></i>
            <div style="font-size:16px;font-weight:bold;color:#333;">Select a Table</div>
            <div style="font-size:14px;color:#999;">Click on a table to get started</div>
        </div>
    `;
    
    if (pauseBtn) pauseBtn.disabled = true;
    if (stopBtn) stopBtn.disabled = true;
    
    if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
    if (stopBtn) stopBtn.addEventListener('click', stopQRCode);
    if (generateBtn) generateBtn.addEventListener('click', createSessionAndQR);
    
    setupTableSelection();
    console.log('✅ Module ready');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOrderingModule);
} else {
    setTimeout(initOrderingModule, 500);
}