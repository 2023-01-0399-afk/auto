// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// State Management
let vehicles = [];
let transactions = [];
let dashboardStats = {};

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    loadDashboardStats();
    loadVehicles();
    loadTransactions();

    // Set default date for sale
    const today = new Date().toISOString().split('T')[0];
    const saleDateInput = document.getElementById('saleDate');
    if (saleDateInput) {
        saleDateInput.value = today;
    }
});

// ========== API Functions ==========

async function apiRequest(endpoint, options = {}) {
    try {
        const url = `${API_BASE_URL}${endpoint}`;
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'API request failed');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        showToast(error.message, 'error');
        throw error;
    }
}

// ========== Dashboard ==========

async function loadDashboardStats() {
    try {
        const data = await apiRequest('/dashboard/stats');
        dashboardStats = data.data;

        document.getElementById('totalInventory').textContent = dashboardStats.in_stock || 0;
        document.getElementById('totalSold').textContent = dashboardStats.sold || 0;
        document.getElementById('totalProfit').textContent = formatCurrency(dashboardStats.total_profit || 0);
        document.getElementById('inventoryValue').textContent = formatCurrency(dashboardStats.inventory_value || 0);

        // Update analytics
        updateAnalytics();
    } catch (error) {
        console.error('Failed to load dashboard stats:', error);
    }
}

// ========== Vehicles ==========

