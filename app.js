/**
 * SecureBank Management System - Frontend JavaScript
 * Complete banking application with customer and admin features
 * Author: Bank Development Team
 * Version: 1.0.0
 */

// ==================== GLOBAL VARIABLES ====================
let currentUser = null;
let currentTransactionType = null;
const API_BASE = 'http://localhost:8080';

// ==================== UTILITY FUNCTIONS ====================

/**
 * Display alert messages to users
 * @param {string} elementId - ID of element to show alert in
 * @param {string} message - Message to display
 * @param {string} type - Type of alert (success/error)
 */
function showAlert(elementId, message, type = 'error') {
    const alertElement = document.getElementById(elementId);
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    alertElement.innerHTML = `<div class="alert ${alertClass}"><i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${message}</div>`;
    
    // Auto-hide alert after 5 seconds
    setTimeout(() => {
        alertElement.innerHTML = '';
    }, 5000);
}

/**
 * Switch between different panels/views
 * @param {string} panelId - ID of panel to show
 */
function showPanel(panelId) {
    // Hide all panels
    document.querySelectorAll('.panel').forEach(panel => {
        panel.classList.remove('active');
    });
    
    // Show requested panel
    document.getElementById(panelId).classList.add('active');
    
    // Reset forms when switching panels
    if (panelId === 'loginPanel') {
        document.getElementById('loginForm').reset();
    } else if (panelId === 'signupPanel') {
        document.getElementById('signupForm').reset();
    }
}

/**
 * Format currency for display
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

/**
 * Show loading state on button
 * @param {HTMLElement} button - Button element
 * @param {boolean} loading - Whether to show loading state
 */
function setButtonLoading(button, loading) {
    if (loading) {
        button.disabled = true;
        button.innerHTML = '<span class="loading"></span> Processing...';
    } else {
        button.disabled = false;
        // Restore original button text
        button.innerHTML = button.getAttribute('data-original-text') || 'Submit';
    }
}

// ==================== API COMMUNICATION ====================

/**
 * Generic API call function with error handling
 * @param {string} endpoint - API endpoint
 * @param {string} method - HTTP method
 * @param {Object} data - Request data
 * @returns {Promise} API response
 */
async function apiCall(endpoint, method = 'GET', data = null) {
    try {
        const config = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
        };
        
        if (data) {
            config.body = JSON.stringify(data);
        }

        console.log(`🔄 API Call: ${method} ${endpoint}`, data);
        
        const response = await fetch(`${API_BASE}${endpoint}`, config);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || `HTTP ${response.status}: Request failed`);
        }
        
        console.log(`✅ API Success: ${endpoint}`, result);
        return result;
    } catch (error) {
        console.error(`❌ API Error: ${endpoint}`, error);
        
        // Handle network errors
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error('Unable to connect to server. Please ensure the backend is running.');
        }
        
        throw error;
    }
}

/**
 * Test backend connectivity
 */
async function testBackendConnection() {
    try {
        await apiCall('/health');
        console.log('✅ Backend connection successful');
        return true;
    } catch (error) {
        console.warn('⚠️ Backend not available:', error.message);
        showAlert('loginAlert', 'Warning: Backend server not connected. Please start the Java server.', 'error');
        return false;
    }
}

// ==================== AUTHENTICATION FUNCTIONS ====================

/**
 * Handle user login
 */
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const role = document.getElementById('loginRole').value;
    
    // Frontend validation
    if (!email || !password) {
        showAlert('loginAlert', 'Please fill in all fields');
        return;
    }
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    submitButton.setAttribute('data-original-text', submitButton.innerHTML);
    setButtonLoading(submitButton, true);
    
    try {
        const result = await apiCall('/login', 'POST', { email, password, role });
        currentUser = result.data.user;
        
        // Redirect based on role
        if (role === 'admin') {
            showPanel('adminPanel');
            await loadAdminData();
        } else {
            showPanel('customerPanel');
            await loadCustomerData();
        }
        
        showAlert('loginAlert', 'Login successful! Welcome back.', 'success');
        
        // Clear login form
        document.getElementById('loginForm').reset();
        
    } catch (error) {
        showAlert('loginAlert', error.message);
    } finally {
        setButtonLoading(submitButton, false);
    }
}

/**
 * Handle user signup
 */
