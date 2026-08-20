const DesignsPage = createCrudPage({
  key: 'designs',
  eyebrow: '05 · Catalog',
  title: 'Designs',
  subtitle: 'The house catalog of cuts, styles and silhouettes',
  singular: 'Design',
  idField: 'design_id',
  searchPlaceholder: 'Search by name or category…',
  searchKeys: ['design_name', 'category', 'description'],
  rowLabel: (r) => r ? r.design_name : '',
  api: Api.designs,
  columns: [
    { key: 'design_id', label: 'ID', render: (r) => `<span class="cell-mono">#${r.design_id}</span>` },
    { key: 'design_name', label: 'Design', render: (r) => `<strong>${Utils.escapeHtml(r.design_name)}</strong>` },
    { key: 'category', label: 'Category', render: (r) => `<span class="badge badge-sage">${Utils.escapeHtml(r.category || '—')}</span>` },
    { key: 'description', label: 'Description' },
  ],
  formFields: [
    { name: 'design_name', label: 'Design name', required: true, full: true },
    { name: 'category', label: 'Category', required: true, type: 'select', options: [
      { value: 'Mens Wear', label: 'Mens Wear' },
      { value: 'Womens Wear', label: 'Womens Wear' },
      { value: 'Kids Wear', label: 'Kids Wear' },
      { value: 'Unisex', label: 'Unisex' },
    ] },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
  ],
});
