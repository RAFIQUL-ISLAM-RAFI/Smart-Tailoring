const OrdersPage = (() => {
  let orders = [];
  let statuses = [];
  let customers = [];
  let designs = [];
  let fabrics = [];
  let searchTerm = '';
  let statusFilter = '';

  const TIMELINE_ORDER = ['Pending', 'Confirmed', 'Processing', 'Cutting', 'Stitching', 'Ironing', 'Ready', 'Delivered'];

  function statusBadgeClass(name) {
    if (name === 'Cancelled') return 'badge-oxblood';
    if (name === 'Delivered' || name === 'Completed' || name === 'Ready') return 'badge-sage';
    return 'badge-brass';
  }

  function filtered() {
    let list = orders;
    if (statusFilter) list = list.filter((o) => String(o.status_id) === statusFilter);
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      list = list.filter((o) => o.customer_name.toLowerCase().includes(t) || String(o.order_id).includes(t));
    }
    return list;
  }

  function renderTable() {
    const list = filtered();
    document.getElementById('orders-count').textContent = `${list.length} order${list.length === 1 ? '' : 's'}`;
    const wrap = document.getElementById('orders-table-wrap');

    if (!list.length) {
      wrap.innerHTML = Utils.emptyState(orders.length ? 'No matches' : 'No orders yet', orders.length ? 'Try a different search or filter.' : 'Create the first order to get started.', '◌');
      return;
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr>
          <th>Order</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th><th>Payment</th><th>Delivery</th><th></th>
        </tr></thead>
        <tbody>
          ${list.map((o) => `
            <tr class="order-row" data-open="${o.order_id}" style="cursor:pointer;">
              <td data-label="Order"><span class="cell-mono">#${o.order_id}</span></td>
              <td data-label="Customer"><strong>${Utils.escapeHtml(o.customer_name)}</strong></td>
              <td data-label="Date">${Utils.formatDate(o.order_date)}</td>
              <td data-label="Amount"><span class="cell-mono">${Utils.formatCurrency(o.total_amount)}</span></td>
              <td data-label="Status"><span class="badge ${statusBadgeClass(o.status_name)}">${Utils.escapeHtml(o.status_name)}</span></td>
              <td data-label="Payment">${o.payment_status ? `<span class="badge ${o.payment_status === 'Paid' ? 'badge-sage' : 'badge-brass'}">${Utils.escapeHtml(o.payment_status)}</span>` : '<span class="badge badge-mute">None</span>'}</td>
              <td data-label="Delivery">${o.delivery_status ? Utils.escapeHtml(o.delivery_status) : '—'}</td>
              <td data-label="" onclick="event.stopPropagation()">
                <div class="cell-actions">
                  <button class="row-icon-btn danger" data-del="${o.order_id}" title="Delete" aria-label="Delete">
                    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2.5 3.5h9M5 3.5V2h4v1.5M3.5 3.5 4 12h6l.5-8.5" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-open]').forEach((tr) => tr.addEventListener('click', () => openDetail(tr.dataset.open)));
    wrap.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => handleDelete(btn.dataset.del)));
  }

  function renderTimeline(currentStatusName) {
    const idx = TIMELINE_ORDER.indexOf(currentStatusName);
    if (idx === -1) {
      return `<p style="font-size:12.5px; color:var(--text-mute);">Status: <strong>${Utils.escapeHtml(currentStatusName)}</strong></p>`;
    }
    const fillPct = TIMELINE_ORDER.length > 1 ? (idx / (TIMELINE_ORDER.length - 1)) * 100 : 0;
    return `
      <div class="order-timeline">
        <div class="ot-track"><div class="ot-track-fill" style="width:${fillPct}%"></div></div>
        <div class="ot-steps">
          ${TIMELINE_ORDER.map((s, i) => `
            <div class="ot-step ${i < idx ? 'done' : ''} ${i === idx ? 'current' : ''}">
              <div class="ot-dot"></div>
              <div class="ot-label">${s}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  async function openDetail(id) {
    Utils.openModal(`<div class="modal-body"><div class="skeleton-row"></div></div>`, { wide: true });
    try {
      const o = await Api.orders.get(Number(id));
      const body = `
        <div class="modal-head">
          <h3>Order #${o.order_id}</h3>
          <button class="modal-close" data-modal-close aria-label="Close">✕</button>
        </div>
        <div class="modal-body">
          ${renderTimeline(o.status_name)}

          <div class="form-grid" style="margin-top:22px;">
            <div class="form-field">
              <label>Customer</label>
              <div style="font-size:14px; font-weight:600;">${Utils.escapeHtml(o.customer_name)}</div>
              <div style="font-size:12px; color:var(--text-mute);">${Utils.escapeHtml(o.customer_phone || '')} · ${Utils.escapeHtml(o.customer_address || '')}</div>
            </div>
            <div class="form-field">
              <label>Update status</label>
              <select id="detail-status">
                ${statuses.map((s) => `<option value="${s.status_id}" ${s.status_id === o.status_id ? 'selected' : ''}>${Utils.escapeHtml(s.status_name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="section-title" style="margin-top:22px;">Items</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Design</th><th>Fabric</th><th>Qty</th><th>Price</th></tr></thead>
              <tbody>
                ${o.items.map((it) => `
                  <tr>
                    <td data-label="Design">${Utils.escapeHtml(it.design_name)}</td>
                    <td data-label="Fabric">${Utils.escapeHtml(it.fabric_name)}</td>
                    <td data-label="Qty" class="cell-mono">${it.quantity}</td>
                    <td data-label="Price" class="cell-mono">${Utils.formatCurrency(it.price)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="order-total-line"><span>Total</span><span>${Utils.formatCurrency(o.total_amount)}</span></div>

          ${o.latestMeasurement ? `
            <div class="section-title" style="margin-top:22px;">Measurement on file</div>
            <p style="font-size:12.5px; color:var(--text-mute);">
              Chest ${o.latestMeasurement.chest} · Waist ${o.latestMeasurement.waist} · Shoulder ${o.latestMeasurement.shoulder} · Sleeve ${o.latestMeasurement.sleeve} · Neck ${o.latestMeasurement.neck} · Length ${o.latestMeasurement.length}
            </p>` : ''}

          ${o.deliveries && o.deliveries.length ? `
            <div class="section-title" style="margin-top:22px;">Delivery</div>
            <p style="font-size:12.5px; color:var(--text-mute);">${Utils.escapeHtml(o.deliveries[0].delivery_man)} → ${Utils.escapeHtml(o.deliveries[0].address)} · ${Utils.escapeHtml(o.deliveries[0].status)}</p>
          ` : ''}
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-modal-close type="button">Close</button>
          <button class="btn btn-primary" id="detail-save">Save status</button>
        </div>
      `;
      document.getElementById('modalRoot').innerHTML = body;
      document.querySelectorAll('#modalRoot [data-modal-close]').forEach((el) => el.addEventListener('click', Utils.closeModal));
      document.getElementById('detail-save').addEventListener('click', async () => {
        const newStatus = Number(document.getElementById('detail-status').value);
        try {
          await Api.orders.updateStatus(o.order_id, newStatus);
          Utils.toast('Order status updated');
          Utils.closeModal();
          await load();
          renderTable();
        } catch (err) {
          Utils.toast(err.message, 'error');
        }
      });
    } catch (err) {
      document.getElementById('modalRoot').innerHTML = `<div class="modal-body">${Utils.emptyState('Could not load order', err.message, '⚠')}</div>`;
    }
  }

  function itemRowHtml(idx) {
    return `
      <div class="order-item-row" data-row="${idx}">
        <select class="oi-design" required>
          <option value="">Design…</option>
          ${designs.map((d) => `<option value="${d.design_id}">${Utils.escapeHtml(d.design_name)}</option>`).join('')}
        </select>
        <select class="oi-fabric" required>
          <option value="">Fabric…</option>
          ${fabrics.map((f) => `<option value="${f.fabric_id}">${Utils.escapeHtml(f.fabric_name)}</option>`).join('')}
        </select>
        <input class="oi-qty" type="number" min="1" value="1" placeholder="Qty" required />
        <input class="oi-price" type="number" min="0" step="0.01" placeholder="Price" required />
        <button type="button" class="row-icon-btn danger oi-remove" title="Remove item" aria-label="Remove">✕</button>
      </div>
    `;
  }

  function recalcTotal(root) {
    let total = 0;
    root.querySelectorAll('.order-item-row').forEach((row) => {
      const qty = Number(row.querySelector('.oi-qty').value) || 0;
      const price = Number(row.querySelector('.oi-price').value) || 0;
      total += qty * price;
    });
    root.querySelector('#order-total-preview').textContent = Utils.formatCurrency(total);
  }

  function openCreateForm() {
    let rowCount = 1;
    Utils.openModal(`
      <div class="modal-head"><h3>New order</h3><button class="modal-close" data-modal-close aria-label="Close">✕</button></div>
      <div class="modal-body">
        <form id="order-form">
          <div class="form-grid">
            <div class="form-field" data-field="customer_id">
              <label>Customer <span class="req">*</span></label>
              <select id="f_customer_id" required>
                <option value="">Select…</option>
                ${customers.map((c) => `<option value="${c.customer_id}">${Utils.escapeHtml(c.name)}</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
            <div class="form-field" data-field="order_date">
              <label>Order date <span class="req">*</span></label>
              <input id="f_order_date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
              <span class="field-error"></span>
            </div>
            <div class="form-field" data-field="status_id">
              <label>Initial status <span class="req">*</span></label>
              <select id="f_status_id" required>
                ${statuses.map((s) => `<option value="${s.status_id}" ${s.status_name === 'Pending' ? 'selected' : ''}>${Utils.escapeHtml(s.status_name)}</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
          </div>

          <div class="section-title" style="margin-top:20px;">Order items</div>
          <div class="order-items-editor" id="order-items-editor">
            ${itemRowHtml(0)}
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="add-item-row" style="margin-top:10px;">+ Add item</button>

          <div class="order-total-line"><span>Estimated total</span><span id="order-total-preview">${Utils.formatCurrency(0)}</span></div>
        </form>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-modal-close type="button">Cancel</button>
        <button class="btn btn-primary" id="order-submit" type="submit" form="order-form">Create order</button>
      </div>
    `, {
      wide: true,
      onMount: (root) => {
        const editor = root.querySelector('#order-items-editor');
        editor.addEventListener('input', () => recalcTotal(root));
        root.querySelector('#add-item-row').addEventListener('click', () => {
          rowCount += 1;
          editor.insertAdjacentHTML('beforeend', itemRowHtml(rowCount));
        });
        editor.addEventListener('click', (e) => {
          if (e.target.classList.contains('oi-remove')) {
            if (editor.querySelectorAll('.order-item-row').length > 1) {
              e.target.closest('.order-item-row').remove();
              recalcTotal(root);
            } else {
              Utils.toast('An order needs at least one item', 'error');
            }
          }
        });

        root.querySelector('#order-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const customer_id = Number(root.querySelector('#f_customer_id').value) || null;
          const order_date = root.querySelector('#f_order_date').value;
          const status_id = Number(root.querySelector('#f_status_id').value) || null;

          if (!customer_id || !order_date || !status_id) {
            Utils.toast('Please complete all required fields', 'error');
            return;
          }

          const items = [];
          let itemsValid = true;
          root.querySelectorAll('.order-item-row').forEach((row) => {
            const design_id = Number(row.querySelector('.oi-design').value) || null;
            const fabric_id = Number(row.querySelector('.oi-fabric').value) || null;
            const quantity = Number(row.querySelector('.oi-qty').value) || null;
            const price = Number(row.querySelector('.oi-price').value);
            if (!design_id || !fabric_id || !quantity || Number.isNaN(price)) itemsValid = false;
            items.push({ design_id, fabric_id, quantity, price });
          });
          if (!itemsValid) {
            Utils.toast('Every item needs a design, fabric, quantity and price', 'error');
            return;
          }

          const btn = root.querySelector('#order-submit');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span> Creating…';
          try {
            await Api.orders.create({ customer_id, status_id, order_date, items });
            Utils.toast('Order created successfully');
            Utils.closeModal();
            await load();
            renderTable();
          } catch (err) {
            Utils.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Create order';
          }
        });
      },
    });
  }

  async function handleDelete(id) {
    const o = orders.find((r) => String(r.order_id) === id);
    const ok = await Utils.confirmDialog({
      title: 'Delete order?',
      message: `This will permanently remove order #${id} for ${o ? o.customer_name : ''}, including its items, payments and delivery record. This can't be undone.`,
    });
    if (!ok) return;
    try {
      await Api.orders.remove(id);
      Utils.toast('Order deleted successfully');
      await load();
      renderTable();
    } catch (err) {
      Utils.toast(err.message, 'error');
    }
  }

  async function load() {
    orders = (await Api.orders.list()) || [];
  }

  async function loadReferenceData() {
    [statuses, customers, designs, fabrics] = await Promise.all([
      Api.orderStatuses.list(),
      Api.customers.list(),
      Api.designs.list(),
      Api.fabrics.list(),
    ]);
  }

  async function render(container) {
    Utils.setPageHead('02 · Orders', 'Orders', 'From first fitting to final delivery');
    container.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow">02 · Orders</span><h2>Orders</h2></div>
        <div class="page-head-actions"><button class="btn btn-primary" id="orders-add">+ New order</button></div>
      </div>
      <div class="toolbar">
        <input type="text" id="orders-search" placeholder="Search by customer or order #…" />
        <select id="orders-status-filter"><option value="">All statuses</option></select>
        <div class="spacer"></div>
        <span class="result-count" id="orders-count"></span>
      </div>
      <div class="table-wrap" id="orders-table-wrap"><div class="skeleton-row" style="margin:20px;"></div></div>
    `;

    document.getElementById('orders-add').addEventListener('click', () => openCreateForm());
    document.getElementById('orders-search').addEventListener('input', Utils.debounce((e) => {
      searchTerm = e.target.value;
      renderTable();
    }, 200));
    document.getElementById('orders-status-filter').addEventListener('change', (e) => {
      statusFilter = e.target.value;
      renderTable();
    });

    try {
      await loadReferenceData();
      const filterSel = document.getElementById('orders-status-filter');
      statuses.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.status_id;
        opt.textContent = s.status_name;
        filterSel.appendChild(opt);
      });
      await load();
      renderTable();
    } catch (err) {
      document.getElementById('orders-table-wrap').innerHTML = Utils.emptyState('Could not load orders', err.message, '⚠');
    }
  }

  return { render };
})();
