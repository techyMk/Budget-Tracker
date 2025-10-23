// ---------------------- CONSTANTS & CONFIG ----------------------
const DELETED_KEY = 'deletedData';
const EXPENSE_KEY = 'expenseData';
const THEME_KEY = 'budgetTheme';

// ---------------------- STATE MANAGEMENT ----------------------
let state = {
    expenses: [],
    deleted: [],
    currentPage: 'main',
    currentTheme: 'light'
};

// ---------------------- DOM ELEMENTS ----------------------
const elements = {
    // Navigation
    sideNav: document.getElementById('sideNav'),
    overlay: document.getElementById('overlay'),
    menuToggleBtn: document.getElementById('menuToggleBtn'),
    closeNavBtn: document.getElementById('closeNavBtn'),
    themeToggle: document.getElementById('themeToggle'),
    notificationIcon: document.getElementById('notificationIcon'),
    notificationDot: document.getElementById('notificationDot'),
    
    // Content Sections
    contentSections: document.querySelectorAll('.content-section'),
    navBtns: document.querySelectorAll('.nav-btn'),
    
    // Main Content
    expenseForm: document.getElementById('expense-form'),
    expenseList: document.getElementById('expense-list'),
    dateInput: document.getElementById('dateInput'),
    searchInput: document.getElementById('searchInput'),
    
    // Stats
    navBalance: document.getElementById('navBalance'),
    totalIncomeStat: document.getElementById('totalIncomeStat'),
    totalExpenseStat: document.getElementById('totalExpenseStat'),
    currentBalance: document.getElementById('currentBalance'),
    transactionCount: document.getElementById('transactionCount'),
    
    // Monthly Summary
    summaryMonthInput: document.getElementById('summaryMonth'),
    summaryIncome: document.getElementById('summaryIncome'),
    summaryExpense: document.getElementById('summaryExpense'),
    summaryNet: document.getElementById('summaryNet'),
    summaryCount: document.getElementById('summaryCount'),
    monthlyChart: document.getElementById('monthlyChart'),
    monthlyInsights: document.getElementById('monthlyInsights'),
    
    // Next Year Plan
    incomeTableBody: document.getElementById('incomeTableBody'),
    expenseTableBody: document.getElementById('expenseTableBody'),
    totalIncomePlan: document.getElementById('totalIncomePlan'),
    totalExpensePlan: document.getElementById('totalExpensePlan'),
    netBalancePlan: document.getElementById('netBalancePlan'),
    downloadPlanBtn: document.getElementById('downloadPlanBtn'),
    
    // Deleted History
    deletedListBody: document.getElementById('deleted-list-body'),
    deletedCount: document.getElementById('deletedCount'),
    
    // Backup & Export
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    importFile: document.getElementById('importFile'),
    clearDataBtn: document.getElementById('clearDataBtn'),
    
    // Toast
    toastContainer: document.getElementById('toastContainer')
};

// ---------------------- INITIALIZATION ----------------------
function init() {
    loadData();
    setupEventListeners();
    setupInitialState();
    renderAll();
}

function loadData() {
    state.expenses = JSON.parse(localStorage.getItem(EXPENSE_KEY) || '[]');
    state.deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || '[]');
    state.currentTheme = localStorage.getItem(THEME_KEY) || 'light';
}

function setupEventListeners() {
    // Navigation
    elements.menuToggleBtn.addEventListener('click', toggleSideNav);
    elements.closeNavBtn.addEventListener('click', toggleSideNav);
    elements.overlay.addEventListener('click', toggleSideNav);
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Navigation buttons
    elements.navBtns.forEach(btn => {
        btn.addEventListener('click', () => navigateTo(btn.dataset.page));
    });
    
    // Main Content
    elements.expenseForm.addEventListener('submit', handleAddExpense);
    elements.dateInput.addEventListener('change', handleFilterChange);
    elements.searchInput.addEventListener('input', handleFilterChange);
    
    // Monthly Summary
    elements.summaryMonthInput.addEventListener('change', handleSummaryMonthChange);
    
    // Next Year Plan
    elements.downloadPlanBtn.addEventListener('click', downloadPlanCSV);
    
    // Backup & Export
    elements.exportJsonBtn.addEventListener('click', exportAsJSON);
    elements.exportCsvBtn.addEventListener('click', exportAsCSV);
    elements.importFile.addEventListener('change', handleImport);
    elements.clearDataBtn.addEventListener('click', clearAllData);
}

