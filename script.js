/*
 * script.js
 * the brains of this little tracker.
 * nothing fancy — just does what it needs to do.
 */

// DOM Elements
const balance = document.getElementById('total-balance');
const income = document.getElementById('total-income');
const expense = document.getElementById('total-expense');
const list = document.getElementById('transaction-list');
const form = document.getElementById('transaction-form');
const desc = document.getElementById('desc');
const amount = document.getElementById('amount');
const category = document.getElementById('category');
const themeBtn = document.getElementById('theme-btn');
const emptyState = document.getElementById('empty-state');
const itemCount = document.getElementById('item-count');
const chartEmpty = document.getElementById('chart-empty');
const greetingText = document.getElementById('greeting-text');
const toggleIncome = document.getElementById('toggle-income');
const toggleExpense = document.getElementById('toggle-expense');

// State: Load from LocalStorage or start empty
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let transactionType = 'income'; // default to income

// Set a time-based greeting — small human touch
function setGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) {
        greetingText.textContent = 'good morning ☀️';
    } else if (hour < 17) {
        greetingText.textContent = 'good afternoon 👋';
    } else if (hour < 21) {
        greetingText.textContent = 'good evening 🌅';
    } else {
        greetingText.textContent = 'burning the midnight oil? 🌙';
    }
}

// Toggle income/expense type
toggleIncome.addEventListener('click', () => {
    transactionType = 'income';
    toggleIncome.classList.add('active');
    toggleExpense.classList.remove('active');
});

toggleExpense.addEventListener('click', () => {
    transactionType = 'expense';
    toggleExpense.classList.add('active');
    toggleIncome.classList.remove('active');
});

// Rotating tips — feels like a real person wrote these
const tips = [
    "tracking small purchases is the secret. those $4 coffees add up faster than you think.",
    "try the 50/30/20 rule: 50% needs, 30% wants, 20% savings. simple, but it works.",
    "the best budget is one you actually stick to. don't overthink it.",
    "automate your savings — future you will be grateful.",
    "review your spending weekly. 5 minutes now saves headaches later.",
    "unsubscribe from stuff you forgot you signed up for. seriously, go check.",
    "eating out less is the easiest win. meal prep doesn't have to be boring.",
    "an emergency fund isn't optional — it's peace of mind."
];

function setRandomTip() {
    const tipText = document.getElementById('tip-text');
    if (tipText) {
        tipText.textContent = tips[Math.floor(Math.random() * tips.length)];
    }
}

// 1. Update the Dashboard Numbers & List
function updateUI() {
    // Calculate values
    const amounts = transactions.map(t => t.amount);

    const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);
    const inc = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0).toFixed(2);
    const exp = (amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1).toFixed(2);

    // Format numbers nicely — with commas
    balance.innerText = `$${formatNumber(total)}`;
    income.innerText = `$${formatNumber(inc)}`;
    expense.innerText = `$${formatNumber(exp)}`;

    // Update item count
    itemCount.textContent = `${transactions.length} item${transactions.length !== 1 ? 's' : ''}`;

    // Show/hide empty state
    if (transactions.length === 0) {
        emptyState.style.display = 'block';
        list.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        list.style.display = 'block';
    }

    // Update History List
    list.innerHTML = '';
    // Show newest first — more natural
    [...transactions].reverse().forEach((t, index) => {
        const isPositive = t.amount > 0;
        const sign = isPositive ? '+' : '−';
        const item = document.createElement('li');
        // stagger animation delay for each item
        item.style.animationDelay = `${index * 0.05}s`;
        item.innerHTML = `
            <span class="tx-desc">${escapeHTML(t.desc)}</span>
            <span class="tx-category">${t.category}</span>
            <span class="tx-amount ${isPositive ? 'positive' : 'negative'}">${sign}$${formatNumber(Math.abs(t.amount))}</span>
            <span class="delete-btn" onclick="removeTransaction(${t.id})" title="Remove this">✕</span>
        `;
        list.appendChild(item);
    });

    // Handle chart empty state
    const hasExpenses = transactions.some(t => t.amount < 0);
    if (chartEmpty) {
        chartEmpty.style.display = hasExpenses ? 'none' : 'block';
    }

    updateChart();
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Helper: format number with commas
function formatNumber(num) {
    return parseFloat(num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Helper: escape HTML to prevent XSS
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// 2. Add Transaction
function addTransaction(e) {
    e.preventDefault();

    if (!desc.value.trim() || !amount.value) return;

    const amountValue = Math.abs(parseFloat(amount.value));
    const finalAmount = transactionType === 'expense' ? -amountValue : amountValue;

    const newTransaction = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        desc: desc.value.trim(),
        amount: finalAmount,
        category: category.value,
        date: new Date().toISOString()
    };

    transactions.push(newTransaction);
    updateUI();

    // Reset Form
    desc.value = '';
    amount.value = '';

    // Quick visual feedback — button briefly changes
    const btn = document.getElementById('submit-btn');
    btn.textContent = 'added! ✓';
    btn.style.background = '#5a9e6f';
    setTimeout(() => {
        btn.textContent = 'add it →';
        btn.style.background = '';
    }, 1200);
}

// 3. Remove Transaction
function removeTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateUI();
}

