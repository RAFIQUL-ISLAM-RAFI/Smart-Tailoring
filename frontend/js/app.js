/* THREADLINE — app shell: routing, sidebar, topbar search, theme toggle */

const Pages = {
  dashboard: DashboardPage,
  orders: OrdersPage,
  customers: CustomersPage,
  measurements: MeasurementsPage,
  designs: DesignsPage,
  fabrics: FabricsPage,
  employees: EmployeesPage,
  payments: PaymentsPage,
  deliveries: DeliveriesPage,
};

const PAGE_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of the studio, today' },
  orders: { title: 'Orders', subtitle: 'From first fitting to final delivery' },
  customers: { title: 'Customers', subtitle: 'Everyone who has walked through the studio door' },
  measurements: { title: 'Measurements', subtitle: 'Every customer\u2019s fit, on record' },
  designs: { title: 'Designs', subtitle: 'The house catalog of cuts, styles and silhouettes' },
  fabrics: { title: 'Fabrics', subtitle: 'Stock on the shelf, priced by the meter' },
  employees: { title: 'Employees', subtitle: 'Tailors, cutters, designers and the rest of the crew' },
  payments: { title: 'Payments', subtitle: 'Every transaction against every order' },
  deliveries: { title: 'Deliveries', subtitle: 'Getting finished garments to the right doorstep' },
};

let navigating = 0;

async function navigateTo(page) {
  if (!Pages[page]) page = 'dashboard';
  const token = ++navigating;

  document.querySelectorAll('.nav-link').forEach((a) => a.classList.toggle('active', a.dataset.page === page));
  closeMobileSidebar();

  const meta = PAGE_META[page];
  Utils.setPageHead(null, meta.title, meta.subtitle);

  const content = document.getElementById('content');
  content.style.opacity = '0';
  await new Promise((r) => setTimeout(r, 90));
  if (token !== navigating) return;

  await Pages[page].render(content);
  if (token !== navigating) return;
  content.style.transition = 'opacity .2s ease';
  content.style.opacity = '1';
}

function handleHashChange() {
  const page = (location.hash || '#dashboard').replace('#', '');
  navigateTo(page);
}

function openMobileSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarScrim').classList.add('show');
}
function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarScrim').classList.remove('show');
}

function initSidebar() {
  document.getElementById('menuBtn').addEventListener('click', openMobileSidebar);
  document.getElementById('sidebarClose').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebarScrim').addEventListener('click', closeMobileSidebar);
}

function initTheme() {
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  function sync() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    sun.hidden = dark;
    moon.hidden = !dark;
  }
  sync();
  document.getElementById('themeToggle').addEventListener('click', () => {
    ThemeState.toggle();
    sync();
    const current = (location.hash || '#dashboard').replace('#', '');
    if (current === 'dashboard') navigateTo('dashboard'); // repaint charts with new theme colors
  });
}

function renderSearchResults(data, query) {
  const box = document.getElementById('searchResults');
  const groups = [
    { key: 'customers', label: 'Customers', hash: 'customers', primary: (r) => r.name, secondary: (r) => r.phone_no },
    { key: 'orders', label: 'Orders', hash: 'orders', primary: (r) => `Order #${r.order_id}`, secondary: (r) => r.customer_name },
    { key: 'employees', label: 'Employees', hash: 'employees', primary: (r) => r.name, secondary: (r) => r.specialization },
    { key: 'fabrics', label: 'Fabrics', hash: 'fabrics', primary: (r) => r.fabric_name, secondary: (r) => r.type },
    { key: 'designs', label: 'Designs', hash: 'designs', primary: (r) => r.design_name, secondary: (r) => r.category },
  ];
  const nonEmpty = groups.filter((g) => data[g.key] && data[g.key].length);
  if (!nonEmpty.length) {
    box.innerHTML = `<div class="search-empty">No results for “${Utils.escapeHtml(query)}”</div>`;
  } else {
    box.innerHTML = nonEmpty.map((g) => `
      <div class="search-group-label">${g.label}</div>
      ${data[g.key].map((r) => `
        <div class="search-item" data-goto="${g.hash}">
          <span>${Utils.escapeHtml(g.primary(r))}</span>
          <span>${Utils.escapeHtml(g.secondary(r) || '')}</span>
        </div>
      `).join('')}
    `).join('');
    box.querySelectorAll('[data-goto]').forEach((el) =>
      el.addEventListener('click', () => {
        location.hash = `#${el.dataset.goto}`;
        box.hidden = true;
        document.getElementById('globalSearch').value = '';
      })
    );
  }
  box.hidden = false;
}

function initSearch() {
  const input = document.getElementById('globalSearch');
  const box = document.getElementById('searchResults');
  input.addEventListener('input', Utils.debounce(async (e) => {
    const q = e.target.value.trim();
    if (!q) { box.hidden = true; return; }
    try {
      const data = await Api.search(q);
      renderSearchResults(data, q);
    } catch (err) {
      box.hidden = true;
    }
  }, 260));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.topbar-search')) box.hidden = true;
  });
}

window.addEventListener('hashchange', handleHashChange);
window.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  initTheme();
  initSearch();
  handleHashChange();
});