async function loadVehicles(params = {}) {
    try {
        const queryParams = new URLSearchParams(params).toString();
        const endpoint = `/vehicles${queryParams ? '?' + queryParams : ''}`;

        const data = await apiRequest(endpoint);
        vehicles = data.data || [];
        renderVehicles(vehicles);
    } catch (error) {
        document.getElementById('vehiclesList').innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <div class="empty-state-icon">⚠️</div>
                <h3>Failed to Load Vehicles</h3>
                <p>Make sure the backend server is running on port 3000</p>
            </div>
        `;
    }
}

function renderVehicles(vehiclesToRender) {
    const container = document.getElementById('vehiclesList');

    if (vehiclesToRender.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <div class="empty-state-icon">🚗</div>
                <h3>No Vehicles Found</h3>
                <p>Add your first vehicle to get started!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = vehiclesToRender.map(vehicle => {
        const profit = vehicle.status === 'sold' && vehicle.final_sell_price 
            ? vehicle.final_sell_price - vehicle.purchase_price 
            : null;

        return `
        <div class="vehicle-card" data-id="${vehicle.id}">
            <div class="card-header">
                <div class="vehicle-title">${vehicle.make} ${vehicle.model}</div>
                <div class="vehicle-subtitle">${vehicle.year} • ${vehicle.mileage?.toLocaleString() || 0} miles • ${vehicle.color || 'N/A'}</div>
                <span class="status-badge status-${vehicle.status}">${vehicle.status}</span>
            </div>
            <div class="card-body">
                <div class="info-row">
                    <span class="info-label">VIN</span>
                    <span class="info-value">${vehicle.vin || 'N/A'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Condition</span>
                    <span class="info-value">${vehicle.condition}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Fuel Type</span>
                    <span class="info-value">${vehicle.fuel_type}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Purchase Price</span>
                    <span class="price-tag">${formatCurrency(vehicle.purchase_price)}</span>
                </div>
                ${vehicle.selling_price ? `
                <div class="info-row">
                    <span class="info-label">Listed Price</span>
                    <span class="info-value price-listed">${formatCurrency(vehicle.selling_price)}</span>
                </div>
                ` : ''}
                ${vehicle.status === 'sold' ? `
                <div class="info-row">
                    <span class="info-label">Sold Price</span>
                    <span class="info-value profit-positive">${formatCurrency(vehicle.final_sell_price)}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Buyer</span>
                    <span class="info-value">${vehicle.buyer_name}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Profit</span>
                    <span class="info-value ${profit >= 0 ? 'profit-positive' : 'profit-negative'}">
                        ${profit >= 0 ? '+' : ''}${formatCurrency(profit)}
                    </span>
                </div>
                ` : ''}
            </div>
            <div class="card-actions">
                <button class="card-btn btn-view" onclick="viewVehicleDetails(${vehicle.id})">View</button>
                ${vehicle.status !== 'sold' ? `
                    <button class="card-btn btn-sell" onclick="openSellModal(${vehicle.id})">Sell</button>
                    <button class="card-btn btn-expense" onclick="openExpenseModal(${vehicle.id})">Expense</button>
                    <button class="card-btn btn-edit" onclick="editVehicle(${vehicle.id})">Edit</button>
                ` : ''}
                <button class="card-btn btn-delete" onclick="deleteVehicle(${vehicle.id})">Delete</button>
            </div>
        </div>
    `}).join('');
}

async function addVehicle(e) {
    e.preventDefault();

    const vehicleData = {
        make: document.getElementById('make').value,
        model: document.getElementById('model').value,
        year: parseInt(document.getElementById('year').value),
        vin: document.getElementById('vin').value,
        mileage: parseInt(document.getElementById('mileage').value) || 0,
        color: document.getElementById('color').value,
        condition: document.getElementById('condition').value,
        fuel_type: document.getElementById('fuel_type').value,
        transmission: document.getElementById('transmission').value,
        purchase_price: parseFloat(document.getElementById('purchase_price').value),
        selling_price: parseFloat(document.getElementById('selling_price').value) || null,
        seller_name: document.getElementById('seller_name').value,
        notes: document.getElementById('notes').value
    };

    try {
        await apiRequest('/vehicles', {
            method: 'POST',
            body: JSON.stringify(vehicleData)
        });

        showToast('Vehicle added successfully!', 'success');
        document.getElementById('vehicleForm').reset();

        loadVehicles();
        loadDashboardStats();
        loadTransactions();

        showTab('inventory');
        document.querySelectorAll('.tab-btn')[0].click();
    } catch (error) {
        // Error already handled by apiRequest
    }
}

async function editVehicle(vehicleId) {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return;

    // Populate form
    document.getElementById('make').value = vehicle.make;
    document.getElementById('model').value = vehicle.model;
    document.getElementById('year').value = vehicle.year;
    document.getElementById('vin').value = vehicle.vin || '';
    document.getElementById('mileage').value = vehicle.mileage || '';
    document.getElementById('color').value = vehicle.color || '';
    document.getElementById('condition').value = vehicle.condition;
    document.getElementById('fuel_type').value = vehicle.fuel_type;
    document.getElementById('transmission').value = vehicle.transmission;
    document.getElementById('purchase_price').value = vehicle.purchase_price;
    document.getElementById('selling_price').value = vehicle.selling_price || '';
    document.getElementById('seller_name').value = vehicle.seller_name || '';
    document.getElementById('notes').value = vehicle.notes || '';

    // Change to edit mode
    showTab('add-vehicle');
    document.querySelectorAll('.tab-btn')[1].click();

    // Modify form submit handler
    const form = document.getElementById('vehicleForm');
    form.onsubmit = async (e) => {
        e.preventDefault();

        const updates = {
            make: document.getElementById('make').value,
            model: document.getElementById('model').value,
            year: parseInt(document.getElementById('year').value),
            vin: document.getElementById('vin').value,
            mileage: parseInt(document.getElementById('mileage').value) || 0,
            color: document.getElementById('color').value,
            condition: document.getElementById('condition').value,
            fuel_type: document.getElementById('fuel_type').value,
            transmission: document.getElementById('transmission').value,
            purchase_price: parseFloat(document.getElementById('purchase_price').value),
            selling_price: parseFloat(document.getElementById('selling_price').value) || null,
            seller_name: document.getElementById('seller_name').value,
            notes: document.getElementById('notes').value
        };

        try {
            await apiRequest(`/vehicles/${vehicleId}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });

            showToast('Vehicle updated successfully!', 'success');
            form.reset();
            form.onsubmit = (e) => addVehicle(e);

            loadVehicles();
            loadDashboardStats();

            showTab('inventory');
            document.querySelectorAll('.tab-btn')[0].click();
        } catch (error) {
            // Error handled by apiRequest
        }
    };

    showToast('Edit mode: Update the vehicle details and submit', 'warning');
}

async function deleteVehicle(vehicleId) {
    if (!confirm('Are you sure you want to delete this vehicle? This action cannot be undone.')) {
        return;
    }

    try {
        await apiRequest(`/vehicles/${vehicleId}`, {
            method: 'DELETE'
        });

        showToast('Vehicle deleted successfully!', 'success');
        loadVehicles();
        loadDashboardStats();
        loadTransactions();
    } catch (error) {
        // Error handled by apiRequest
    }
}

