const PaymentsPage = (() => {
  let ordersCache = [];

  const inner = createCrudPage({
    key: 'payments',
    eyebrow: '08 · Ledger',
    title: 'Payments',
    subtitle: 'Every transaction against every order',
    singular: 'Payment',
    idField: 'payment_id',
    searchPlaceholder: 'Search by method or status…',
    searchKeys: ['payment_method', 'payment_status'],
    rowLabel: (r) => r ? `payment #${r.payment_id}` : '',
    api: Api.payments,
    columns: [
      { key: 'payment_id', label: 'ID', render: (r) => `<span class="cell-mono">#${r.payment_id}</span>` },
      { key: 'order_id', label: 'Order', render: (r) => `<span class="cell-mono">Order #${r.order_id}</span>` },
      { key: 'amount', label: 'Amount', render: (r) => `<strong>${Utils.formatCurrency(r.amount)}</strong>` },
      { key: 'payment_method', label: 'Method' },
      { key: 'payment_date', label: 'Date', render: (r) => Utils.formatDate(r.payment_date) },
      { key: 'payment_status', label: 'Status', render: (r) => {
        const map = { Paid: 'badge-sage', Pending: 'badge-brass', Refunded: 'badge-oxblood' };
        return `<span class="badge ${map[r.payment_status] || 'badge-mute'}">${Utils.escapeHtml(r.payment_status)}</span>`;
      } },
    ],
    formFields: [
      { name: 'order_id', label: 'Order', required: true, type: 'select', options: () => ordersCache.map((o) => ({ value: o.order_id, label: `#${o.order_id} — ${o.customer_name}` })) },
      { name: 'amount', label: 'Amount', type: 'number', required: true },
      { name: 'payment_date', label: 'Payment date', type: 'date', required: true },
      { name: 'payment_method', label: 'Method', required: true, type: 'select', options: [
        { value: 'Cash', label: 'Cash' }, { value: 'Bkash', label: 'Bkash' },
        { value: 'Nagad', label: 'Nagad' }, { value: 'Card', label: 'Card' },
      ] },
      { name: 'payment_status', label: 'Status', required: true, type: 'select', options: [
        { value: 'Paid', label: 'Paid' }, { value: 'Pending', label: 'Pending' }, { value: 'Refunded', label: 'Refunded' },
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