// 4. Chart Visualization (Chart.js)
let expenseChart;
function updateChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');

    // Group totals by category for the chart
    const categories = ["Food", "Rent", "Transport", "Other"];
    const categoryLabels = ["🍕 Food", "🏠 Rent", "🚌 Transport", "✨ Other"];
    const categoryData = categories.map(cat => {
        return transactions
            .filter(t => t.category === cat && t.amount < 0)
            .reduce((acc, t) => acc + Math.abs(t.amount), 0);
    });

    // If chart exists, destroy it before creating a new one
    if (expenseChart) expenseChart.destroy();

    // Warm, hand-picked colors that match our palette
    const chartColors = ['#d97756', '#5a9e6f', '#d4a843', '#7b8ba3'];
    const chartHoverColors = ['#c4684b', '#4a8a5f', '#c09838', '#6b7b93'];

    // Check if we're in dark mode
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#a89f94' : '#6b635a';

    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categoryLabels,
            datasets: [{
                data: categoryData,
                backgroundColor: chartColors,
                hoverBackgroundColor: chartHoverColors,
                borderWidth: 2,
                borderColor: isDark ? '#252220' : '#ffffff',
                borderRadius: 4,
                spacing: 3,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 16,
                        usePointStyle: true,
                        pointStyleWidth: 12,
                        font: {
                            family: "'DM Sans', sans-serif",
                            size: 12
                        },
                        color: textColor
                    }
                },
                tooltip: {
                    backgroundColor: isDark ? '#3a3532' : '#2c2926',
                    titleFont: { family: "'DM Sans', sans-serif", weight: '500' },
                    bodyFont: { family: "'DM Sans', sans-serif" },
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            return ` $${formatNumber(context.parsed)}`;
                        }
                    }
                }
            },
            animation: {
                animateRotate: true,
                animateScale: true,
                duration: 600,
                easing: 'easeOutQuart'
            }
        }
    });
}

// 5. Theme Toggle
themeBtn.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        themeBtn.querySelector('.theme-icon').textContent = '🌙';
        themeBtn.querySelector('.theme-label').textContent = 'dark mode';
        localStorage.setItem('theme', 'light');
    } else {
        document.body.setAttribute('data-theme', 'dark');
        themeBtn.querySelector('.theme-icon').textContent = '☀️';
        themeBtn.querySelector('.theme-label').textContent = 'light mode';
        localStorage.setItem('theme', 'dark');
    }
    // Rebuild chart with correct colors
    updateChart();
});

// Load saved theme preference
function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeBtn.querySelector('.theme-icon').textContent = '☀️';
        themeBtn.querySelector('.theme-label').textContent = 'light mode';
    }
}

// Initialize everything
loadTheme();
setGreeting();
setRandomTip();
form.addEventListener('submit', addTransaction);
updateUI();