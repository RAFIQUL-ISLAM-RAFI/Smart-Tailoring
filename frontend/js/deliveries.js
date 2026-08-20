const DeliveriesPage = (() => {
  let ordersCache = [];

  const inner = createCrudPage({
    key: 'deliveries',
    eyebrow: '09 · Fulfillment',
    title: 'Deliveries',
    subtitle: 'Getting finished garments to the right doorstep',
    singular: 'Delivery',
    idField: 'delivery_id',
    searchPlaceholder: 'Search by delivery agent, address or status…',
    searchKeys: ['delivery_man', 'address', 'status'],
    rowLabel: (r) => r ? `delivery #${r.delivery_id}` : '',
    api: Api.deliveries,
    columns: [
      { key: 'delivery_id', label: 'ID', render: (r) => `<span class="cell-mono">#${r.delivery_id}</span>` },
      { key: 'order_id', label: 'Order', render: (r) => `<span class="cell-mono">Order #${r.order_id}</span>` },
      { key: 'delivery_man', label: 'Agent' },
      { key: 'address', label: 'Address' },
      { key: 'delivery_date', label: 'Date', render: (r) => Utils.formatDate(r.delivery_date) },
      { key: 'status', label: 'Status', render: (r) => {
        const map = { Delivered: 'badge-sage', Pending: 'badge-brass', Processing: 'badge-brass', 'On The Way': 'badge-brass', Cancelled: 'badge-oxblood' };
        return `<span class="badge ${map[r.status] || 'badge-mute'}">${Utils.escapeHtml(r.status)}</span>`;
      } },
    ],
    formFields: [
      { name: 'order_id', label: 'Order', required: true, type: 'select', options: () => ordersCache.map((o) => ({ value: o.order_id, label: `#${o.order_id} — ${o.customer_name}` })) },
      { name: 'delivery_man', label: 'Delivery agent', required: true },
      { name: 'address', label: 'Delivery address', required: true, full: true },
      { name: 'delivery_date', label: 'Delivery date', type: 'date', required: true },
      { name: 'status', label: 'Status', required: true, type: 'select', options: [
        { value: 'Pending', label: 'Pending' }, { value: 'Processing', label: 'Processing' },
        { value: 'On The Way', label: 'On The Way' }, { value: 'Delivered', label: 'Delivered' },
        { value: 'Cancelled', label: 'Cancelled' },
      ] },
    ],
  });

  return {
    render: async (container) => {
      try { ordersCache = (await Api.orders.list()) || []; } catch (_) { ordersCache = []; }
      await inner.render(container);
    },
  };
})();
