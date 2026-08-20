const MeasurementsPage = (() => {
  let measurements = [];
  let customers = [];
  let employees = [];
  let searchTerm = '';

  const customerName = (id) => (customers.find((c) => c.customer_id === id) || {}).name || `Customer #${id}`;
  const employeeName = (id) => (employees.find((e) => e.employee_id === id) || {}).name || `Employee #${id}`;

  function filtered() {
    if (!searchTerm) return measurements;
    const t = searchTerm.toLowerCase();
    return measurements.filter((m) => customerName(m.customer_id).toLowerCase().includes(t) || (m.notes || '').toLowerCase().includes(t));
  }

  function renderGrid() {
    const list = filtered();
    document.getElementById('measurements-count').textContent = `${list.length} record${list.length === 1 ? '' : 's'}`;
    const grid = document.getElementById('measurements-grid');

    if (!list.length) {
      grid.innerHTML = Utils.emptyState(
        measurements.length ? 'No matches' : 'No measurements yet',
        measurements.length ? 'Try a different search term.' : 'Record a customer\u2019s first fitting to get started.',
        '⟡'
      );
      return;
    }

    const dims = [
      ['chest', 'Chest'], ['waist', 'Waist'], ['shoulder', 'Shoulder'],
      ['sleeve', 'Sleeve'], ['neck', 'Neck'], ['length', 'Length'],
    ];

    grid.innerHTML = `<div class="profile-grid">${list.map((m) => `
      <div class="profile-card">
        <div class="pc-head">
          <div>
            <div class="pc-name">${Utils.escapeHtml(customerName(m.customer_id))}</div>
            <div class="pc-sub">Taken by ${Utils.escapeHtml(employeeName(m.employee_id))}</div>
          </div>
          <div class="cell-actions">
            <button class="row-icon-btn" data-edit="${m.measurement_id}" title="Edit" aria-label="Edit">
              <svg width="14" height="14" viewBox="0 0 14 14"><path d="M9.5 1.5 12.5 4.5 4.5 12.5 1 13 1.5 9.5Z" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linejoin="round"/></svg>
            </button>
            <button class="row-icon-btn danger" data-del="${m.measurement_id}" title="Delete" aria-label="Delete">
              <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2.5 3.5h9M5 3.5V2h4v1.5M3.5 3.5 4 12h6l.5-8.5" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
        </div>
        <div class="measure-row">
          ${dims.map(([key, label]) => `
            <div class="measure-stat">
              <div class="m-label">${label}</div>
              <div class="m-value">${m[key] != null ? Number(m[key]).toFixed(1) : '—'}<span style="font-size:10px; color:var(--text-faint);">in</span></div>
            </div>
          `).join('')}
        </div>
        ${m.notes ? `<div class="measure-notes">“${Utils.escapeHtml(m.notes)}”</div>` : ''}
      </div>
    `).join('')}</div>`;

    grid.querySelectorAll('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => openForm(measurements.find((m) => String(m.measurement_id) === btn.dataset.edit)))
    );
    grid.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => handleDelete(btn.dataset.del)));
  }

  function openForm(row) {
    const isEdit = !!row;
    const dims = ['waist', 'sleeve', 'length', 'neck', 'shoulder', 'chest'];
    Utils.openModal(`
      <div class="modal-head"><h3>${isEdit ? 'Edit measurement' : 'New measurement'}</h3><button class="modal-close" data-modal-close aria-label="Close">✕</button></div>
      <div class="modal-body">
        <form id="m-form">
          <div class="form-grid">
            <div class="form-field" data-field="customer_id">
              <label>Customer <span class="req">*</span></label>
              <select id="f_customer_id" required>
                <option value="">Select…</option>
                ${customers.map((c) => `<option value="${c.customer_id}" ${row && row.customer_id === c.customer_id ? 'selected' : ''}>${Utils.escapeHtml(c.name)}</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
            <div class="form-field" data-field="employee_id">
              <label>Taken by <span class="req">*</span></label>
              <select id="f_employee_id" required>
                <option value="">Select…</option>
                ${employees.map((e) => `<option value="${e.employee_id}" ${row && row.employee_id === e.employee_id ? 'selected' : ''}>${Utils.escapeHtml(e.name)}</option>`).join('')}
              </select>
              <span class="field-error"></span>
            </div>
            ${dims.map((d) => `
              <div class="form-field" data-field="${d}">
                <label>${d[0].toUpperCase()}${d.slice(1)} (in) <span class="req">*</span></label>
                <input id="f_${d}" type="number" step="0.1" value="${row ? row[d] : ''}" required />
                <span class="field-error"></span>
              </div>
            `).join('')}
            <div class="form-field full" data-field="notes">
              <label>Notes</label>
              <textarea id="f_notes">${row ? Utils.escapeHtml(row.notes || '') : ''}</textarea>
            </div>
          </div>
        </form>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-modal-close type="button">Cancel</button>
        <button class="btn btn-primary" id="m-submit" type="submit" form="m-form">${isEdit ? 'Save changes' : 'Add measurement'}</button>
      </div>
    `, {
      onMount: (root) => {
        root.querySelector('#m-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = {
            customer_id: Number(root.querySelector('#f_customer_id').value) || null,
            employee_id: Number(root.querySelector('#f_employee_id').value) || null,
            notes: root.querySelector('#f_notes').value || null,
          };
          let valid = !!data.customer_id && !!data.employee_id;
          dims.forEach((d) => {
            const v = root.querySelector(`#f_${d}`).value;
            if (v === '') valid = false;
            data[d] = v === '' ? null : Number(v);
          });
          if (!valid) { Utils.toast('Please fill in every required field', 'error'); return; }

          const btn = root.querySelector('#m-submit');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span> Saving…';
          try {
            if (isEdit) {
              await Api.measurements.update(row.measurement_id, data);
              Utils.toast('Measurement updated successfully');
            } else {
              await Api.measurements.create(data);
              Utils.toast('Measurement recorded successfully');
            }
            Utils.closeModal();
            await load();
            renderGrid();
          } catch (err) {
            Utils.toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = isEdit ? 'Save changes' : 'Add measurement';
          }
        });
      },
    });
  }

  async function handleDelete(id) {
    const row = measurements.find((m) => String(m.measurement_id) === id);
    const ok = await Utils.confirmDialog({
      title: 'Delete measurement?',
      message: `Remove the fitting record for ${customerName(row.customer_id)}? This can't be undone.`,
    });
    if (!ok) return;
    try {
      await Api.measurements.remove(id);
      Utils.toast('Measurement deleted successfully');
      await load();
      renderGrid();
    } catch (err) {
      Utils.toast(err.message, 'error');
    }
  }

  async function load() {
    [measurements, customers, employees] = await Promise.all([
      Api.measurements.list(),
      Api.customers.list(),
      Api.employees.list(),
    ]);
  }

  async function render(container) {
    Utils.setPageHead('04 · Fittings', 'Measurements', 'Every customer\u2019s fit, on record');
    container.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow">04 · Fittings</span><h2>Measurements</h2></div>
        <div class="page-head-actions"><button class="btn btn-primary" id="measurements-add">+ New measurement</button></div>
      </div>
      <div class="toolbar">
        <input type="text" id="measurements-search" placeholder="Search by customer name…" />
        <div class="spacer"></div>
        <span class="result-count" id="measurements-count"></span>
      </div>
      <div id="measurements-grid"><div class="skeleton-row"></div></div>
    `;
    document.getElementById('measurements-add').addEventListener('click', () => openForm(null));
    document.getElementById('measurements-search').addEventListener('input', Utils.debounce((e) => {
      searchTerm = e.target.value;
      renderGrid();
    }, 200));

    try {
      await load();
      renderGrid();
    } catch (err) {
      document.getElementById('measurements-grid').innerHTML = Utils.emptyState('Could not load data', err.message, '⚠');
    }
  }

  return { render };
})();
