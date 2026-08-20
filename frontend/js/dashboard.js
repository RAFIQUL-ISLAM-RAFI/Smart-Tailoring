const DashboardPage = (() => {
  let charts = [];

  function destroyCharts() {
    charts.forEach((c) => c.destroy());
    charts = [];
  }

  function chartColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      grid: dark ? 'rgba(244,240,230,0.08)' : 'rgba(22,20,15,0.08)',
      text: dark ? '#A7A08F' : '#6B6558',
      brass: dark ? '#C9A459' : '#A9812C',
      oxblood: dark ? '#B5495B' : '#6E1F2E',
      sage: dark ? '#8CA07F' : '#4E5D45',
      bone: dark ? '#8E732F' : '#C9A968',
    };
  }

  function statCard(eyebrow, value, sub) {
    return `
      <div class="stat-card">
        <div class="stat-eyebrow">${eyebrow}</div>
        <div class="stat-value">${value}</div>
        <div class="stat-sub">${sub}</div>
      </div>
    `;
  }

  function renderContent(container, data) {
    const t = data.totals;
    container.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow">01 · Overview</span><h2>Dashboard</h2></div>
      </div>

      <div class="stat-grid">
        ${statCard('Customers', t.customers, 'Total on file')}
        ${statCard('Orders', t.orders, `${t.pendingOrders} pending · ${t.completedOrders} completed`)}
        ${statCard('Revenue', Utils.formatCurrency(t.revenue), 'Collected payments')}
        ${statCard('Pending payments', Utils.formatCurrency(t.pendingPayments), 'Awaiting collection')}
        ${statCard('Fabric stock', `${t.fabricStock} units`, 'Across all fabrics')}
        ${statCard('Active deliveries', t.activeDeliveries, 'In progress right now')}
        ${statCard('Pending orders', t.pendingOrders, 'Not yet delivered')}
        ${statCard('Completed orders', t.completedOrders, 'Delivered or completed')}
      </div>

      <div class="chart-grid">
        <div class="chart-card">
          <h3>Orders by status</h3>
          <canvas id="chart-orders-status"></canvas>
        </div>
        <div class="chart-card">
          <h3>Payment status</h3>
          <canvas id="chart-payments"></canvas>
        </div>
      </div>

      <div class="chart-grid">
        <div class="chart-card">
          <h3>Most popular designs</h3>
          <canvas id="chart-designs"></canvas>
        </div>
        <div class="chart-card">
          <h3>Fabric inventory</h3>
          <canvas id="chart-fabric"></canvas>
        </div>
      </div>

      <div class="list-grid">
        <div class="list-card">
          <h3>Recent orders</h3>
          ${data.recentOrders.length ? data.recentOrders.map((o) => `
            <div class="list-row">
              <span class="primary">#${o.order_id} · ${Utils.escapeHtml(o.customer_name)}</span>
              <span class="muted">${Utils.formatCurrency(o.total_amount)} · ${Utils.escapeHtml(o.status_name)}</span>
            </div>
          `).join('') : Utils.emptyState('No orders yet', 'Orders will appear here once created.')}
        </div>
        <div class="list-card">
          <h3>Recent payments</h3>
          ${data.recentPayments.length ? data.recentPayments.map((p) => `
            <div class="list-row">
              <span class="primary">${Utils.escapeHtml(p.customer_name)}</span>
              <span class="muted">${Utils.formatCurrency(p.amount)} · ${Utils.escapeHtml(p.payment_status)}</span>
            </div>
          `).join('') : Utils.emptyState('No payments yet', 'Payments will appear here once recorded.')}
        </div>
      </div>

      <div class="list-grid">
        <div class="list-card">
          <h3>Upcoming deliveries</h3>
          ${data.upcomingDeliveries.length ? data.upcomingDeliveries.map((d) => `
            <div class="list-row">
              <span class="primary">${Utils.escapeHtml(d.customer_name)}</span>
              <span class="muted">${Utils.formatDate(d.delivery_date)} · ${Utils.escapeHtml(d.status)}</span>
            </div>
          `).join('') : Utils.emptyState('Nothing scheduled', 'Upcoming deliveries will appear here.')}
        </div>
        <div class="list-card">
          <h3>Low fabric stock</h3>
          ${data.fabricInventory.slice(0, 5).map((f) => `
            <div class="list-row">
              <span class="primary">${Utils.escapeHtml(f.fabric_name)}</span>
              <span class="muted">${f.stock_quantity} units</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    destroyCharts();
    const c = chartColors();
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = c.text;

    charts.push(new Chart(document.getElementById('chart-orders-status'), {
      type: 'bar',
      data: {
        labels: data.ordersByStatus.map((r) => r.status_name),
        datasets: [{ data: data.ordersByStatus.map((r) => r.count), backgroundColor: c.brass, borderRadius: 4, maxBarThickness: 26 }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: c.grid }, ticks: { precision: 0 } } },
      },
    }));

    charts.push(new Chart(document.getElementById('chart-payments'), {
      type: 'doughnut',
      data: {
        labels: data.paymentsByStatus.map((r) => r.payment_status),
        datasets: [{ data: data.paymentsByStatus.map((r) => r.count), backgroundColor: [c.sage, c.brass, c.oxblood, c.bone] }],
      },
      options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 14 } } } },
    }));

    charts.push(new Chart(document.getElementById('chart-designs'), {
      type: 'bar',
      data: {
        labels: data.popularDesigns.map((r) => r.design_name),
        datasets: [{ data: data.popularDesigns.map((r) => r.times_ordered), backgroundColor: c.oxblood, borderRadius: 4, maxBarThickness: 22 }],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, grid: { color: c.grid }, ticks: { precision: 0 } }, y: { grid: { display: false } } },
      },
    }));

    charts.push(new Chart(document.getElementById('chart-fabric'), {
      type: 'bar',
      data: {
        labels: data.fabricInventory.slice(0, 8).map((r) => r.fabric_name),
        datasets: [{ data: data.fabricInventory.slice(0, 8).map((r) => r.stock_quantity), backgroundColor: c.sage, borderRadius: 4, maxBarThickness: 22 }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false }, ticks: { maxRotation: 40, minRotation: 40 } }, y: { beginAtZero: true, grid: { color: c.grid } } },
      },
    }));
  }

  async function render(container) {
    Utils.setPageHead('01 · Overview', 'Dashboard', 'Overview of the studio, today');
    container.innerHTML = `<div class="skeleton-page"><div class="skeleton-row"></div><div class="skeleton-grid"><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div></div>`;
    try {
      const data = await Api.dashboard.summary();
      renderContent(container, data);
    } catch (err) {
      container.innerHTML = Utils.emptyState('Could not load the dashboard', err.message, '⚠');
    }
  }

  function refreshTheme() {
    if (document.getElementById('chart-orders-status')) {
      // re-render with new theme colors on demand
    }
  }

  return { render, refreshTheme };
})();
