const FabricsPage = createCrudPage({
  key: 'fabrics',
  eyebrow: '06 · Inventory',
  title: 'Fabrics',
  subtitle: 'Stock on the shelf, priced by the meter',
  singular: 'Fabric',
  idField: 'fabric_id',
  searchPlaceholder: 'Search by name or type…',
  searchKeys: ['fabric_name', 'type'],
  rowLabel: (r) => r ? r.fabric_name : '',
  api: Api.fabrics,
  columns: [
    { key: 'fabric_id', label: 'ID', render: (r) => `<span class="cell-mono">#${r.fabric_id}</span>` },
    { key: 'fabric_name', label: 'Fabric', render: (r) => `<strong>${Utils.escapeHtml(r.fabric_name)}</strong>` },
    { key: 'type', label: 'Type', render: (r) => `<span class="badge badge-brass">${Utils.escapeHtml(r.type || '—')}</span>` },
    { key: 'price_per_unit', label: 'Price', render: (r) => `<span class="cell-mono">${Utils.formatCurrency(r.price_per_unit)}/${Utils.escapeHtml(r.unit || 'unit')}</span>` },
    { key: 'stock_quantity', label: 'Stock', render: (r) => {
      const low = Number(r.stock_quantity) < 40;
      const pct = Math.min(100, (Number(r.stock_quantity) / 120) * 100);
      return `<span class="stock-bar"><span class="stock-bar-fill ${low ? 'low' : ''}" style="width:${pct}%"></span></span><span class="cell-mono">${r.stock_quantity} ${Utils.escapeHtml(r.unit || '')}</span>${low ? ' <span class="badge badge-oxblood">Low</span>' : ''}`;
    } },
  ],
  formFields: [
    { name: 'fabric_name', label: 'Fabric name', required: true, full: true },
    { name: 'type', label: 'Type', required: true },
    { name: 'unit', label: 'Unit', required: true, default: 'Meter' },
    { name: 'price_per_unit', label: 'Price per unit', type: 'number', required: true },
    { name: 'stock_quantity', label: 'Stock quantity', type: 'number', required: true },
  ],
});
