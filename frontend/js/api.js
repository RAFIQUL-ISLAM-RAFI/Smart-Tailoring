/* THREADLINE — API client */

const Api = (() => {
  const BASE = '/api';

  async function request(path, options = {}) {
    let res;
    try {
      res = await fetch(BASE + path, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
      });
    } catch (err) {
      throw new Error('Could not reach the server. Check your connection and try again.');
    }

    let body = null;
    try { body = await res.json(); } catch (_) { /* no body */ }

    if (!res.ok) {
      const message = (body && body.message) || `Request failed (${res.status})`;
      throw new Error(message);
    }
    return body ? body.data : null;
  }

  const get = (path) => request(path, { method: 'GET' });
  const post = (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) });
  const put = (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) });
  const patch = (path, data) => request(path, { method: 'PATCH', body: JSON.stringify(data) });
  const del = (path) => request(path, { method: 'DELETE' });

  return {
    dashboard: { summary: () => get('/dashboard/summary') },
    customers: {
      list: (q) => get(`/customers${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      get: (id) => get(`/customers/${id}`),
      create: (data) => post('/customers', data),
      update: (id, data) => put(`/customers/${id}`, data),
      remove: (id) => del(`/customers/${id}`),
    },
    employees: {
      list: (q) => get(`/employees${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      create: (data) => post('/employees', data),
      update: (id, data) => put(`/employees/${id}`, data),
      remove: (id) => del(`/employees/${id}`),
    },
    fabrics: {
      list: (q) => get(`/fabrics${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      create: (data) => post('/fabrics', data),
      update: (id, data) => put(`/fabrics/${id}`, data),
      remove: (id) => del(`/fabrics/${id}`),
    },
    designs: {
      list: (q) => get(`/designs${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      create: (data) => post('/designs', data),
      update: (id, data) => put(`/designs/${id}`, data),
      remove: (id) => del(`/designs/${id}`),
    },
    orderStatuses: { list: () => get('/order-statuses') },
    payments: {
      list: (q) => get(`/payments${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      create: (data) => post('/payments', data),
      update: (id, data) => put(`/payments/${id}`, data),
      remove: (id) => del(`/payments/${id}`),
    },
    deliveries: {
      list: (q) => get(`/deliveries${q ? `?search=${encodeURIComponent(q)}` : ''}`),
      create: (data) => post('/deliveries', data),
      update: (id, data) => put(`/deliveries/${id}`, data),
      remove: (id) => del(`/deliveries/${id}`),
    },
    measurements: {
      list: () => get('/measurements'),
      create: (data) => post('/measurements', data),
      update: (id, data) => put(`/measurements/${id}`, data),
      remove: (id) => del(`/measurements/${id}`),
    },
    orders: {
      list: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return get(`/orders${qs ? `?${qs}` : ''}`);
      },
      get: (id) => get(`/orders/${id}`),
      create: (data) => post('/orders', data),
      updateStatus: (id, status_id) => patch(`/orders/${id}/status`, { status_id }),
      remove: (id) => del(`/orders/${id}`),
    },
    search: (q) => get(`/search?q=${encodeURIComponent(q)}`),
  };
})();