function setupInitialState() {
    // Set theme
    document.documentElement.setAttribute('data-theme', state.currentTheme);
    updateThemeIcon();
    
    // Set current month
    const currentMonth = getCurrentMonth();
    elements.dateInput.value = currentMonth;
    elements.summaryMonthInput.value = currentMonth;
}

// ---------------------- DATA MANAGEMENT ----------------------
function saveData() {
    localStorage.setItem(EXPENSE_KEY, JSON.stringify(state.expenses));
    localStorage.setItem(DELETED_KEY, JSON.stringify(state.deleted));
    localStorage.setItem(THEME_KEY, state.currentTheme);
}

// ---------------------- NAVIGATION ----------------------
function toggleSideNav() {
    elements.sideNav.classList.toggle('active');
    elements.overlay.classList.toggle('active');
    document.body.style.overflow = elements.sideNav.classList.contains('active') ? 'hidden' : '';
}

function navigateTo(page) {
    // Update active nav button
    elements.navBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
    });
    
    // Show target section
    elements.contentSections.forEach(section => {
        section.classList.toggle('active', section.id === `${page}Content`);
    });
    
    // Render section-specific content
    switch(page) {
        case 'monthlySummary':
            renderMonthlySummary();
            break;
        case 'nextYearPlan':
            renderNextYearPlan();
            break;
        case 'deletedHistory':
            renderDeletedHistory();
            break;
        case 'backup':
            // No special rendering needed
            break;
    }
    
    // Close side nav on mobile
    if (window.innerWidth <= 768) {
        toggleSideNav();
    }
}

// ---------------------- THEME MANAGEMENT ----------------------
function toggleTheme() {
    state.currentTheme = state.currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.currentTheme);
    updateThemeIcon();
    saveData();
}

function updateThemeIcon() {
    const icon = elements.themeToggle.querySelector('i');
    icon.className = state.currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
}

// ---------------------- TRANSACTION MANAGEMENT ----------------------
function handleAddExpense(e) {
    e.preventDefault();
    
    const formData = new FormData(elements.expenseForm);
    const selectedMonth = elements.dateInput.value;
    
    let dateValue;
    if (selectedMonth) {
        const [year, month] = selectedMonth.split('-');
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        dateValue = `${year}-${month}-${day}`;
    } else {
        dateValue = new Date().toISOString().split('T')[0];
    }
    
    const transaction = {
        id: Date.now().toString(),
        name: formData.get('expense-name') || document.getElementById('expense-name').value,
        amount: parseFloat(formData.get('expense-amount') || document.getElementById('expense-amount').value),
        type: formData.get('expense-type') || document.getElementById('expense-type').value,
        category: formData.get('expense-category') || document.getElementById('expense-category').value,
        date: dateValue,
        recurring: document.getElementById('recurring').checked,
        createdAt: new Date().toISOString()
    };
    
    state.expenses.push(transaction);
    saveData();
    renderAll();
    elements.expenseForm.reset();
    showToast('Transaction added successfully!', 'success');
}

function deleteTransaction(id) {
    const index = state.expenses.findIndex(exp => exp.id === id);
    if (index === -1) return;
    
    const [deletedTransaction] = state.expenses.splice(index, 1);
    state.deleted.unshift({...deletedTransaction, deletedAt: new Date().toISOString()});
    
    saveData();
    renderAll();
    showToast('Transaction moved to deleted items', 'warning');
    
    // Show undo option
    showUndoToast(deletedTransaction);
}

function restoreTransaction(id) {
    const index = state.deleted.findIndex(exp => exp.id === id);
    if (index === -1) return;
    
    const [restoredTransaction] = state.deleted.splice(index, 1);
    const { deletedAt, ...transaction } = restoredTransaction;
    state.expenses.push(transaction);
    
    saveData();
    renderAll();
    showToast('Transaction restored successfully!', 'success');
}

