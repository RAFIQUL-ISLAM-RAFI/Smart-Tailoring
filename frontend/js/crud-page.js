/* THREADLINE — generic list+CRUD page factory, used by the simpler modules
   (customers, employees, fabrics, designs, payments, deliveries).
   Orders and Measurements have enough relational complexity to warrant
   their own hand-written modules. */

function createCrudPage(cfg) {
  let rows = [];
  let searchTerm = '';

  async function load() {
    rows = (await cfg.api.list()) || [];
  }

  function filteredRows() {
    if (!searchTerm) return rows;
    const term = searchTerm.toLowerCase();
    return rows.filter((row) =>
      cfg.searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(term))
    );
  }

  function renderTable() {
    const list = filteredRows();
    const countEl = document.getElementById(`${cfg.key}-count`);
    if (countEl) countEl.textContent = `${list.length} record${list.length === 1 ? '' : 's'}`;

    const wrap = document.getElementById(`${cfg.key}-table-wrap`);
    if (!list.length) {
      wrap.innerHTML = Utils.emptyState(
        rows.length ? 'No matches' : `No ${cfg.title.toLowerCase()} yet`,
        rows.length ? 'Try a different search term.' : `Add your first ${cfg.title.toLowerCase().slice(0, -1)} to get started.`,
        '◌'
      );
      return;
    }

    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr>
          ${cfg.columns.map((c) => `<th>${Utils.escapeHtml(c.label)}</th>`).join('')}
          <th></th>
        </tr></thead>
        <tbody>
          ${list.map((row) => `
            <tr>
              ${cfg.columns.map((c) => `<td data-label="${Utils.escapeHtml(c.label)}">${c.render ? c.render(row) : Utils.escapeHtml(row[c.key])}</td>`).join('')}
              <td data-label="Actions">
                <div class="cell-actions">
                  <button class="row-icon-btn" data-edit="${row[cfg.idField]}" title="Edit" aria-label="Edit">
                    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M9.5 1.5 12.5 4.5 4.5 12.5 1 13 1.5 9.5Z" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linejoin="round"/></svg>
                  </button>
                  <button class="row-icon-btn danger" data-del="${row[cfg.idField]}" title="Delete" aria-label="Delete">
                    <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2.5 3.5h9M5 3.5V2h4v1.5M3.5 3.5 4 12h6l.5-8.5" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => openForm(rows.find((r) => String(r[cfg.idField]) === btn.dataset.edit)))
    );
    wrap.querySelectorAll('[data-del]').forEach((btn) =>
      btn.addEventListener('click', () => handleDelete(btn.dataset.del))
    );
  }

  function fieldHtml(field, value) {
    const val = value ?? '';
    if (field.type === 'select') {
      const opts = typeof field.options === 'function' ? field.options() : field.options;
      return `
        <select id="f_${field.name}" name="${field.name}" ${field.required ? 'required' : ''}>
          <option value="">Select…</option>
          ${opts.map((o) => `<option value="${o.value}" ${String(o.value) === String(val) ? 'selected' : ''}>${Utils.escapeHtml(o.label)}</option>`).join('')}
        </select>`;
    }
    if (field.type === 'textarea') {
      return `<textarea id="f_${field.name}" name="${field.name}" ${field.required ? 'required' : ''}>${Utils.escapeHtml(val)}</textarea>`;
    }
    return `<input id="f_${field.name}" type="${field.type || 'text'}" step="${field.step || 'any'}" name="${field.name}" value="${Utils.escapeHtml(val)}" ${field.required ? 'required' : ''} />`;
  }

  function openForm(row) {
    const isEdit = !!row;
    Utils.openModal(`
      <div class="modal-head">
        <h3>${isEdit ? `Edit ${cfg.singular}` : `Add ${cfg.singular}`}</h3>
        <button class="modal-close" data-modal-close aria-label="Close">✕</button>
      </div>
      <div class="modal-body">
        <form id="crud-form">
          <div class="form-grid">
            ${cfg.formFields.map((f) => `
              <div class="form-field ${f.full ? 'full' : ''}" data-field="${f.name}">
                <label>${Utils.escapeHtml(f.label)} ${f.required ? '<span class="req">*</span>' : ''}</label>
                ${fieldHtml(f, row ? row[f.name] : f.default)}
                <span class="field-error"></span>
              </div>
            `).join('')}
          </div>
        </form>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-modal-close type="button">Cancel</button>
        <button class="btn btn-primary" id="crud-submit" type="submit" form="crud-form">
          ${isEdit ? 'Save changes' : `Add ${cfg.singular}`}
        </button>
      </div>
    `, {
      onMount: (root) => {
        const form = root.querySelector('#crud-form');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          let valid = true;
          const data = {};
          cfg.formFields.forEach((f) => {
            const el = form.querySelector(`#f_${f.name}`);
            const fieldEl = root.querySelector(`[data-field="${f.name}"]`);
            fieldEl.classList.remove('has-error');
            fieldEl.querySelector('.field-error').textContent = '';
            let val = el.value;
            if (f.required && !val) {
              valid = false;
              fieldEl.classList.add('has-error');
              fieldEl.querySelector('.field-error').textContent = 'Required';
              return;
            }
            if (f.type === 'number' && val !== '') val = Number(val);
            data[f.name] = val === '' ? null : val;
          });
          if (!valid) return;

          const submitBtn = root.querySelector('#crud-submit');
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span class="spinner"></span> Saving…`;
          try {
            if (isEdit) {
              await cfg.api.update(row[cfg.idField], data);
              Utils.toast(`${cfg.singular} updated successfully`);
            } else {
              await cfg.api.create(data);
              Utils.toast(`${cfg.singular} created successfully`);
            }
            Utils.closeModal();
            await load();
            renderTable();
            if (cfg.onChange) cfg.onChange();
          } catch (err) {
            Utils.toast(err.message, 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = isEdit ? 'Save changes' : `Add ${cfg.singular}`;
          }
        });
      },
    });
  }

  async function handleDelete(id) {
    const row = rows.find((r) => String(r[cfg.idField]) === id);
    const label = cfg.rowLabel ? cfg.rowLabel(row) : `#${id}`;
    const ok = await Utils.confirmDialog({
      title: `Delete ${cfg.singular}?`,
      message: `This will permanently remove ${label}. This can't be undone.`,
    });
    if (!ok) return;
    try {
      await cfg.api.remove(id);
      Utils.toast(`${cfg.singular} deleted successfully`);
      await load();
      renderTable();
      if (cfg.onChange) cfg.onChange();
    } catch (err) {
      Utils.toast(err.message, 'error');
    }
  }

  async function render(container) {
    Utils.setPageHead(cfg.eyebrow, cfg.title, cfg.subtitle);
    container.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">${Utils.escapeHtml(cfg.eyebrow)}</span>
          <h2>${Utils.escapeHtml(cfg.title)}</h2>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-primary" id="${cfg.key}-add">+ Add ${cfg.singular}</button>
        </div>
      </div>
      <div class="toolbar">
        <input type="text" id="${cfg.key}-search" placeholder="${cfg.searchPlaceholder}" />
        <div class="spacer"></div>
        <span class="result-count" id="${cfg.key}-count"></span>
      </div>
      <div class="table-wrap" id="${cfg.key}-table-wrap">
        <div class="skeleton-row" style="margin:20px;"></div>
      </div>
    `;

    document.getElementById(`${cfg.key}-add`).addEventListener('click', () => openForm(null));
    document.getElementById(`${cfg.key}-search`).addEventListener('input', Utils.debounce((e) => {
      searchTerm = e.target.value;
      renderTable();
    }, 200));

    try {
      await load();
      renderTable();
    } catch (err) {
      document.getElementById(`${cfg.key}-table-wrap`).innerHTML = Utils.emptyState('Could not load data', err.message, '⚠');
    }
  }

  return { render, reload: async () => { await load(); renderTable(); } };
}