async function handleSignup(event) {
    event.preventDefault();
    
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const phone = document.getElementById('signupPhone').value.trim();
    
    // Frontend validation
    if (!name || !email || !password || !phone) {
        showAlert('signupAlert', 'Please fill in all fields');
        return;
    }
    
    if (password.length < 6) {
        showAlert('signupAlert', 'Password must be at least 6 characters long');
        return;
    }
    
    if (!isValidEmail(email)) {
        showAlert('signupAlert', 'Please enter a valid email address');
        return;
    }
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    submitButton.setAttribute('data-original-text', submitButton.innerHTML);
    setButtonLoading(submitButton, true);
    
    try {
        await apiCall('/signup', 'POST', { name, email, password, phone });
        showAlert('signupAlert', 'Account created successfully! Please login with your credentials.', 'success');
        
        // Auto-switch to login panel after 2 seconds
        setTimeout(() => {
            showPanel('loginPanel');
            // Pre-fill email in login form
            document.getElementById('loginEmail').value = email;
        }, 2000);
        
    } catch (error) {
        showAlert('signupAlert', error.message);
    } finally {
        setButtonLoading(submitButton, false);
    }
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Whether email is valid
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Handle user logout
 */
function logout() {
    currentUser = null;
    currentTransactionType = null;
    
    // Clear all sensitive data
    document.getElementById('balanceAmount').textContent = '0.00';
    document.getElementById('customerName').textContent = '';
    document.getElementById('customerEmail').textContent = '';
    
    // Hide transaction forms and history
    hideTransactionForm();
    document.getElementById('transactionHistory').style.display = 'none';
    
    // Reset forms
    document.getElementById('loginForm').reset();
    document.getElementById('signupForm').reset();
    
    // Return to login panel
    showPanel('loginPanel');
    
    console.log('👋 User logged out');
}

// ==================== CUSTOMER FUNCTIONS ====================

/**
 * Load customer dashboard data
 */
async function loadCustomerData() {
    if (!currentUser) return;
    
    // Update UI with user info
    document.getElementById('customerName').textContent = currentUser.name;
    document.getElementById('customerEmail').textContent = currentUser.email;
    
    // Load current balance
    await loadBalance();
    
    console.log('📊 Customer dashboard loaded for:', currentUser.email);
}

/**
 * Load and display current account balance
 */
async function loadBalance() {
    if (!currentUser) return;
    
    try {
        const result = await apiCall(`/balance/${currentUser.email}`);
        const balanceElement = document.getElementById('balanceAmount');
        
        // Animate balance update
        balanceElement.style.transform = 'scale(1.1)';
        setTimeout(() => {
            balanceElement.textContent = result.data.balance.toFixed(2);
            balanceElement.style.transform = 'scale(1)';
        }, 200);
        
    } catch (error) {
        showAlert('customerAlert', 'Error loading balance: ' + error.message);
    }
}

/**
 * Show transaction form based on type
 * @param {string} type - Transaction type (deposit, withdraw, transfer, loan, bill)
 */
function showTransactionForm(type) {
    currentTransactionType = type;
    const form = document.getElementById('transactionForm');
    const title = document.getElementById('transactionTitle');
    const inputs = document.getElementById('transactionInputs');
    
    let titleText = '';
    let inputsHTML = '';
    let iconClass = '';
    
    switch(type) {
        case 'deposit':
            titleText = '💰 Deposit Money';
            iconClass = 'fas fa-plus-circle';
            inputsHTML = `
                <div class="form-group">
                    <label><i class="fas fa-dollar-sign"></i> Amount</label>
                    <input type="number" id="amount" min="0.01" step="0.01" placeholder="Enter amount to deposit" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-comment"></i> Description (Optional)</label>
                    <input type="text" id="description" placeholder="Purpose of deposit">
                </div>
            `;
            break;
            
        case 'withdraw':
            titleText = '💸 Withdraw Money';
            iconClass = 'fas fa-minus-circle';
            inputsHTML = `
                <div class="form-group">
                    <label><i class="fas fa-dollar-sign"></i> Amount</label>
                    <input type="number" id="amount" min="0.01" step="0.01" placeholder="Enter amount to withdraw" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-comment"></i> Description (Optional)</label>
                    <input type="text" id="description" placeholder="Purpose of withdrawal">
                </div>
            `;
            break;
            
        case 'transfer':
            titleText = '🔄 Transfer Money';
            iconClass = 'fas fa-exchange-alt';
            inputsHTML = `
                <div class="form-group">
                    <label><i class="fas fa-envelope"></i> Recipient Email</label>
                    <input type="email" id="recipientEmail" placeholder="Enter recipient's email address" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-dollar-sign"></i> Amount</label>
                    <input type="number" id="amount" min="0.01" step="0.01" placeholder="Enter amount to transfer" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-comment"></i> Description (Optional)</label>
                    <input type="text" id="description" placeholder="Purpose of transfer">
                </div>
            `;
            break;
            
        case 'loan':
            titleText = '🏦 Request Loan';
            iconClass = 'fas fa-hand-holding-usd';
            inputsHTML = `
                <div class="form-group">
                    <label><i class="fas fa-dollar-sign"></i> Loan Amount</label>
                    <input type="number" id="amount" min="100" step="100" placeholder="Minimum $100" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-list"></i> Purpose</label>
                    <select id="loanPurpose" required>
                        <option value="">Select Loan Purpose</option>
                        <option value="personal">Personal Loan (8.0% APR)</option>
                        <option value="home">Home Loan (3.5% APR)</option>
                        <option value="car">Car Loan (4.5% APR)</option>
                        <option value="business">Business Loan (6.0% APR)</option>
                    </select>
                </div>
                <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 10px 0;">
                    <small><i class="fas fa-info-circle"></i> <strong>Note:</strong> Loan approval is based on your account history and current balance.</small>
                </div>
            `;
            break;
            
        case 'bill':
            titleText = '📄 Pay Bills';
            iconClass = 'fas fa-file-invoice-dollar';
            inputsHTML = `
                <div class="form-group">
                    <label><i class="fas fa-list"></i> Bill Type</label>
                    <select id="billType" required>
                        <option value="">Select Bill Type</option>
                        <option value="electricity">⚡ Electricity</option>
                        <option value="water">💧 Water</option>
                        <option value="gas">🔥 Gas</option>
                        <option value="internet">🌐 Internet</option>
                        <option value="phone">📱 Phone</option>
                        <option value="insurance">🛡️ Insurance</option>
                        <option value="credit_card">💳 Credit Card</option>
                    </select>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-dollar-sign"></i> Amount</label>
                    <input type="number" id="amount" min="0.01" step="0.01" placeholder="Enter bill amount" required>
                </div>
                <div class="form-group">
                    <label><i class="fas fa-barcode"></i> Bill Reference Number</label>
                    <input type="text" id="billReference" placeholder="Enter bill reference/account number" required>
                </div>
            `;
            break;
    }
    
    title.innerHTML = `<i class="${iconClass}"></i> ${titleText}`;
    inputs.innerHTML = inputsHTML;
    form.style.display = 'block';
    
    // Hide transaction history when showing form
    document.getElementById('transactionHistory').style.display = 'none';
    
    // Focus on first input
    setTimeout(() => {
        const firstInput = form.querySelector('input, select');
        if (firstInput) firstInput.focus();
    }, 100);
}

/**
 * Hide transaction form
 */
function hideTransactionForm() {
    document.getElementById('transactionForm').style.display = 'none';
    document.getElementById('transactionFormElement').reset();
    currentTransactionType = null;
}

/**
 * Handle transaction form submission
 */
async function handleTransactionSubmit(event) {
    event.preventDefault();
    
    if (!currentUser || !currentTransactionType) {
        showAlert('customerAlert', 'Session expired. Please login again.');
        return;
    }
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    submitButton.setAttribute('data-original-text', submitButton.innerHTML);
    setButtonLoading(submitButton, true);
    
    try {
        const amount = parseFloat(document.getElementById('amount')?.value || 0);
        let requestData = { email: currentUser.email, amount };
        let successMessage = '';
        
        // Validate amount
        if (amount <= 0) {
            throw new Error('Amount must be greater than 0');
        }
        
        switch(currentTransactionType) {
            case 'deposit':
                await apiCall('/deposit', 'POST', requestData);
                successMessage = `Successfully deposited ${formatCurrency(amount)}`;
                break;
                
            case 'withdraw':
                await apiCall('/withdraw', 'POST', requestData);
                successMessage = `Successfully withdrew ${formatCurrency(amount)}`;
                break;
                
            case 'transfer':
                const recipientEmail = document.getElementById('recipientEmail').value.trim();
                if (!recipientEmail || !isValidEmail(recipientEmail)) {
                    throw new Error('Please enter a valid recipient email');
                }
                requestData.recipientEmail = recipientEmail;
                await apiCall('/transfer', 'POST', requestData);
                successMessage = `Successfully transferred ${formatCurrency(amount)} to ${recipientEmail}`;
                break;
                
            case 'loan':
                const loanPurpose = document.getElementById('loanPurpose').value;
                if (!loanPurpose) {
                    throw new Error('Please select a loan purpose');
                }
                requestData.purpose = loanPurpose;
                await apiCall('/loan', 'POST', requestData);
                successMessage = `Loan request approved! ${formatCurrency(amount)} has been added to your account`;
                break;
                
            case 'bill':
                const billType = document.getElementById('billType').value;
                const billReference = document.getElementById('billReference').value.trim();
                if (!billType || !billReference) {
                    throw new Error('Please fill in all bill payment fields');
                }
                requestData.billType = billType;
                requestData.reference = billReference;
                await apiCall('/bill-payment', 'POST', requestData);
                successMessage = `Successfully paid ${billType} bill (${billReference}) - ${formatCurrency(amount)}`;
                break;
                
            default:
                throw new Error('Invalid transaction type');
        }
        
        // Show success message and update balance
        showAlert('customerAlert', successMessage, 'success');
        hideTransactionForm();
        await loadBalance();
        
    } catch (error) {
        showAlert('customerAlert', error.message);
    } finally {
        setButtonLoading(submitButton, false);
    }
}

/**
 * Load and display transaction history
 */
async function loadTransactionHistory() {
    if (!currentUser) return;
    
    try {
        const result = await apiCall(`/transactions/${currentUser.email}`);
        const historyDiv = document.getElementById('transactionHistory');
        const listDiv = document.getElementById('transactionList');
        
        if (result.data.transactions.length === 0) {
            listDiv.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #7f8c8d;">
                    <i class="fas fa-history" style="font-size: 3em; margin-bottom: 20px; opacity: 0.5;"></i>
                    <h3>No transactions yet</h3>
                    <p>Your transaction history will appear here once you start banking with us.</p>
                </div>
            `;
        } else {
            listDiv.innerHTML = result.data.transactions.map(transaction => {
                const isCredit = transaction.amount >= 0;
                const date = new Date(transaction.timestamp);
                const timeAgo = getTimeAgo(date);
                
                return `
                    <div class="transaction-item">
                        <div style="flex: 1;">
                            <div style="display: flex; align-items: center; margin-bottom: 5px;">
                                <i class="fas fa-${getTransactionIcon(transaction.type)}" style="margin-right: 10px; color: ${isCredit ? '#27ae60' : '#e74c3c'};"></i>
                                <strong>${formatTransactionType(transaction.type)}</strong>
                            </div>
                            <div style="color: #7f8c8d; font-size: 14px;">${transaction.description}</div>
                            <div style="color: #95a5a6; font-size: 12px;">
                                <i class="fas fa-clock"></i> ${date.toLocaleDateString()} at ${date.toLocaleTimeString()} (${timeAgo})
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <span class="transaction-type ${isCredit ? 'credit' : 'debit'}" style="font-size: 16px; font-weight: bold;">
                                ${isCredit ? '+' : ''}${formatCurrency(Math.abs(transaction.amount))}
                            </span>
                        </div>
                    </div>
                `;
            }).join('');
        }
        
        // Show history panel and hide transaction form
        historyDiv.style.display = 'block';
        document.getElementById('transactionForm').style.display = 'none';
        
    } catch (error) {
        showAlert('customerAlert', 'Error loading transaction history: ' + error.message);
    }
}

/**
 * Get icon for transaction type
 * @param {string} type - Transaction type
 * @returns {string} FontAwesome icon class
 */
function getTransactionIcon(type) {
    const icons = {
        'DEPOSIT': 'plus-circle',
        'WITHDRAW': 'minus-circle',
        'TRANSFER_IN': 'arrow-down',
        'TRANSFER_OUT': 'arrow-up',
        'LOAN_DISBURSED': 'hand-holding-usd',
        'BILL_PAYMENT': 'file-invoice-dollar',
        'ACCOUNT_CREATED': 'user-plus'
    };
    return icons[type] || 'exchange-alt';
}

/**
 * Format transaction type for display
 * @param {string} type - Transaction type
 * @returns {string} Formatted display name
 */
function formatTransactionType(type) {
    const types = {
        'DEPOSIT': 'Deposit',
        'WITHDRAW': 'Withdrawal',
        'TRANSFER_IN': 'Money Received',
        'TRANSFER_OUT': 'Money Sent',
        'LOAN_DISBURSED': 'Loan Disbursed',
        'BILL_PAYMENT': 'Bill Payment',
        'ACCOUNT_CREATED': 'Account Created'
    };
    return types[type] || type.replace('_', ' ');
}

/**
 * Get human-readable time ago string
 * @param {Date} date - Date to compare
 * @returns {string} Time ago string
 */
function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
}

// ==================== ADMIN FUNCTIONS ====================

/**
 * Load admin dashboard data
 */
async function loadAdminData() {
    try {
        // Show loading state
        document.getElementById('adminStats').innerHTML = '<div style="text-align: center; padding: 40px;"><span class="loading"></span> Loading statistics...</div>';
        document.getElementById('usersTableBody').innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px;"><span class="loading"></span> Loading users...</td></tr>';
        
        // Load data in parallel
        const [usersResult, statsResult] = await Promise.all([
            apiCall('/admin/users'),
            apiCall('/admin/stats')
        ]);
        
        displayUsers(usersResult.data.users);
        displayStats(statsResult.data.stats);
        
        console.log('👑 Admin dashboard loaded');
        
    } catch (error) {
        showAlert('adminAlert', 'Error loading admin data: ' + error.message);
    }
}

/**
 * Display users in admin table
 * @param {Array} users - Array of user objects
 */
function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #7f8c8d;">No customers found</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(user => {
        const joinDate = new Date(user.createdAt);
        const isRecentUser = (new Date() - joinDate) < (7 * 24 * 60 * 60 * 1000); // 7 days
        
        return `
            <tr data-user-email="${user.email}" style="${isRecentUser ? 'background: #f0f9ff;' : ''}">
                <td>
                    <div style="display: flex; align-items: center;">
                        <i class="fas fa-user-circle" style="margin-right: 10px; color: #667eea;"></i>
                        <div>
                            <strong>${user.name}</strong>
                            ${isRecentUser ? '<span style="background: #10b981; color: white; padding: 2px 6px; border-radius: 10px; font-size: 10px; margin-left: 5px;">NEW</span>' : ''}
                        </div>
                    </div>
                </td>
                <td>
                    <a href="mailto:${user.email}" style="color: #667eea; text-decoration: none;">
                        ${user.email}
                    </a>
                </td>
                <td>
                    <i class="fas fa-phone" style="margin-right: 5px; color: #95a5a6;"></i>
                    ${user.phone}
                </td>
                <td>
                    <span style="font-weight: bold; color: ${user.balance >= 0 ? '#27ae60' : '#e74c3c'};">
                        ${formatCurrency(user.balance)}
                    </span>
                </td>
                <td>
                    <div style="font-size: 14px;">
                        ${joinDate.toLocaleDateString()}
                        <div style="color: #95a5a6; font-size: 12px;">${getTimeAgo(joinDate)}</div>
                    </div>
                </td>
                <td>
                    <button class="btn btn-danger" onclick="removeUser('${user.email}')" 
                            ${user.role === 'admin' ? 'disabled title="Cannot remove admin users"' : ''}>
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Display system statistics
 * @param {Object} stats - Statistics object
 */
function displayStats(stats) {
    const statsDiv = document.getElementById('adminStats');
    
    statsDiv.innerHTML = `
        <div class="stat-card">
            <i class="fas fa-users" style="font-size: 1.5em; margin-bottom: 10px; opacity: 0.8;"></i>
            <span class="stat-number">${stats.totalUsers.toLocaleString()}</span>
            <div>Total Customers</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-dollar-sign" style="font-size: 1.5em; margin-bottom: 10px; opacity: 0.8;"></i>
            <span class="stat-number">${formatCurrency(stats.totalBalance).replace('$', '')}</span>
            <div>Total Balance</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-exchange-alt" style="font-size: 1.5em; margin-bottom: 10px; opacity: 0.8;"></i>
            <span class="stat-number">${stats.totalTransactions.toLocaleString()}</span>
            <div>Total Transactions</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-hand-holding-usd" style="font-size: 1.5em; margin-bottom: 10px; opacity: 0.8;"></i>
            <span class="stat-number">${stats.activeLoans.toLocaleString()}</span>
            <div>Active Loans</div>
        </div>
    `;
    
    // Add animation to stats
    const statCards = statsDiv.querySelectorAll('.stat-card');
    statCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
            card.style.transition = 'all 0.5s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

/**
 * Remove user (admin function)
 * @param {string} email - Email of user to remove
 */
async function removeUser(email) {
    if (!confirm(`Are you sure you want to remove user: ${email}?\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        await apiCall('/admin/remove-user', 'DELETE', { email });
        showAlert('adminAlert', `User ${email} has been successfully removed from the system.`, 'success');
        
        // Reload admin data to reflect changes
        await loadAdminData();
        
    } catch (error) {
        showAlert('adminAlert', 'Error removing user: ' + error.message);
    }
}

/**
 * Filter users in admin table based on search input
 */
function filterUsers() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase().trim();
    const rows = document.querySelectorAll('#usersTableBody tr');
    let visibleCount = 0;
    
    rows.forEach(row => {
        // Skip if it's the "no data" row
        if (row.cells.length < 6) return;
        
        const name = row.cells[0].textContent.toLowerCase();
        const email = row.cells[1].textContent.toLowerCase();
        const phone = row.cells[2].textContent.toLowerCase();
        
        const isVisible = name.includes(searchTerm) || 
                         email.includes(searchTerm) || 
                         phone.includes(searchTerm);
        
        if (isVisible) {
            row.style.display = '';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });
    
    // Update search results count
    const searchBox = document.getElementById('userSearch');
    if (searchTerm) {
        searchBox.style.borderColor = visibleCount > 0 ? '#27ae60' : '#e74c3c';
    } else {
        searchBox.style.borderColor = '#ecf0f1';
    }
}

/**
 * Export users data to CSV (admin function)
 */
function exportUsersToCSV() {
    const users = Array.from(document.querySelectorAll('#usersTableBody tr'))
        .filter(row => row.cells.length >= 6 && row.style.display !== 'none')
        .map(row => ({
            name: row.cells[0].textContent.trim(),
            email: row.cells[1].textContent.trim(),
            phone: row.cells[2].textContent.trim(),
            balance: row.cells[3].textContent.trim(),
            joined: row.cells[4].textContent.trim()
        }));
    
    if (users.length === 0) {
        showAlert('adminAlert', 'No users to export');
        return;
    }
    
    // Create CSV content
    const headers = ['Name', 'Email', 'Phone', 'Balance', 'Joined Date'];
    const csvContent = [
        headers.join(','),
        ...users.map(user => [
            `"${user.name}"`,
            `"${user.email}"`,
            `"${user.phone}"`,
            `"${user.balance}"`,
            `"${user.joined}"`
        ].join(','))
    ].join('\n');
    
    // Download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bank_customers_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showAlert('adminAlert', `Exported ${users.length} customer records to CSV`, 'success');
}

// ==================== KEYBOARD SHORTCUTS ====================

/**
 * Handle keyboard shortcuts
 */
document.addEventListener('keydown', (event) => {
    // Only handle shortcuts when no input is focused
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT') {
        return;
    }
    
    // ESC key - Close forms/panels
    if (event.key === 'Escape') {
        hideTransactionForm();
        document.getElementById('transactionHistory').style.display = 'none';
    }
    
    // Admin shortcuts
    if (currentUser && currentUser.role === 'admin') {
        if (event.key === 'f' && event.ctrlKey) {
            event.preventDefault();
            document.getElementById('userSearch').focus();
        }
    }
    
    // Customer shortcuts
    if (currentUser && currentUser.role === 'customer') {
        switch(event.key) {
            case '1':
                showTransactionForm('deposit');
                break;
            case '2':
                showTransactionForm('withdraw');
                break;
            case '3':
                showTransactionForm('transfer');
                break;
            case '4':
                loadTransactionHistory();
                break;
        }
    }
});

// ==================== REAL-TIME FEATURES ====================

/**
 * Auto-refresh balance every 30 seconds for customers
 */
function startBalanceAutoRefresh() {
    if (currentUser && currentUser.role === 'customer') {
        setInterval(async () => {
            if (currentUser && document.getElementById('customerPanel').classList.contains('active')) {
                await loadBalance();
            }
        }, 30000); // 30 seconds
    }
}

/**
 * Auto-refresh admin stats every 60 seconds
 */
function startAdminAutoRefresh() {
    if (currentUser && currentUser.role === 'admin') {
        setInterval(async () => {
            if (currentUser && document.getElementById('adminPanel').classList.contains('active')) {
                const [usersResult, statsResult] = await Promise.all([
                    apiCall('/admin/users'),
                    apiCall('/admin/stats')
                ]);
                displayStats(statsResult.data.stats);
                
                // Only update user table if not searching
                const searchTerm = document.getElementById('userSearch').value.trim();
                if (!searchTerm) {
                    displayUsers(usersResult.data.users);
                }
            }
        }, 60000); // 60 seconds
    }
}

// ==================== EVENT LISTENERS ====================

/**
 * Initialize event listeners when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 SecureBank System Initializing...');
    
    // Test backend connection
    await testBackendConnection();
    
    // Setup form event listeners
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
    document.getElementById('transactionFormElement').addEventListener('submit', handleTransactionSubmit);
    
    // Setup search functionality
    const userSearch = document.getElementById('userSearch');
    if (userSearch) {
        userSearch.addEventListener('input', filterUsers);
        
        // Add search shortcuts
        userSearch.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                filterUsers();
            }
        });
    }
    
    // Add password strength indicator for signup
    const signupPassword = document.getElementById('signupPassword');
    if (signupPassword) {
        signupPassword.addEventListener('input', (event) => {
            const password = event.target.value;
            const strength = calculatePasswordStrength(password);
            updatePasswordStrengthIndicator(strength);
        });
    }
    
    // Add real-time email validation
    const signupEmail = document.getElementById('signupEmail');
    if (signupEmail) {
        signupEmail.addEventListener('blur', (event) => {
            const email = event.target.value.trim();
            if (email && !isValidEmail(email)) {
                event.target.style.borderColor = '#e74c3c';
                showAlert('signupAlert', 'Please enter a valid email address');
            } else {
                event.target.style.borderColor = '#ecf0f1';
            }
        });
    }
    
    // Setup tooltips and help text
    setupTooltips();
    
    console.log('✅ SecureBank System Ready');
    console.log('💡 Keyboard shortcuts available:');
    console.log('   Customer: 1=Deposit, 2=Withdraw, 3=Transfer, 4=History');
    console.log('   Admin: Ctrl+F=Search users, ESC=Close forms');
});

/**
 * Calculate password strength
 * @param {string} password - Password to check
 * @returns {Object} Strength information
 */
function calculatePasswordStrength(password) {
    let score = 0;
    let feedback = [];
    
    // Length check
    if (password.length >= 8) score += 25;
    else feedback.push('At least 8 characters');
    
    // Uppercase check
    if (/[A-Z]/.test(password)) score += 25;
    else feedback.push('One uppercase letter');
    
    // Lowercase check
    if (/[a-z]/.test(password)) score += 25;
    else feedback.push('One lowercase letter');
    
    // Number check
    if (/\d/.test(password)) score += 25;
    else feedback.push('One number');
    
    let strength = 'weak';
    let color = '#e74c3c';
    
    if (score >= 75) {
        strength = 'strong';
        color = '#27ae60';
    } else if (score >= 50) {
        strength = 'medium';
        color = '#f39c12';
    }
    
    return { score, strength, color, feedback };
}

/**
 * Update password strength indicator
 * @param {Object} strength - Strength information
 */
function updatePasswordStrengthIndicator(strength) {
    let indicator = document.getElementById('passwordStrength');
    
    if (!indicator) {
        // Create indicator if it doesn't exist
        indicator = document.createElement('div');
        indicator.id = 'passwordStrength';
        indicator.style.marginTop = '5px';
        document.getElementById('signupPassword').parentNode.appendChild(indicator);
    }
    
    if (strength.score === 0) {
        indicator.innerHTML = '';
        return;
    }
    
    indicator.innerHTML = `
        <div style="display: flex; align-items: center; margin-top: 5px;">
            <div style="flex: 1; height: 4px; background: #ecf0f1; border-radius: 2px; margin-right: 10px;">
                <div style="width: ${strength.score}%; height: 100%; background: ${strength.color}; border-radius: 2px; transition: all 0.3s ease;"></div>
            </div>
            <span style="font-size: 12px; color: ${strength.color}; font-weight: bold;">${strength.strength.toUpperCase()}</span>
        </div>
        ${strength.feedback.length > 0 ? `<div style="font-size: 11px; color: #7f8c8d; margin-top: 3px;">Need: ${strength.feedback.join(', ')}</div>` : ''}
    `;
}

/**
 * Setup tooltips for better user experience
 */
function setupTooltips() {
    // Add tooltips to buttons and important elements
    const tooltips = {
        'loginRole': 'Select Customer for personal banking or Admin for system management',
        'signupPhone': 'Enter your phone number for account security',
        'userSearch': 'Search customers by name, email, or phone number'
    };
    
    Object.entries(tooltips).forEach(([id, text]) => {
        const element = document.getElementById(id);
        if (element) {
            element.title = text;
        }
    });
}

// ==================== ADVANCED FEATURES ====================

/**
 * Download transaction history as PDF (customer feature)
 */
async function downloadTransactionHistory() {
    if (!currentUser) return;
    
    try {
        const result = await apiCall(`/transactions/${currentUser.email}`);
        const transactions = result.data.transactions;
        
        if (transactions.length === 0) {
            showAlert('customerAlert', 'No transactions to download');
            return;
        }
        
        // Create a simple HTML content for download
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Transaction History - ${currentUser.name}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 40px; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .transaction { padding: 10px; border-bottom: 1px solid #ccc; }
                    .amount { font-weight: bold; }
                    .credit { color: green; }
                    .debit { color: red; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>SecureBank Transaction History</h1>
                    <h3>${currentUser.name} (${currentUser.email})</h3>
                    <p>Generated on: ${new Date().toLocaleString()}</p>
                </div>
                <div>
                    ${transactions.map(t => `
                        <div class="transaction">
                            <strong>${formatTransactionType(t.type)}</strong> - ${t.description}<br>
                            <span class="amount ${t.amount >= 0 ? 'credit' : 'debit'}">
                                ${t.amount >= 0 ? '+' : ''}${formatCurrency(Math.abs(t.amount))}
                            </span><br>
                            <small>${new Date(t.timestamp).toLocaleString()}</small>
                        </div>
                    `).join('')}
                </div>
            </body>
            </html>
        `;
        
        // Create and download file
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transaction_history_${currentUser.email}_${new Date().toISOString().split('T')[0]}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        showAlert('customerAlert', 'Transaction history downloaded successfully!', 'success');
        
    } catch (error) {
        showAlert('customerAlert', 'Error downloading transaction history: ' + error.message);
    }
}

/**
 * Calculate and display quick stats for customer
 */
async function showCustomerStats() {
    if (!currentUser) return;
    
    try {
        const result = await apiCall(`/transactions/${currentUser.email}`);
        const transactions = result.data.transactions;
        
        // Calculate stats
        const totalDeposits = transactions
            .filter(t => t.type === 'DEPOSIT' || t.type === 'TRANSFER_IN' || t.type === 'LOAN_DISBURSED')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
            
        const totalWithdrawals = transactions
            .filter(t => t.type === 'WITHDRAW' || t.type === 'TRANSFER_OUT' || t.type === 'BILL_PAYMENT')
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
            
        const totalTransactions = transactions.length;
        const accountAge = Math.floor((new Date() - new Date(currentUser.createdAt)) / (1000 * 60 * 60 * 24));
        
        // Display stats in a modal-like overlay
        const statsHTML = `
            <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;" onclick="this.remove()">
                <div style="background: white; padding: 40px; border-radius: 20px; max-width: 500px; width: 90%;" onclick="event.stopPropagation()">
                    <h2 style="text-align: center; margin-bottom: 30px; color: #2c3e50;">
                        <i class="fas fa-chart-line"></i> Account Statistics
                    </h2>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div style="text-align: center; padding: 20px; background: #f8f9fa; border-radius: 10px;">
                            <div style="font-size: 2em; color: #27ae60; font-weight: bold;">${formatCurrency(totalDeposits)}</div>
                            <div style="color: #7f8c8d;">Total Deposits</div>
                        </div>
                        <div style="text-align: center; padding: 20px; background: #f8f9fa; border-radius: 10px;">
                            <div style="font-size: 2em; color: #e74c3c; font-weight: bold;">${formatCurrency(totalWithdrawals)}</div>
                            <div style="color: #7f8c8d;">Total Withdrawals</div>
                        </div>
                        <div style="text-align: center; padding: 20px; background: #f8f9fa; border-radius: 10px;">
                            <div style="font-size: 2em; color: #667eea; font-weight: bold;">${totalTransactions}</div>
                            <div style="color: #7f8c8d;">Total Transactions</div>
                        </div>
                        <div style="text-align: center; padding: 20px; background: #f8f9fa; border-radius: 10px;">
                            <div style="font-size: 2em; color: #9b59b6; font-weight: bold;">${accountAge}</div>
                            <div style="color: #7f8c8d;">Days Since Joined</div>
                        </div>
                    </div>
                    <div style="text-align: center; margin-top: 30px;">
                        <button class="btn" onclick="this.parentElement.parentElement.parentElement.remove()">
                            <i class="fas fa-times"></i> Close
                        </button>
                        <button class="btn btn-success" onclick="downloadTransactionHistory()">
                            <i class="fas fa-download"></i> Download History
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', statsHTML);
        
    } catch (error) {
        showAlert('customerAlert', 'Error loading statistics: ' + error.message);
    }
}

// ==================== FORM ENHANCEMENTS ====================

/**
 * Add input formatting and validation
 */
function setupFormEnhancements() {
    // Format phone number input
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', (event) => {
            let value = event.target.value.replace(/\D/g, '');
            if (value.length >= 6) {
                value = value.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
            }
            event.target.value = value;
        });
    });
    
    // Add amount formatting
    const amountInputs = document.querySelectorAll('input[type="number"]');
    amountInputs.forEach(input => {
        input.addEventListener('blur', (event) => {
            const value = parseFloat(event.target.value);
            if (!isNaN(value) && value > 0) {
                event.target.value = value.toFixed(2);
            }
        });
    });
}

// ==================== NOTIFICATION SYSTEM ====================

/**
 * Request notification permission and show notifications
 */
function setupNotifications() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

/**
 * Show browser notification
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} icon - Icon type
 */
function showNotification(title, message, icon = 'success') {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body: message,
            icon: icon === 'success' ? '✅' : '❌',
            tag: 'securebank-notification'
        });
    }
}

// ==================== ACCESSIBILITY FEATURES ====================

/**
 * Setup accessibility features
 */
function setupAccessibility() {
    // Add ARIA labels
    const buttons = document.querySelectorAll('button');
    buttons.forEach(button => {
        if (!button.getAttribute('aria-label') && button.textContent) {
            button.setAttribute('aria-label', button.textContent.trim());
        }
    });
    
    // Add focus management
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Tab') {
            // Ensure visible focus indicators
            document.body.classList.add('keyboard-nav');
        }
    });
    
    document.addEventListener('mousedown', () => {
        document.body.classList.remove('keyboard-nav');
    });
}

// ==================== ERROR HANDLING & RECOVERY ====================

/**
 * Global error handler
 */
window.addEventListener('error', (event) => {
    console.error('💥 Global Error:', event.error);
    
    // Don't show technical errors to users in production
    const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    if (isDevelopment) {
        showAlert('loginAlert', `System Error: ${event.error.message}`);
    } else {
        showAlert('loginAlert', 'An unexpected error occurred. Please refresh the page and try again.');
    }
});

/**
 * Handle network connectivity issues
 */
function setupNetworkHandling() {
    window.addEventListener('online', () => {
        console.log('🌐 Network connection restored');
        showAlert('loginAlert', 'Network connection restored', 'success');
    });
    
    window.addEventListener('offline', () => {
        console.log('📡 Network connection lost');
        showAlert('loginAlert', 'Network connection lost. Some features may not work.');
    });
}

// ==================== PERFORMANCE OPTIMIZATIONS ====================

/**
 * Debounce function for search input
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Use debounced search for better performance
const debouncedFilterUsers = debounce(filterUsers, 300);

// ==================== INITIALIZATION ====================

// Initialize everything when page loads
window.addEventListener('load', () => {
    setupFormEnhancements();
    setupNotifications();
    setupAccessibility();
    setupNetworkHandling();
    
    // Replace immediate search with debounced version
    const userSearch = document.getElementById('userSearch');
    if (userSearch) {
        userSearch.removeEventListener('input', filterUsers);
        userSearch.addEventListener('input', debouncedFilterUsers);
    }
    
    console.log('🎯 All enhancements loaded successfully');
});

// ==================== DEVELOPER TOOLS ====================

/**
 * Developer console commands (only in development)
 */
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    window.bankDev = {
        // Quick login functions for testing
        loginAsAdmin: () => {
            document.getElementById('loginEmail').value = 'admin@bank.com';
            document.getElementById('loginPassword').value = 'admin123';
            document.getElementById('loginRole').value = 'admin';
            document.getElementById('loginForm').dispatchEvent(new Event('submit'));
        },
        
        loginAsCustomer: () => {
            document.getElementById('loginEmail').value = 'john@example.com';
            document.getElementById('loginPassword').value = 'password123';
            document.getElementById('loginRole').value = 'customer';
            document.getElementById('loginForm').dispatchEvent(new Event('submit'));
        },
        
        // Get current user info
        getCurrentUser: () => currentUser,
        
        // Test API directly
        testApi: (endpoint, method = 'GET', data = null) => apiCall(endpoint, method, data),
        
        // Clear all alerts
        clearAlerts: () => {
            document.querySelectorAll('[id$="Alert"]').forEach(el => el.innerHTML = '');
        }
    };
    
    console.log('🛠️ Developer tools loaded. Try: bankDev.loginAsAdmin(), bankDev.loginAsCustomer()');
}