function deletePermanently(id) {
    const index = state.deleted.findIndex(exp => exp.id === id);
    if (index === -1) return;
    
    state.deleted.splice(index, 1);
    saveData();
    renderDeletedHistory();
    showToast('Transaction permanently deleted', 'error');
}

// ---------------------- RENDERING FUNCTIONS ----------------------
function renderAll() {
    renderMainContent();
    updateStats();
}

function renderMainContent() {
    const filterMonth = elements.dateInput.value;
    const searchTerm = elements.searchInput.value.toLowerCase();
    
    const filtered = state.expenses.filter(exp => 
        exp.date.startsWith(filterMonth) &&
        (!searchTerm || exp.name.toLowerCase().includes(searchTerm))
    );
    
    elements.expenseList.innerHTML = '';
    
    if (filtered.length === 0) {
        elements.expenseList.innerHTML = `
            <tr>
                <td colspan="6" class="no-data">
                    <i class="fas fa-receipt"></i>
                    <p>No transactions found</p>
                </td>
            </tr>
        `;
        return;
    }
    
    filtered.forEach(expense => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="transaction-name">
                    <strong>${expense.name}</strong>
                    ${expense.recurring ? '<span class="recurring-badge"><i class="fas fa-redo"></i></span>' : ''}
                </div>
            </td>
            <td class="amount ${expense.type.toLowerCase()}">₹${expense.amount.toFixed(2)}</td>
            <td><span class="type-badge ${expense.type.toLowerCase()}">${expense.type}</span></td>
            <td>${expense.category || '-'}</td>
            <td>${formatDate(expense.date)}</td>
            <td>
                <button class="action-btn delete" onclick="deleteTransaction('${expense.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        elements.expenseList.appendChild(row);
    });
    
    elements.transactionCount.textContent = `${filtered.length} transactions`;
}

