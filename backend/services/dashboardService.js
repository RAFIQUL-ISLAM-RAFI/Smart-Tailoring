const { sql, getPool } = require('../config/database');

async function getSummary() {
  const pool = await getPool();

  const [
    totalCustomers,
    totalOrders,
    pendingOrders,
    completedOrders,
    revenue,
    pendingPayments,
    fabricStock,
    activeDeliveries,
    ordersByStatus,
    paymentsByStatus,
    popularDesigns,
    fabricInventory,
    recentOrders,
    recentPayments,
    upcomingDeliveries,
  ] = await Promise.all([
    pool.request().query('SELECT COUNT(*) AS count FROM Customer'),
    pool.request().query('SELECT COUNT(*) AS count FROM Orders'),
    pool.request().query(`
      SELECT COUNT(*) AS count FROM Orders o
      JOIN Order_status os ON os.status_id = o.status_id
      WHERE os.status_name NOT IN ('Delivered', 'Completed', 'Cancelled')
    `),
    pool.request().query(`
      SELECT COUNT(*) AS count FROM Orders o
      JOIN Order_status os ON os.status_id = o.status_id
      WHERE os.status_name IN ('Delivered', 'Completed')
    `),
    pool.request().query(`SELECT ISNULL(SUM(amount), 0) AS total FROM Payment WHERE payment_status = 'Paid'`),
    pool.request().query(`SELECT ISNULL(SUM(amount), 0) AS total FROM Payment WHERE payment_status = 'Pending'`),
    pool.request().query('SELECT ISNULL(SUM(stock_quantity), 0) AS total FROM Fabric'),
    pool.request().query(`SELECT COUNT(*) AS count FROM Delivery WHERE status NOT IN ('Delivered', 'Cancelled')`),
    pool.request().query(`
      SELECT os.status_name, COUNT(*) AS count
      FROM Orders o JOIN Order_status os ON os.status_id = o.status_id
      GROUP BY os.status_name
    `),
    pool.request().query(`
      SELECT payment_status, COUNT(*) AS count FROM Payment GROUP BY payment_status
    `),
    pool.request().query(`
      SELECT TOP 5 d.design_name, COUNT(*) AS times_ordered
      FROM Order_item oi JOIN Design d ON d.design_id = oi.design_id
      GROUP BY d.design_name ORDER BY times_ordered DESC
    `),
    pool.request().query(`
      SELECT fabric_name, type, stock_quantity FROM Fabric ORDER BY stock_quantity ASC
    `),
    pool.request().query(`
      SELECT TOP 5 o.order_id, c.name AS customer_name, o.order_date, o.total_amount, os.status_name
      FROM Orders o
      JOIN Customer c ON c.customer_id = o.customer_id
      JOIN Order_status os ON os.status_id = o.status_id
      ORDER BY o.order_id DESC
    `),
    pool.request().query(`
      SELECT TOP 5 p.payment_id, p.order_id, p.amount, p.payment_date, p.payment_status, c.name AS customer_name
      FROM Payment p
      JOIN Orders o ON o.order_id = p.order_id
      JOIN Customer c ON c.customer_id = o.customer_id
      ORDER BY p.payment_id DESC
    `),
    pool.request().query(`
      SELECT TOP 5 del.delivery_id, del.order_id, del.delivery_date, del.delivery_man, del.status, c.name AS customer_name
      FROM Delivery del
      JOIN Orders o ON o.order_id = del.order_id
      JOIN Customer c ON c.customer_id = o.customer_id
      WHERE del.status NOT IN ('Delivered', 'Cancelled')
      ORDER BY del.delivery_date ASC
    `),
  ]);

  return {
    totals: {
      customers: totalCustomers.recordset[0].count,
      orders: totalOrders.recordset[0].count,
      pendingOrders: pendingOrders.recordset[0].count,
      completedOrders: completedOrders.recordset[0].count,
      revenue: revenue.recordset[0].total,
      pendingPayments: pendingPayments.recordset[0].total,
      fabricStock: fabricStock.recordset[0].total,
      activeDeliveries: activeDeliveries.recordset[0].count,
    },
    ordersByStatus: ordersByStatus.recordset,
    paymentsByStatus: paymentsByStatus.recordset,
    popularDesigns: popularDesigns.recordset,
    fabricInventory: fabricInventory.recordset,
    recentOrders: recentOrders.recordset,
    recentPayments: recentPayments.recordset,
    upcomingDeliveries: upcomingDeliveries.recordset,
  };
}

module.exports = { getSummary };