async function viewVehicleDetails(vehicleId) {
    try {
        const data = await apiRequest(`/vehicles/${vehicleId}`);
        const vehicle = data.data;

        const profit = vehicle.status === 'sold' && vehicle.final_sell_price 
            ? vehicle.final_sell_price - vehicle.purchase_price 
            : null;

        let expensesHtml = '';
        if (vehicle.expenses && vehicle.expenses.length > 0) {
            const totalExpenses = vehicle.expenses.reduce((sum, e) => sum + e.amount, 0);
            expensesHtml = `
                <div class="expenses-list">
                    <h4>Expenses (Total: ${formatCurrency(totalExpenses)})</h4>
                    ${vehicle.expenses.map(e => `
                        <div class="expense-item">
                            <span>${e.expense_type} - ${e.description || 'No description'}</span>
                            <span>${formatCurrency(e.amount)}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const detailsHtml = `
            <div class="detail-row">
                <span class="detail-label">Make</span>
                <span class="detail-value">${vehicle.make}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Model</span>
                <span class="detail-value">${vehicle.model}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Year</span>
                <span class="detail-value">${vehicle.year}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">VIN</span>
                <span class="detail-value">${vehicle.vin || 'N/A'}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Mileage</span>
                <span class="detail-value">${vehicle.mileage?.toLocaleString() || 0} miles</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Color</span>
                <span class="detail-value">${vehicle.color || 'N/A'}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Condition</span>
                <span class="detail-value">${vehicle.condition}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Fuel Type</span>
                <span class="detail-value">${vehicle.fuel_type}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Transmission</span>
                <span class="detail-value">${vehicle.transmission}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Status</span>
                <span class="detail-value" style="color: ${getStatusColor(vehicle.status)}">${vehicle.status.toUpperCase()}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Purchase Price</span>
                <span class="detail-value">${formatCurrency(vehicle.purchase_price)}</span>
            </div>
            ${vehicle.selling_price ? `
            <div class="detail-row">
                <span class="detail-label">Listed Price</span>
                <span class="detail-value">${formatCurrency(vehicle.selling_price)}</span>
            </div>
            ` : ''}
            ${vehicle.status === 'sold' ? `
            <div class="detail-row">
                <span class="detail-label">Sold Price</span>
                <span class="detail-value profit-positive">${formatCurrency(vehicle.final_sell_price)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Buyer</span>
                <span class="detail-value">${vehicle.buyer_name}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Sale Date</span>
                <span class="detail-value">${new Date(vehicle.date_sold).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Profit</span>
                <span class="detail-value ${profit >= 0 ? 'profit-positive' : 'profit-negative'}">
                    ${profit >= 0 ? '+' : ''}${formatCurrency(profit)}
                </span>
            </div>
            ` : ''}
            ${vehicle.notes ? `
            <div class="detail-row" style="flex-direction: column; gap: 10px;">
                <span class="detail-label">Notes</span>
                <span class="detail-value" style="font-weight: normal; line-height: 1.6;">${vehicle.notes}</span>
            </div>
            ` : ''}
            ${expensesHtml}
        `;

        document.getElementById('vehicleDetails').innerHTML = detailsHtml;
        document.getElementById('detailsModal').classList.add('active');
    } catch (error) {
        // Error handled by apiRequest
    }
}

// ========== Search & Filter ==========

function searchVehicles() {
    const searchTerm = document.getElementById('searchInput').value;
    const status = document.getElementById('statusFilter').value;
    const sort = document.getElementById('sortFilter').value;

    loadVehicles({ search: searchTerm, status, sort });
}

function filterVehicles() {
    searchVehicles();
}

function sortVehicles() {
    searchVehicles();
}

function refreshData() {
    loadVehicles();
    loadDashboardStats();
    loadTransactions();
    showToast('Data refreshed!', 'success');
}

// ========== Sell Vehicle ==========

function openSellModal(vehicleId) {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return;

    document.getElementById('sellVehicleId').value = vehicleId;
    document.getElementById('finalSellPrice').value = vehicle.selling_price || '';
    document.getElementById('sellModal').classList.add('active');
}

function closeModal() {
    document.getElementById('sellModal').classList.remove('active');
    document.getElementById('sellForm').reset();
}

async function completeSale(e) {
    e.preventDefault();

    const vehicleId = document.getElementById('sellVehicleId').value;
    const saleData = {
        final_sell_price: parseFloat(document.getElementById('finalSellPrice').value),
        buyer_name: document.getElementById('buyerName').value,
        sale_date: document.getElementById('saleDate').value,
        notes: document.getElementById('saleNotes').value
    };

    try {
        const data = await apiRequest(`/vehicles/${vehicleId}/sell`, {
            method: 'POST',
            body: JSON.stringify(saleData)
        });

        const profit = data.data.profit;
        showToast(`Sale completed! Profit: ${formatCurrency(profit)}`, 'success');

        closeModal();
        loadVehicles();
        loadDashboardStats();
        loadTransactions();
    } catch (error) {
        // Error handled by apiRequest
    }
}

// ========== Expenses ==========

function openExpenseModal(vehicleId) {
    document.getElementById('expenseVehicleId').value = vehicleId;
    document.getElementById('expenseModal').classList.add('active');
}

function closeExpenseModal() {
    document.getElementById('expenseModal').classList.remove('active');
    document.getElementById('expenseForm').reset();
}

async function addExpense(e) {
    e.preventDefault();

    const vehicleId = document.getElementById('expenseVehicleId').value;
    const expenseData = {
        expense_type: document.getElementById('expenseType').value,
        amount: parseFloat(document.getElementById('expenseAmount').value),
        description: document.getElementById('expenseDescription').value
    };

    try {
        await apiRequest(`/vehicles/${vehicleId}/expenses`, {
            method: 'POST',
            body: JSON.stringify(expenseData)
        });

        showToast('Expense added successfully!', 'success');
        closeExpenseModal();
        loadVehicles();
    } catch (error) {
        // Error handled by apiRequest
    }
}

// ========== Transactions ==========

async function loadTransactions() {
    try {
        const data = await apiRequest('/transactions');
        transactions = data.data || [];
        renderTransactions();
    } catch (error) {
        document.getElementById('transactionsTable').innerHTML = `
            <tr><td colspan="6" class="empty-state">Failed to load transactions</td></tr>
        `;
    }
}

function renderTransactions() {
    const tbody = document.getElementById('transactionsTable');

    if (transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <div class="empty-state-icon">📊</div>
                    <h3>No Transactions Yet</h3>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td>${new Date(t.transaction_date).toLocaleDateString()}</td>
            <td>${t.vehicleName || 'Unknown Vehicle'}</td>
            <td><span class="transaction-type type-${t.transaction_type}">${t.transaction_type}</span></td>
            <td>${formatCurrency(t.amount)}</td>
            <td>${t.party || 'N/A'}</td>
            <td>
                ${t.profit_loss !== null ? `
                    <span class="${t.profit_loss >= 0 ? 'profit-positive' : 'profit-negative'}">
                        ${t.profit_loss >= 0 ? '+' : ''}${formatCurrency(t.profit_loss)}
                    </span>
                ` : '-'}
            </td>
        </tr>
    `).join('');
}

// ========== Analytics ==========

function updateAnalytics() {
    if (!dashboardStats.monthly_sales) return;

    const salesData = dashboardStats.monthly_sales;
    const maxRevenue = Math.max(...salesData.map(s => s.revenue), 1);

    // Render bar chart
    const barsContainer = document.getElementById('salesBars');
    barsContainer.innerHTML = salesData.slice(0, 6).map(sale => {
        const height = (sale.revenue / maxRevenue) * 100;
        return `
            <div class="bar-item">
                <div class="bar" style="height: ${height}%">
                    <span class="bar-value">${formatCurrency(sale.revenue, 0)}</span>
                </div>
                <span class="bar-label">${sale.month}</span>
            </div>
        `;
    }).join('');

    // Calculate summary stats
    const totalRevenue = salesData.reduce((sum, s) => sum + s.revenue, 0);
    const totalSold = salesData.reduce((sum, s) => sum + s.count, 0);
    const avgProfit = totalSold > 0 ? (dashboardStats.total_profit || 0) / totalSold : 0;
    const sellThroughRate = vehicles.length > 0 
        ? ((dashboardStats.sold || 0) / vehicles.length * 100).toFixed(1)
        : 0;

    document.getElementById('totalRevenue').textContent = formatCurrency(totalRevenue);
    document.getElementById('totalCosts').textContent = formatCurrency(dashboardStats.inventory_value || 0);
    document.getElementById('avgProfit').textContent = formatCurrency(avgProfit);
    document.getElementById('sellThroughRate').textContent = sellThroughRate + '%';
}

// ========== UI Helpers ==========

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    event.target.classList.add('active');
}

function closeDetailsModal() {
    document.getElementById('detailsModal').classList.remove('active');
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show ' + type;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function formatCurrency(value, decimals = 2) {
    if (value === null || value === undefined) return '$0';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    }).format(value);
}

function getStatusColor(status) {
    switch(status) {
        case 'available': return 'var(--neon-green)';
        case 'sold': return 'var(--neon-pink)';
        case 'pending': return 'var(--neon-orange)';
        default: return 'var(--text-secondary)';
    }
}

// Close modals on outside click
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
}