function renderDeletedHistory() {
    elements.deletedListBody.innerHTML = '';
    
    if (state.deleted.length === 0) {
        elements.deletedListBody.innerHTML = `
            <tr>
                <td colspan="6" class="no-data">
                    <i class="fas fa-trash"></i>
                    <p>No deleted transactions</p>
                </td>
            </tr>
        `;
        elements.deletedCount.textContent = '0 items';
        return;
    }
    
    state.deleted.forEach(expense => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${expense.name}</td>
            <td class="amount ${expense.type.toLowerCase()}">₹${expense.amount.toFixed(2)}</td>
            <td><span class="type-badge ${expense.type.toLowerCase()}">${expense.type}</span></td>
            <td>${expense.category || '-'}</td>
            <td>${formatDate(expense.date)}</td>
            <td>
                <button class="action-btn restore" onclick="restoreTransaction('${expense.id}')" title="Restore">
                    <i class="fas fa-undo"></i>
                </button>
                <button class="action-btn delete" onclick="deletePermanently('${expense.id}')" title="Delete Permanently">
                    <i class="fas fa-times"></i>
                </button>
            </td>
        `;
        elements.deletedListBody.appendChild(row);
    });
    
    elements.deletedCount.textContent = `${state.deleted.length} items`;
}

function renderMonthlySummary() {
    const month = elements.summaryMonthInput.value;
    const filtered = state.expenses.filter(exp => exp.date.startsWith(month));
    
    let totalIncome = 0;
    let totalExpense = 0;
    const categorySummary = {};
    
    filtered.forEach(expense => {
        const amount = expense.amount;
        if (expense.type === 'Income') {
            totalIncome += amount;
        } else {
            totalExpense += amount;
        }
        
        const category = expense.category || 'Uncategorized';
        categorySummary[category] = (categorySummary[category] || 0) + amount;
    });
    
    // Update summary elements
    elements.summaryIncome.textContent = totalIncome.toFixed(2);
    elements.summaryExpense.textContent = totalExpense.toFixed(2);
    elements.summaryNet.textContent = (totalIncome - totalExpense).toFixed(2);
    elements.summaryCount.textContent = filtered.length;
    
    // Update chart
    renderMonthlyChart(categorySummary);
    
    // Update insights
    updateMonthlyInsights(totalIncome, totalExpense);
}

function renderMonthlyChart(categoryData) {
    const ctx = elements.monthlyChart.getContext('2d');
    
    // Destroy existing chart
    if (window.monthlyChartInstance) {
        window.monthlyChartInstance.destroy();
    }
    
    const labels = Object.keys(categoryData);
    const data = Object.values(categoryData);
    const backgroundColors = [
        '#667eea', '#764ba2', '#f093fb', '#f5576c',
        '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
        '#f7971e', '#ffd200', '#e74c3c', '#fd746c'
    ];
    
    window.monthlyChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                }
            },
            cutout: '60%'
        }
    });
}

function renderNextYearPlan() {
    const incomeSummary = {};
    const expenseSummary = {};
    
    state.expenses.forEach(expense => {
        const name = expense.name.trim();
        const amount = expense.amount;
        
        if (expense.type === 'Income') {
            incomeSummary[name] = (incomeSummary[name] || 0) + amount;
        } else {
            expenseSummary[name] = (expenseSummary[name] || 0) + amount;
        }
    });
    
    // Render income table
    elements.incomeTableBody.innerHTML = '';
    let totalIncome = 0;
    for (const [name, amount] of Object.entries(incomeSummary)) {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${name}</td><td>₹${amount.toFixed(2)}</td>`;
        elements.incomeTableBody.appendChild(row);
        totalIncome += amount;
    }
    
    // Render expense table
    elements.expenseTableBody.innerHTML = '';
    let totalExpense = 0;
    for (const [name, amount] of Object.entries(expenseSummary)) {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${name}</td><td>₹${amount.toFixed(2)}</td>`;
        elements.expenseTableBody.appendChild(row);
        totalExpense += amount;
    }
    
    // Update totals
    elements.totalIncomePlan.textContent = totalIncome.toFixed(2);
    elements.totalExpensePlan.textContent = totalExpense.toFixed(2);
    elements.netBalancePlan.textContent = (totalIncome - totalExpense).toFixed(2);
}

// ---------------------- STATS & UPDATES ----------------------
function updateStats() {
    const currentMonth = elements.dateInput.value;
    const filtered = state.expenses.filter(exp => exp.date.startsWith(currentMonth));
    
    let totalIncome = 0;
    let totalExpense = 0;
    
    filtered.forEach(expense => {
        if (expense.type === 'Income') {
            totalIncome += expense.amount;
        } else {
            totalExpense += expense.amount;
        }
    });
    
    const balance = totalIncome - totalExpense;
    
    // Update all balance displays
    elements.navBalance.textContent = balance.toFixed(2);
    elements.currentBalance.textContent = balance.toFixed(2);
    elements.totalIncomeStat.textContent = totalIncome.toFixed(2);
    elements.totalExpenseStat.textContent = totalExpense.toFixed(2);
}

function updateMonthlyInsights(income, expense) {
    const net = income - expense;
    elements.monthlyInsights.className = 'insights-card';
    
    if (net < 0) {
        elements.monthlyInsights.classList.add('warning');
        elements.monthlyInsights.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Budget Alert</h3>
            <p>Your expenses exceeded your income by ₹${Math.abs(net).toFixed(2)} this month.</p>
        `;
    } else if (net === 0) {
        elements.monthlyInsights.innerHTML = `
            <i class="fas fa-balance-scale"></i>
            <h3>Balanced Budget</h3>
            <p>Your income and expenses are perfectly balanced this month.</p>
        `;
    } else {
        elements.monthlyInsights.classList.add('success');
        elements.monthlyInsights.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <h3>Great Job!</h3>
            <p>You saved ₹${net.toFixed(2)} this month. Keep it up!</p>
        `;
    }
}

// ---------------------- UTILITY FUNCTIONS ----------------------
function getCurrentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${getToastIcon(type)}"></i>
        <span>${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getToastIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function showUndoToast(transaction) {
    const toast = document.createElement('div');
    toast.className = 'toast warning';
    toast.innerHTML = `
        <i class="fas fa-undo"></i>
        <span>Transaction deleted</span>
        <button class="btn-secondary" onclick="undoDelete('${transaction.id}', this.parentElement)">Undo</button>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }
    }, 5000);
}

