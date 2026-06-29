document.addEventListener('DOMContentLoaded', () => {
    // --- AUTH CHECK & CURRENT USER ---
    const currentUser = sessionStorage.getItem('currentUser');
    if (!sessionStorage.getItem('isLoggedIn') || !currentUser) {
        window.location.replace('login.html');
        return;
    }

    // --- STATE MANAGEMENT ---
    let state = {
        user: {
            username: currentUser,
            name: currentUser,
            currency: 'USD',
        },
        transactions: [],
        activeFilter: 'all',
        settings: {
            darkMode: false,
        },
    };

    const saveState = () => {
        localStorage.setItem(`finTrackState_${currentUser}`, JSON.stringify(state));
    };

    const loadState = () => {
        const savedState = localStorage.getItem(`finTrackState_${currentUser}`);
        if (savedState) {
            try {
                state = JSON.parse(savedState);
            } catch (e) {
                console.error("Failed to parse state, initializing default state", e);
            }
        } else {
            // Default initial state for this user
            state = {
                user: {
                    username: currentUser,
                    name: currentUser,
                    currency: 'USD',
                },
                transactions: [],
                activeFilter: 'all',
                settings: {
                    darkMode: false,
                },
            };
            saveState();
        }
    };

    // --- SELECTORS ---
    const balanceAmountEl = document.getElementById('balance-amount');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const totalTransactionsEl = document.getElementById('total-transactions');
    const transactionListEl = document.getElementById('transaction-list');
    const addTransactionBtn = document.getElementById('add-transaction-btn');
    const transactionModal = document.getElementById('add-transaction-modal');
    const cancelBtn = document.getElementById('cancel-btn');
    const modalCloseXBtn = document.getElementById('modal-close-x-btn');
    const transactionForm = document.getElementById('transaction-form');
    const navLinks = document.querySelector('.navbar-nav');
    const pages = document.querySelectorAll('main > section');
    const filterButtons = document.querySelector('.filter-buttons');
    const logoutBtn = document.getElementById('logout-btn');
    const welcomeMessageEl = document.getElementById('welcome-message');
    const profileInitialsEl = document.getElementById('profile-initials');
    const currentDateDisplayEl = document.getElementById('current-date-display');
    const modalAmountSymbolEl = document.getElementById('modal-amount-symbol');

    // Form inputs
    const formDate = document.getElementById('date');
    const cashFlowChartEl = document.getElementById('cashFlowChart');
    const categoryChartEl = document.getElementById('categoryChart');
    const categoryChartPlaceholder = document.getElementById('category-chart-placeholder');
    
    // Settings inputs
    const displayNameInput = document.getElementById('display-name');
    const currencySelect = document.getElementById('currency-select');
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    const resetAppBtn = document.getElementById('reset-app-btn');
    const bodyEl = document.body;
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const exportJsonBtn = document.getElementById('export-json-btn');
    const importJsonBtn = document.getElementById('import-json-btn');
    const importJsonInput = document.getElementById('import-json-input');

    // --- CURRENCY SYMBOL MAPPING ---
    const currencySymbols = {
        USD: '$',
        EUR: '€',
        GBP: '£',
        INR: '₹',
        JPY: '¥'
    };

    // --- HELPER FUNCTIONS ---
    const formatCurrency = (amount, currency = 'USD') => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
        }).format(amount);
    };

    const updateDateDisplay = () => {
        if (currentDateDisplayEl) {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            currentDateDisplayEl.querySelector('span').textContent = new Date().toLocaleDateString('en-US', options);
        }
    };

    const updateProfileBadge = () => {
        if (profileInitialsEl) {
            const name = state.user.name || state.user.username || currentUser;
            const initials = name.split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase();
            profileInitialsEl.textContent = initials || name.substring(0, 2).toUpperCase();
        }
    };

    // --- CHARTS ---
    let cashFlowChartInstance = null;
    let categoryChartInstance = null;

    // --- RENDER FUNCTIONS ---
    const renderWelcomeMessage = () => {
        if (welcomeMessageEl) {
            const name = state.user.name || state.user.username || currentUser;
            welcomeMessageEl.textContent = `Welcome back, ${name}!`;
        }
    };

    const renderCards = () => {
        const income = state.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const expense = state.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const balance = income - expense;

        balanceAmountEl.textContent = formatCurrency(balance, state.user.currency);
        totalIncomeEl.textContent = formatCurrency(income, state.user.currency);
        totalExpenseEl.textContent = formatCurrency(expense, state.user.currency);
        totalTransactionsEl.textContent = state.transactions.length;
    };

    const renderTable = () => {
        transactionListEl.innerHTML = ''; // Clear existing table rows

        const filteredTransactions = state.transactions.filter(t => {
            if (state.activeFilter === 'all') return true;
            return t.type === state.activeFilter;
        });

        if (filteredTransactions.length === 0) {
            transactionListEl.innerHTML = `<tr><td colspan="5" class="table-empty-state">No transactions recorded yet.</td></tr>`;
            return;
        }

        // Sort transactions by date, newest first
        const sortedTransactions = filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Category icon mapper
        const categoryIcons = {
            'Salary': 'ri-money-dollar-box-line',
            'Business': 'ri-briefcase-line',
            'Gifts': 'ri-gift-line',
            'Investments': 'ri-line-chart-line',
            'Food & Dining': 'ri-restaurant-line',
            'Shopping': 'ri-shopping-bag-line',
            'Recharge & Bills': 'ri-bill-line',
            'Petrol & Auto': 'ri-car-line',
            'Utilities': 'ri-flashlight-line',
            'Entertainment': 'ri-film-line',
            'Other': 'ri-box-3-line'
        };

        sortedTransactions.forEach(t => {
            const row = document.createElement('tr');
            const amountClass = t.type === 'income' ? 'text-green font-bold' : 'text-red font-bold';
            const typeBadge = t.type === 'income' ? 'badge-income' : 'badge-expense';
            const iconClass = categoryIcons[t.category] || 'ri-box-3-line';
            
            row.innerHTML = `
                <td>
                    <div class="table-date-cell">
                        <i class="ri-time-line text-light"></i>
                        <span>${new Date(t.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})}</span>
                    </div>
                </td>
                <td><span class="table-description">${t.description}</span></td>
                <td>
                    <span class="badge ${typeBadge}">
                        <i class="${iconClass}"></i> ${t.category}
                    </span>
                </td>
                <td class="${amountClass}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, state.user.currency)}</td>
                <td>
                    <button class="btn btn-danger btn-sm btn-delete" data-id="${t.id}" title="Delete transaction">
                        <i class="ri-delete-bin-line"></i>
                    </button>
                </td>
            `;
            transactionListEl.appendChild(row);
        });
    };

    const renderCharts = () => {
        if (typeof Chart === 'undefined') {
            console.error("Chart.js is not loaded.");
            return;
        }

        const isDark = state.settings.darkMode;
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)';
        const textColor = isDark ? '#9ca3af' : '#6b7280';
        const activeCurrency = state.user.currency;

        // --- CHART 1: CASH FLOW TREND ---
        if (cashFlowChartInstance) {
            cashFlowChartInstance.destroy();
        }

        // Group transactions by date
        const dataByDate = state.transactions.reduce((acc, t) => {
            const date = new Date(t.date).toLocaleDateString('en-CA'); // YYYY-MM-DD
            if (!acc[date]) {
                acc[date] = { income: 0, expense: 0 };
            }
            if (t.type === 'income') {
                acc[date].income += t.amount;
            } else {
                acc[date].expense += t.amount;
            }
            return acc;
        }, {});

        const sortedDates = Object.keys(dataByDate).sort();
        const labels = sortedDates.map(date => new Date(date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}));
        const incomeData = sortedDates.map(date => dataByDate[date].income);
        const expenseData = sortedDates.map(date => dataByDate[date].expense);

        if (cashFlowChartEl) {
            const ctx1 = cashFlowChartEl.getContext('2d');
            cashFlowChartInstance = new Chart(ctx1, {
                type: 'bar',
                data: {
                    labels: labels.length ? labels : ['No Data'],
                    datasets: [
                        {
                            label: 'Income',
                            data: incomeData.length ? incomeData : [0],
                            backgroundColor: 'rgba(16, 185, 129, 0.85)', // Emerald
                            borderRadius: 6,
                            borderWidth: 0,
                            barPercentage: 0.6
                        },
                        {
                            label: 'Expense',
                            data: expenseData.length ? expenseData : [0],
                            backgroundColor: 'rgba(244, 63, 94, 0.85)', // Rose
                            borderRadius: 6,
                            borderWidth: 0,
                            barPercentage: 0.6
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: {
                                color: textColor,
                                font: { family: 'Plus Jakarta Sans', size: 12, weight: '500' }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    let label = context.dataset.label || '';
                                    if (label) {
                                        label += ': ';
                                    }
                                    if (context.parsed.y !== null) {
                                        label += formatCurrency(context.parsed.y, activeCurrency);
                                    }
                                    return label;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: 'transparent' },
                            ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 } }
                        },
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            ticks: {
                                color: textColor,
                                font: { family: 'Plus Jakarta Sans', size: 11 },
                                callback: function(value) {
                                    return formatCurrency(value, activeCurrency).split('.')[0]; // Whole numbers
                                }
                            }
                        }
                    }
                }
            });
        }

        // --- CHART 2: CATEGORY BREAKDOWN ---
        if (categoryChartInstance) {
            categoryChartInstance.destroy();
        }

        const expenses = state.transactions.filter(t => t.type === 'expense');

        if (expenses.length === 0) {
            if (categoryChartPlaceholder) categoryChartPlaceholder.classList.remove('hidden');
            if (categoryChartEl) categoryChartEl.classList.add('hidden');
        } else {
            if (categoryChartPlaceholder) categoryChartPlaceholder.classList.add('hidden');
            if (categoryChartEl) categoryChartEl.classList.remove('hidden');

            const dataByCategory = expenses.reduce((acc, t) => {
                acc[t.category] = (acc[t.category] || 0) + t.amount;
                return acc;
            }, {});

            const catLabels = Object.keys(dataByCategory);
            const catValues = Object.values(dataByCategory);

            // Vibrant Category Palette
            const catColors = {
                'Food & Dining': '#f59e0b',    // Amber
                'Shopping': '#3b82f6',         // Blue
                'Recharge & Bills': '#8b5cf6', // Violet
                'Petrol & Auto': '#ec4899',    // Pink
                'Utilities': '#06b6d4',        // Cyan
                'Entertainment': '#ff007f',    // Magenta
                'Other': '#6b7280'             // Gray
            };

            const bgColors = catLabels.map(label => catColors[label] || '#4f46e5');

            if (categoryChartEl) {
                const ctx2 = categoryChartEl.getContext('2d');
                categoryChartInstance = new Chart(ctx2, {
                    type: 'doughnut',
                    data: {
                        labels: catLabels,
                        datasets: [{
                            data: catValues,
                            backgroundColor: bgColors,
                            borderWidth: isDark ? 2 : 1,
                            borderColor: isDark ? '#111b27' : '#ffffff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '65%',
                        plugins: {
                            legend: {
                                position: window.innerWidth < 576 ? 'bottom' : 'right',
                                labels: {
                                    color: textColor,
                                    boxWidth: 12,
                                    font: { family: 'Plus Jakarta Sans', size: 11, weight: '500' }
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        const value = context.raw || 0;
                                        return ` ${context.label}: ${formatCurrency(value, activeCurrency)}`;
                                    }
                                }
                            }
                        }
                    }
                });
            }
        }
    };

    // Master update UI
    const updateUI = () => {
        renderWelcomeMessage();
        renderCards();
        renderTable();
        renderCharts();
        updateProfileBadge();
        updateDateDisplay();
    };

    const applyTheme = () => {
        if (state.settings.darkMode) {
            bodyEl.classList.add('dark-mode');
        } else {
            bodyEl.classList.remove('dark-mode');
        }
        updateUI();
    };

    const loadSettings = () => {
        displayNameInput.value = state.user.name || state.user.username;
        currencySelect.value = state.user.currency;
        darkModeToggle.checked = state.settings.darkMode;
        
        // Update currency display symbol in modal amount prefix input
        if (modalAmountSymbolEl) {
            modalAmountSymbolEl.textContent = currencySymbols[state.user.currency] || '$';
        }
    };

    // --- UI NAVIGATION & MODALS ---
    const showPage = (pageId) => {
        pages.forEach(page => {
            page.classList.add('hidden');
            page.style.opacity = 0;
        });

        const activePage = document.getElementById(pageId);
        if (activePage) {
            activePage.classList.remove('hidden');
            gsap.fromTo(activePage, 
                { opacity: 0, y: 15 }, 
                { duration: 0.3, opacity: 1, y: 0, clearProps: 'all' }
            );
        }

        navLinks.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === pageId) {
                link.classList.add('active');
            }
        });
    };

    // Dynamically filter categories inside Add modal depending on Income/Expense type
    const categorySelect = document.getElementById('category');
    const updateCategoryOptions = () => {
        const selectedType = transactionForm.querySelector('input[name="type"]:checked').value;
        const options = categorySelect.querySelectorAll('option');
        let firstVisibleSet = false;
        
        options.forEach(opt => {
            if (selectedType === 'income') {
                if (opt.classList.contains('cat-income')) {
                    opt.style.display = 'block';
                    if (!firstVisibleSet) {
                        opt.selected = true;
                        firstVisibleSet = true;
                    }
                } else {
                    opt.style.display = 'none';
                }
            } else { // expense
                if (opt.classList.contains('cat-expense')) {
                    opt.style.display = 'block';
                    if (!firstVisibleSet) {
                        opt.selected = true;
                        firstVisibleSet = true;
                    }
                } else {
                    opt.style.display = 'none';
                }
            }
        });
    };

    const openModal = () => {
        transactionModal.classList.remove('hidden');
        // Transition modal content
        gsap.fromTo('.modal-content', { scale: 0.9, opacity: 0 }, { duration: 0.25, scale: 1, opacity: 1, ease: 'back.out(1.5)' });
        
        // Set default date to today in client's time zone YYYY-MM-DD
        formDate.value = new Date().toISOString().split('T')[0];
        
        // Match amount symbol label with profile currency preference
        if (modalAmountSymbolEl) {
            modalAmountSymbolEl.textContent = currencySymbols[state.user.currency] || '$';
        }
        
        updateCategoryOptions(); // Sync category options immediately
    };

    const closeModal = () => {
        gsap.to('.modal-content', {
            duration: 0.2,
            scale: 0.9,
            opacity: 0,
            onComplete: () => {
                transactionModal.classList.add('hidden');
                transactionForm.reset();
            }
        });
    };

    // --- DATA IMPORT / EXPORT ---
    const exportToCSV = () => {
        if (state.transactions.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Data',
                text: 'There are no transactions to export.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }

        const headers = ['Date', 'Type', 'Description', 'Category', 'Amount'];
        const csvRows = [
            headers.join(','),
            ...state.transactions.map(t => {
                const row = [
                    new Date(t.date).toLocaleDateString(),
                    t.type,
                    `"${t.description.replace(/"/g, '""')}"`, // Handle embedded quotes
                    t.category,
                    t.amount
                ];
                return row.join(',');
            })
        ];

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `fintrack-pro-${currentUser}-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const exportToJSON = () => {
        const jsonString = JSON.stringify(state, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `fintrack-pro-backup-${currentUser}-${new Date().toISOString().split('T')[0]}.json`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const importFromJSON = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedState = JSON.parse(e.target.result);
                // Schema validation checks
                if (importedState.user && Array.isArray(importedState.transactions)) {
                    // Force the imported state username to current username for consistency
                    importedState.user.username = currentUser;
                    if (!importedState.user.name) importedState.user.name = currentUser;
                    
                    state = importedState;
                    saveState();
                    
                    Swal.fire({
                        icon: 'success',
                        title: 'Import Complete',
                        text: 'Your financial logs have been restored.',
                        confirmButtonColor: '#4f46e5'
                    }).then(() => {
                        location.reload();
                    });
                } else {
                    throw new Error('Invalid file schema.');
                }
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'Import Failed',
                    text: 'The selected backup file is corrupted or formatted incorrectly.',
                    confirmButtonColor: '#4f46e5'
                });
            }
        };
        reader.readAsText(file);
        importJsonInput.value = ''; // Reset input selection
    };

    // --- MAIN EVENT LISTENERS ---
    const bindAppEventListeners = () => {
        // Modal toggles
        addTransactionBtn.addEventListener('click', openModal);
        cancelBtn.addEventListener('click', closeModal);
        if (modalCloseXBtn) modalCloseXBtn.addEventListener('click', closeModal);
        
        transactionModal.addEventListener('click', (e) => {
            if (e.target === transactionModal) closeModal();
        });

        // Type select triggers option filters
        const typeRadios = transactionForm.querySelectorAll('input[name="type"]');
        typeRadios.forEach(radio => radio.addEventListener('change', updateCategoryOptions));

        // Add Transaction Form
        transactionForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(transactionForm);
            const type = formData.get('type');
            const description = formData.get('description').trim();
            const amount = parseFloat(formData.get('amount'));
            const date = formData.get('date');
            const category = formData.get('category');

            if (!type || !description || isNaN(amount) || amount <= 0 || !date || !category) {
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Error',
                    text: 'Please input correct fields. Amount must be positive.',
                    confirmButtonColor: '#4f46e5'
                });
                return;
            }

            const newTransaction = {
                id: Date.now(),
                type,
                description,
                amount,
                date,
                category,
            };

            state.transactions.push(newTransaction);
            saveState();
            
            Swal.fire({
                icon: 'success',
                title: 'Transaction Saved',
                showConfirmButton: false,
                timer: 1200
            });
            
            updateUI();
            closeModal();
        });

        // Navigation
        navLinks.addEventListener('click', (e) => {
            const link = e.target.closest('.nav-link');
            if (link) {
                e.preventDefault();
                showPage(link.dataset.page);
            }
        });

        // Transaction Delete Button (event delegation bug fixed)
        transactionListEl.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.btn-delete');
            if (deleteBtn) {
                const id = parseInt(deleteBtn.dataset.id);
                
                Swal.fire({
                    title: 'Delete Transaction?',
                    text: "This record will be permanently deleted.",
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#f43f5e',
                    cancelButtonColor: '#6b7280',
                    confirmButtonText: 'Yes, delete it!'
                }).then((result) => {
                    if (result.isConfirmed) {
                        state.transactions = state.transactions.filter(t => t.id !== id);
                        saveState();
                        updateUI();
                        
                        Swal.fire({
                            icon: 'success',
                            title: 'Deleted!',
                            showConfirmButton: false,
                            timer: 1000
                        });
                    }
                });
            }
        });

        // Transaction Table Filters
        filterButtons.addEventListener('click', (e) => {
            if (e.target.matches('.btn')) {
                filterButtons.querySelector('.active').classList.remove('active');
                e.target.classList.add('active');
                state.activeFilter = e.target.dataset.filter;
                updateUI();
            }
        });

        // --- Settings Listeners ---
        displayNameInput.addEventListener('input', (e) => {
            state.user.name = e.target.value.trim();
            saveState();
        });
        
        displayNameInput.addEventListener('blur', () => {
            updateUI();
        });

        currencySelect.addEventListener('change', (e) => {
            state.user.currency = e.target.value;
            saveState();
            updateUI();
            
            // Sync symbol on settings screen and modal label
            if (modalAmountSymbolEl) {
                modalAmountSymbolEl.textContent = currencySymbols[state.user.currency] || '$';
            }
        });

        darkModeToggle.addEventListener('change', (e) => {
            state.settings.darkMode = e.target.checked;
            saveState();
            applyTheme();
        });

        resetAppBtn.addEventListener('click', () => {
            Swal.fire({
                title: 'Reset Application?',
                text: "This will permanently wipe all logs and settings for your account. This action is irreversible!",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#f43f5e',
                cancelButtonColor: '#6b7280',
                confirmButtonText: 'Yes, reset everything!'
            }).then((result) => {
                if (result.isConfirmed) {
                    localStorage.removeItem(`finTrackState_${currentUser}`);
                    location.reload();
                }
            });
        });

        // Logout Event Listener (Clutter cleaned, single binding)
        logoutBtn.addEventListener('click', () => {
            sessionStorage.removeItem('isLoggedIn');
            sessionStorage.removeItem('currentUser');
            window.location.replace('login.html');
        });

        // Data Management Events
        exportCsvBtn.addEventListener('click', exportToCSV);
        exportJsonBtn.addEventListener('click', exportToJSON);
        importJsonBtn.addEventListener('click', () => importJsonInput.click());
        importJsonInput.addEventListener('change', importFromJSON);
    };

    // --- INITIALIZATION ---
    function init() {
        // Safe Lenis Scroll initialization
        if (typeof Lenis !== 'undefined') {
            try {
                const lenis = new Lenis();
                function raf(time) {
                    lenis.raf(time);
                    requestAnimationFrame(raf);
                }
                requestAnimationFrame(raf);
            } catch (e) {
                console.error("Lenis Scroll error:", e);
            }
        }

        console.log('FinTrack Pro dashboard successfully initialized!');
        loadState();
        applyTheme(); // Set stylesheet mode, will trigger updateUI
        loadSettings();
        bindAppEventListeners();
        showPage('page-dashboard');

        // Initial GSAP animation reveals
        gsap.from('.welcome-header', { duration: 0.5, opacity: 0, y: -20, delay: 0.1 });
        gsap.from('.summary-cards .card', {
            duration: 0.5,
            opacity: 0,
            y: 15,
            stagger: 0.08,
            delay: 0.25,
            ease: 'power2.out'
        });
        gsap.from('.dashboard-grid > div', {
            duration: 0.6,
            opacity: 0,
            y: 15,
            stagger: 0.1,
            delay: 0.45,
            ease: 'power2.out'
        });
    }

    init();
});