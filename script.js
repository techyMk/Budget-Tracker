// ---------------------- ELEMENT REFERENCES ----------------------
const menu = document.getElementById('menu');
const menuToggleBtn = document.getElementById('menuToggleBtn');
const closeMenuBtn = document.getElementById('closeMenuBtn');

const showDeletedHistoryBtn = document.getElementById('showDeletedHistoryBtn');
const deletedHistoryContent = document.getElementById('deletedHistoryContent');
const deletedListBody = document.getElementById('deleted-list-body');
const backToMainBtn = document.getElementById('backToMainBtn');

const mainContent = document.getElementById('mainContent');

const nextYearPlanBtn = document.getElementById('nextYearPlanBtn');
const nextYearPlanContent = document.getElementById('nextYearPlanContent');
const backToMainFromPlanBtn = document.getElementById('backToMainFromPlanBtn');
const downloadPlanBtn = document.getElementById('downloadPlanBtn');

const incomeTableBody = document.querySelector('#incomeTable tbody');
const expenseTableBody = document.querySelector('#expenseTable tbody');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const netBalanceEl = document.getElementById('netBalance');

const expenseForm = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const dateInput = document.getElementById('dateInput');
const searchInput = document.getElementById('searchInput');
const balanceEl = document.getElementById('balance');

const aboutBtn = document.getElementById('aboutBtn');
const aboutContent = document.getElementById('aboutContent');
const backToMainFromAbout = document.getElementById('backToMainFromAbout');

const monthlySummaryBtn = document.getElementById('monthlySummaryBtn');
const monthlySummaryContent = document.getElementById('monthlySummaryContent');
const backToMainFromSummary = document.getElementById('backToMainFromSummary');
const summaryMonthInput = document.getElementById('summaryMonth');
const summaryIncomeEl = document.getElementById('summaryIncome');
const summaryExpenseEl = document.getElementById('summaryExpense');
const summaryNetEl = document.getElementById('summaryNet');
const summaryCountEl = document.getElementById('summaryCount');
const monthlyChartCanvas = document.getElementById('monthlyChart');
const monthlyInsights = document.getElementById('monthlyInsights');

const themeToggleBtn = document.getElementById('themeToggle');
const backupBtn = document.getElementById('backupBtn');

const DELETED_KEY = 'deletedData';
const EXPENSE_KEY = 'expenseData';

// ---------------------- LOCAL STORAGE HELPERS ----------------------
function getData() { return JSON.parse(localStorage.getItem(EXPENSE_KEY) || '[]'); }
function setData(data) { localStorage.setItem(EXPENSE_KEY, JSON.stringify(data)); }
function getDeletedData() { return JSON.parse(localStorage.getItem(DELETED_KEY) || '[]'); }
function setDeletedData(data) { localStorage.setItem(DELETED_KEY, JSON.stringify(data)); }