function undoDelete(id, toastElement) {
    restoreTransaction(id);
    if (toastElement) {
        toastElement.remove();
    }
}

// ---------------------- EVENT HANDLERS ----------------------
function handleFilterChange() {
    renderMainContent();
    updateStats();
}

function handleSummaryMonthChange() {
    renderMonthlySummary();
}

// ---------------------- EXPORT/IMPORT FUNCTIONS ----------------------
function exportAsJSON() {
    const data = {
        expenses: state.expenses,
        exportedAt: new Date().toISOString(),
        version: '1.0'
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `budget-backup-${getCurrentMonth()}.json`);
    showToast('Data exported as JSON successfully!', 'success');
}

function exportAsCSV() {
    if (state.expenses.length === 0) {
        showToast('No data to export', 'warning');
        return;
    }
    
    const headers = ['Name', 'Amount', 'Type', 'Category', 'Date', 'Recurring'];
    const csvData = state.expenses.map(exp => [
        `"${exp.name}"`,
        exp.amount,
        exp.type,
        exp.category || '',
        exp.date,
        exp.recurring ? 'Yes' : 'No'
    ]);
    
    const csvContent = [headers, ...csvData]
        .map(row => row.join(','))
        .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    downloadBlob(blob, `budget-export-${getCurrentMonth()}.csv`);
    showToast('Data exported as CSV successfully!', 'success');
}

function downloadPlanCSV() {
    const incomeSummary = {};
    const expenseSummary = {};
    
    state.expenses.forEach(expense => {
        const name = expense.name.trim();
        const amount = expense.amount;
        
        if (expense.type === 'Income') {
            incomeSummary[name] = (incomeSummary[name] || 0) + amount;
        } else {
            expenseSummary[name] = (expenseSummary[name] || 0) + amount;
        }
    });
    
    let csvContent = 'Type,Name,Amount\n';
    
    // Add income entries
    for (const [name, amount] of Object.entries(incomeSummary)) {
        csvContent += `Income,"${name}",${amount.toFixed(2)}\n`;
    }
    
    // Add expense entries
    for (const [name, amount] of Object.entries(expenseSummary)) {
        csvContent += `Expense,"${name}",${amount.toFixed(2)}\n`;
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    downloadBlob(blob, `next-year-plan-${getCurrentMonth()}.csv`);
    showToast('Next year plan downloaded!', 'success');
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const content = e.target.result;
            let importedData;
            
            if (file.name.endsWith('.json')) {
                importedData = JSON.parse(content);
                if (importedData.expenses && Array.isArray(importedData.expenses)) {
                    state.expenses = importedData.expenses;
                } else {
                    state.expenses = importedData;
                }
            } else if (file.name.endsWith('.csv')) {
                state.expenses = parseCSV(content);
            } else {
                throw new Error('Unsupported file format');
            }
            
            saveData();
            renderAll();
            showToast('Data imported successfully!', 'success');
        } catch (error) {
            showToast('Error importing file: ' + error.message, 'error');
        }
    };
    
    reader.readAsText(file);
    event.target.value = ''; // Reset file input
}

function parseCSV(csvContent) {
    const lines = csvContent.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    return lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.replace(/^"|"$/g, '').trim());
        const expense = {};
        
        headers.forEach((header, index) => {
            if (header === 'amount') {
                expense[header] = parseFloat(values[index]) || 0;
            } else if (header === 'recurring') {
                expense[header] = values[index].toLowerCase() === 'yes';
            } else {
                expense[header] = values[index];
            }
        });
        
        return {
            id: Date.now().toString() + Math.random(),
            name: expense.name || 'Imported Transaction',
            amount: expense.amount || 0,
            type: expense.type || 'Expense',
            category: expense.category || 'Others',
            date: expense.date || new Date().toISOString().split('T')[0],
            recurring: expense.recurring || false,
            createdAt: new Date().toISOString()
        };
    });
}

function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        state.expenses = [];
        state.deleted = [];
        saveData();
        renderAll();
        showToast('All data has been cleared', 'warning');
    }
}

// ---------------------- INITIALIZE APP ----------------------
document.addEventListener('DOMContentLoaded', init);