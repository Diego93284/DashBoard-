document.addEventListener('DOMContentLoaded', () => {
    fetchData();
    document.getElementById('refreshBtn').addEventListener('click', () => {
        fetchData(true);
    });
    document.getElementById('productFilter').addEventListener('change', applyFilters);
    document.querySelector('.search-bar').addEventListener('input', applyFilters);
});

let globalData = null;
let chartInstance = null;

async function fetchData(randomize = false) {
    try {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error('Error de red');
        let data = await response.json();

        if (randomize) {
            data.transactions = data.transactions.map(tx => ({
                ...tx,
                amount: +(tx.amount * (0.8 + Math.random() * 0.4)).toFixed(2)
            }));
        }

        globalData = data;
        populateMetrics(data.metrics, data.transactions);
        applyFilters(); // Aplica filtros iniciales (todos)
    } catch (error) {
        console.error('Error al cargar datos:', error);
        document.querySelector('.metrics-cards').innerHTML = 
            '<div class="card">Error al cargar datos. Asegúrate de usar un servidor local (Live Server).</div>';
    }
}

function populateMetrics(metrics, transactions) {
    const container = document.querySelector('.metrics-cards');
    container.innerHTML = '';

    const totalSales = transactions.reduce((acc, tx) => acc + tx.amount, 0);
    const allMetrics = [
        ...metrics,
        { title: 'Total Ventas', value: `$${totalSales.toFixed(2)}` }
    ];

    allMetrics.forEach(metric => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `<h3>${metric.title}</h3><p>${metric.value}</p>`;
        container.appendChild(card);
    });
}

function applyFilters() {
    if (!globalData) return;

    const productFilter = document.getElementById('productFilter').value;
    const searchText = document.querySelector('.search-bar').value.toLowerCase();

    let filtered = globalData.transactions;

    // Filtro por producto
    if (productFilter !== 'all') {
        filtered = filtered.filter(tx => tx.product === productFilter);
    }

    // Filtro por búsqueda (texto en ID o Producto)
    if (searchText) {
        filtered = filtered.filter(tx => 
            tx.id.toLowerCase().includes(searchText) || 
            tx.product.toLowerCase().includes(searchText)
        );
    }

    populateTable(filtered);
    updateChart(filtered);
}

function populateTable(transactions) {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';
    transactions.forEach(tx => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${tx.id}</td>
            <td>${tx.product}</td>
            <td>${tx.date}</td>
            <td>$${tx.amount.toFixed(2)}</td>
        `;
        tbody.appendChild(row);
    });
}

function updateChart(transactions) {
    const ctx = document.getElementById('salesChart').getContext('2d');
    const salesByProduct = transactions.reduce((acc, tx) => {
        acc[tx.product] = (acc[tx.product] || 0) + tx.amount;
        return acc;
    }, {});

    const labels = Object.keys(salesByProduct);
    const data = Object.values(salesByProduct);

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ventas ($)',
                data: data,
                backgroundColor: ['#3498db', '#e74c3c', '#2ecc71', '#f39c12']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } }
        }
    });
}