// ---------------------- TOAST ----------------------
function showToast(msg) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ---------------------- EXPENSE MANAGEMENT ----------------------
function renderTransactions(filterMonth = '', searchTerm = '') {
  const data = getData();
  const currentMonth = getCurrentMonth();
  const monthToUse = filterMonth || currentMonth;

  const filtered = data.filter(e =>
    e.date.startsWith(monthToUse) &&
    (!searchTerm || e.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  expenseList.innerHTML = '';
  if (!filtered.length) {
    expenseList.innerHTML = '<tr><td colspan="6" style="text-align:center;">No transactions found.</td></tr>';
    updateBalanceForMonth(monthToUse);
    return;
  }

  filtered.forEach((expense, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${expense.name}</td>
      <td>₹${parseFloat(expense.amount).toFixed(2)}</td>
      <td>${expense.type}</td>
      <td>${expense.category || '-'}</td>
      <td>${expense.date}</td>
      <td><button class="delete-btn" data-index="${index}">🗑</button></td>
    `;
    expenseList.appendChild(row);
  });

  document.querySelectorAll('.delete-btn').forEach((btn, idx) => {
    btn.onclick = () => deleteExpense(idx);
  });

  updateBalanceForMonth(monthToUse);
}

// ✅ Update balance for selected month
function updateBalanceForMonth(month) {
  const data = getData();
  const filtered = data.filter(e => e.date.startsWith(month));
  const total = filtered.reduce((sum, e) =>
    e.type === 'Income' ? sum + parseFloat(e.amount) : sum - parseFloat(e.amount), 0);
  balanceEl.textContent = total.toFixed(2);
}

// ---------------------- ADD EXPENSE ----------------------
function addExpense(expense) {
  const data = getData();
  data.push(expense);
  setData(data);
  renderTransactions(dateInput.value, searchInput.value);
  showToast('Transaction added!');
}

// ---------------------- DELETE EXPENSE ----------------------
function deleteExpense(index) {
  const data = getData();
  if (index < 0 || index >= data.length) return;

  const removed = data.splice(index, 1)[0];
  setData(data);
  renderTransactions(dateInput.value, searchInput.value);
  updateBalanceForMonth(dateInput.value || getCurrentMonth());

  const deleted = getDeletedData();
  deleted.unshift(removed);
  setDeletedData(deleted);

  showToast('Transaction deleted!');
}

// ---------------------- DELETED HISTORY ----------------------
function renderDeletedHistory() {
  const deleted = getDeletedData();
  deletedListBody.innerHTML = '';
  if (!deleted.length) {
    deletedListBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No deleted items.</td></tr>';
    return;
  }

  deleted.forEach((item, i) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.name}</td>
      <td>₹${parseFloat(item.amount).toFixed(2)}</td>
      <td>${item.type}</td>
      <td>${item.category || '-'}</td>
      <td>${item.date}</td>
      <td><button class="permanent-delete-btn">❌</button></td>
    `;
    deletedListBody.appendChild(row);
    row.querySelector('.permanent-delete-btn').addEventListener('click', () => {
      deletePermanently(i);
    });
  });
}

function deletePermanently(index) {
  const deleted = getDeletedData();
  if (index < 0 || index >= deleted.length) return;
  deleted.splice(index, 1);
  setDeletedData(deleted);
  renderDeletedHistory();
  showToast('Deleted permanently!');
}

// ---------------------- NEXT YEAR PLAN ----------------------
function renderNextYearPlan() {
  const data = getData();
  const incomeSummary = {}, expenseSummary = {};
  data.forEach(e => {
    const name = e.name.trim();
    const amount = parseFloat(e.amount);
    if (e.type === 'Income') incomeSummary[name] = (incomeSummary[name] || 0) + amount;
    else expenseSummary[name] = (expenseSummary[name] || 0) + amount;
  });

  incomeTableBody.innerHTML = '';
  expenseTableBody.innerHTML = '';
  let totalIncome = 0, totalExpense = 0;

  for (const [name, amount] of Object.entries(incomeSummary)) {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${name}</td><td>${amount.toFixed(2)}</td>`;
    incomeTableBody.appendChild(row);
    totalIncome += amount;
  }

  for (const [name, amount] of Object.entries(expenseSummary)) {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${name}</td><td>${amount.toFixed(2)}</td>`;
    expenseTableBody.appendChild(row);
    totalExpense += amount;
  }

  totalIncomeEl.textContent = totalIncome.toFixed(2);
  totalExpenseEl.textContent = totalExpense.toFixed(2);
  netBalanceEl.textContent = (totalIncome - totalExpense).toFixed(2);
}

function downloadCSV() {
  const data = getData();
  if (!data.length) { showToast('No data to download'); return; }

  const combinedData = {};
  data.forEach(e => {
    const key = `${e.type}||${e.name.trim()}`;
    combinedData[key] = (combinedData[key] || 0) + parseFloat(e.amount);
  });

  let csv = 'Name,Amount,Type\n';
  for (const [key, amount] of Object.entries(combinedData)) {
    const [type, name] = key.split('||');
    csv += `${name},${amount.toFixed(2)},${type}\n`;
  }

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'next_year_plan.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV downloaded!');
}

// ---------------------- MONTHLY SUMMARY ----------------------
function getCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

let monthlyChart;

function renderMonthlySummary(month) {
  const data = getData();
  const filtered = data.filter(e => e.date.startsWith(month));
  let totalIncome = 0, totalExpense = 0;
  const categorySummary = {};

  filtered.forEach(e => {
    if (e.type === 'Income') totalIncome += parseFloat(e.amount);
    else totalExpense += parseFloat(e.amount);

    const cat = e.category || 'Others';
    categorySummary[cat] = (categorySummary[cat] || 0) + parseFloat(e.amount);
  });

  summaryIncomeEl.textContent = totalIncome.toFixed(2);
  summaryExpenseEl.textContent = totalExpense.toFixed(2);
  summaryNetEl.textContent = (totalIncome - totalExpense).toFixed(2);
  summaryCountEl.textContent = filtered.length;

  const labels = Object.keys(categorySummary);
  const values = Object.values(categorySummary);

  if (monthlyChart) monthlyChart.destroy();
  monthlyChart = new Chart(monthlyChartCanvas, {
    type: 'pie',
    data: { labels, datasets: [{ data: values, backgroundColor: ['#43e97b','#38f9d7','#f7971e','#ffd200','#e74c3c'] }] },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });

  monthlyInsights.innerHTML = totalExpense > totalIncome
    ? '<p>⚠ Spending is higher than income!</p>'
    : '<p>✅ Good job! You saved this month.</p>';
}

// ---------------------- SEARCH & FILTER ----------------------
dateInput.addEventListener('change', () => renderTransactions(dateInput.value, searchInput.value));
searchInput.addEventListener('input', () => renderTransactions(dateInput.value, searchInput.value));

// ---------------------- MENU TOGGLING ----------------------
menuToggleBtn.addEventListener('click', () => menu.classList.toggle('visible'));
closeMenuBtn.addEventListener('click', () => menu.classList.remove('visible'));

// ---------------------- NAVIGATION ----------------------
showDeletedHistoryBtn.addEventListener('click', () => {
  mainContent.classList.add('hidden');
  monthlySummaryContent.classList.add('hidden');
  nextYearPlanContent.classList.add('hidden');
  aboutContent.classList.add('hidden');
  deletedHistoryContent.classList.remove('hidden');
  renderDeletedHistory();
});

backToMainBtn.addEventListener('click', () => {
  deletedHistoryContent.classList.add('hidden');
  mainContent.classList.remove('hidden');
  renderTransactions(dateInput.value, searchInput.value);
});

nextYearPlanBtn.addEventListener('click', () => {
  mainContent.classList.add('hidden');
  monthlySummaryContent.classList.add('hidden');
  deletedHistoryContent.classList.add('hidden');
  aboutContent.classList.add('hidden');
  nextYearPlanContent.classList.remove('hidden');
  renderNextYearPlan();
});

backToMainFromPlanBtn.addEventListener('click', () => {
  nextYearPlanContent.classList.add('hidden');
  mainContent.classList.remove('hidden');
  renderTransactions(dateInput.value, searchInput.value);
});

downloadPlanBtn.addEventListener('click', downloadCSV);

aboutBtn.addEventListener('click', () => {
  mainContent.classList.add('hidden');
  deletedHistoryContent.classList.add('hidden');
  nextYearPlanContent.classList.add('hidden');
  monthlySummaryContent.classList.add('hidden');
  aboutContent.classList.remove('hidden');
  menu.classList.remove('visible');
});

backToMainFromAbout.addEventListener('click', () => {
  aboutContent.classList.add('hidden');
  mainContent.classList.remove('hidden');
  renderTransactions(dateInput.value, searchInput.value);
});

monthlySummaryBtn.addEventListener('click', () => {
  mainContent.classList.add('hidden');
  deletedHistoryContent.classList.add('hidden');
  nextYearPlanContent.classList.add('hidden');
  aboutContent.classList.add('hidden');
  monthlySummaryContent.classList.remove('hidden');
  summaryMonthInput.value = getCurrentMonth();
  renderMonthlySummary(getCurrentMonth());
});

backToMainFromSummary.addEventListener('click', () => {
  monthlySummaryContent.classList.add('hidden');
  mainContent.classList.remove('hidden');
  renderTransactions(dateInput.value, searchInput.value);
});

summaryMonthInput.addEventListener('change', () => {
  renderMonthlySummary(summaryMonthInput.value);
});

// ---------------------- DARK MODE ----------------------
themeToggleBtn.addEventListener('click', () => document.body.classList.toggle('dark-mode'));

// ---------------------- BACKUP ----------------------
backupBtn.addEventListener('click', () => {
  const data = getData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'backup.json';
  a.click();
  showToast('Backup downloaded!');
});

// ---------------------- FORM SUBMISSION ----------------------
expenseForm.addEventListener('submit', e => {
  e.preventDefault();

  const selectedMonth = dateInput.value;
  let dateValue;
  if (selectedMonth) {
    const [year, month] = selectedMonth.split('-');
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    dateValue = `${year}-${month}-${day}`;
  } else {
    dateValue = new Date().toISOString().split('T')[0];
  }

  const expense = {
    name: document.getElementById('expense-name').value,
    amount: parseFloat(document.getElementById('expense-amount').value),
    type: document.getElementById('expense-type').value,
    category: document.getElementById('expense-category').value,
    date: dateValue,
    recurring: document.getElementById('recurring').checked
  };

  addExpense(expense);
  expenseForm.reset();
});

// ---------------------- INITIAL RENDER ----------------------
dateInput.value = getCurrentMonth();
renderTransactions(dateInput.value);
