const CustomersPage = createCrudPage({
  key: 'customers',
  eyebrow: '03 · Directory',
  title: 'Customers',
  subtitle: 'Everyone who has walked through the studio door',
  singular: 'Customer',
  idField: 'customer_id',
  searchPlaceholder: 'Search by name, phone or address…',
  searchKeys: ['name', 'phone_no', 'address'],
  rowLabel: (r) => r ? r.name : '',
  api: Api.customers,
  columns: [
    { key: 'customer_id', label: 'ID', render: (r) => `<span class="cell-mono">#${r.customer_id}</span>` },
    { key: 'name', label: 'Name', render: (r) => `<strong>${Utils.escapeHtml(r.name)}</strong>` },
    { key: 'phone_no', label: 'Phone' },
    { key: 'address', label: 'Address' },
  ],
  formFields: [
    { name: 'name', label: 'Full name', required: true, full: true },
    { name: 'phone_no', label: 'Phone number', required: true },
    { name: 'address', label: 'Address', required: true },
  ],
});
