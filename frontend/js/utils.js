/* THREADLINE — shared helpers */

const Utils = (() => {
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatCurrency(value) {
    const n = Number(value || 0);
    return '৳' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function debounce(fn, wait = 300) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function toast(message, type = 'success') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'error' : ''}`;
    el.innerHTML = `<span>${type === 'error' ? '✕' : '✓'}</span><span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .25s ease, transform .25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(14px)';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function openModal(innerHtml, { onMount, wide } = {}) {
    const backdrop = document.getElementById('modalBackdrop');
    const root = document.getElementById('modalRoot');
    root.style.maxWidth = wide ? '720px' : '560px';
    root.innerHTML = innerHtml;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    const closeEls = root.querySelectorAll('[data-modal-close]');
    closeEls.forEach((el) => el.addEventListener('click', closeModal));
    backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };
    const escHandler = (e) => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', escHandler);
    backdrop._escHandler = escHandler;
    if (onMount) onMount(root);
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.hidden = true;
    document.getElementById('modalRoot').innerHTML = '';
    document.body.style.overflow = '';
    if (backdrop._escHandler) document.removeEventListener('keydown', backdrop._escHandler);
  }

  function confirmDialog({ title, message, confirmLabel = 'Delete', danger = true }) {
    return new Promise((resolve) => {
      openModal(`
        <div class="modal-head"><h3>${escapeHtml(title)}</h3><button class="modal-close" data-modal-close aria-label="Close">✕</button></div>
        <div class="modal-body"><p style="color:var(--text-mute); font-size:13.5px; line-height:1.6;">${escapeHtml(message)}</p></div>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-cancel>Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${escapeHtml(confirmLabel)}</button>
        </div>
      `, {
        onMount: (root) => {
          root.querySelector('[data-cancel]').addEventListener('click', () => { closeModal(); resolve(false); });
          root.querySelector('[data-confirm]').addEventListener('click', () => { closeModal(); resolve(true); });
        },
      });
    });
  }

  function emptyState(title, message, icon = '◌') {
    return `
      <div class="empty-state">
        <div style="font-size:34px; font-family:var(--font-display); color:var(--text-faint);">${icon}</div>
        <h4>${escapeHtml(title)}</h4>
        <p>${escapeHtml(message)}</p>
      </div>
    `;
  }

  function setPageHead(eyebrow, title, subtitle) {
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSubtitle').textContent = subtitle || '';
  }

  return { escapeHtml, formatCurrency, formatDate, debounce, toast, openModal, closeModal, confirmDialog, emptyState, setPageHead };
})();
