const { sql, getPool } = require('../config/database');
const ApiError = require('../utils/ApiError');

const LIST_QUERY = `
  SELECT o.order_id, o.order_date, o.total_amount,
         c.customer_id, c.name AS customer_name, c.phone_no AS customer_phone,
         os.status_id, os.status_name,
         p.payment_status, p.payment_method,
         d.status AS delivery_status
  FROM Orders o
  JOIN Customer c ON c.customer_id = o.customer_id
  JOIN Order_status os ON os.status_id = o.status_id
  LEFT JOIN Payment p ON p.order_id = o.order_id
  LEFT JOIN Delivery d ON d.order_id = o.order_id
`;

async function getAll({ search, status } = {}) {
  const pool = await getPool();
  const request = pool.request();
  let query = LIST_QUERY;
  const clauses = [];
  if (search) {
    request.input('search', sql.NVarChar, `%${search}%`);
    clauses.push('(c.name LIKE @search OR CAST(o.order_id AS NVARCHAR) LIKE @search)');
  }
  if (status) {
    request.input('status', sql.Int, status);
    clauses.push('o.status_id = @status');
  }
  if (clauses.length) query += ` WHERE ${clauses.join(' AND ')}`;
  query += ' ORDER BY o.order_id DESC';
  const result = await request.query(query);
  return result.recordset;
}

async function getById(id) {
  const pool = await getPool();
  const orderResult = await pool.request().input('id', sql.Int, id).query(`
    SELECT o.*, c.name AS customer_name, c.address AS customer_address, c.phone_no AS customer_phone,
           os.status_name
    FROM Orders o
    JOIN Customer c ON c.customer_id = o.customer_id
    JOIN Order_status os ON os.status_id = o.status_id
    WHERE o.order_id = @id
  `);
  if (!orderResult.recordset.length) {
    throw new ApiError(404, `Order ${id} not found.`);
  }
  const order = orderResult.recordset[0];

  const itemsResult = await pool.request().input('id', sql.Int, id).query(`
    SELECT oi.*, d.design_name, d.category, f.fabric_name, f.unit
    FROM Order_item oi
    JOIN Design d ON d.design_id = oi.design_id
    JOIN Fabric f ON f.fabric_id = oi.fabric_id
    WHERE oi.order_id = @id
  `);

  const paymentsResult = await pool.request().input('id', sql.Int, id).query(
    'SELECT * FROM Payment WHERE order_id = @id ORDER BY payment_date DESC'
  );

  const deliveryResult = await pool.request().input('id', sql.Int, id).query(
    'SELECT * FROM Delivery WHERE order_id = @id'
  );

  const measurementResult = await pool.request().input('cid', sql.Int, order.customer_id).query(
    'SELECT TOP 1 * FROM Measurement WHERE customer_id = @cid ORDER BY measurement_id DESC'
  );

  return {
    ...order,
    items: itemsResult.recordset,
    payments: paymentsResult.recordset,
    deliveries: deliveryResult.recordset,
    latestMeasurement: measurementResult.recordset[0] || null,
  };
}

async function create({ customer_id, status_id, order_date, items }) {
  if (!customer_id || !status_id || !order_date || !Array.isArray(items) || !items.length) {
    throw new ApiError(400, 'customer_id, status_id, order_date and at least one item are required.');
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    const idResult = await new sql.Request(transaction).query(
      'SELECT ISNULL(MAX(order_id), 0) + 1 AS nextId FROM Orders'
    );
    const orderId = idResult.recordset[0].nextId;

    const totalAmount = items.reduce((sum, it) => sum + Number(it.quantity) * Number(it.price), 0);

    await new sql.Request(transaction)
      .input('order_id', sql.Int, orderId)
      .input('customer_id', sql.Int, customer_id)
      .input('status_id', sql.Int, status_id)
      .input('order_date', sql.Date, order_date)
      .input('total_amount', sql.Decimal(10, 2), totalAmount)
      .query(
        `INSERT INTO Orders (order_id, customer_id, status_id, order_date, total_amount)
         VALUES (@order_id, @customer_id, @status_id, @order_date, @total_amount)`
      );

    let itemIdResult = await new sql.Request(transaction).query(
      'SELECT ISNULL(MAX(order_item_id), 0) AS maxId FROM Order_item'
    );
    let nextItemId = itemIdResult.recordset[0].maxId;

    for (const item of items) {
      nextItemId += 1;
      await new sql.Request(transaction)
        .input('order_item_id', sql.Int, nextItemId)
        .input('order_id', sql.Int, orderId)
        .input('design_id', sql.Int, item.design_id)
        .input('fabric_id', sql.Int, item.fabric_id)
        .input('quantity', sql.Int, item.quantity)
        .input('price', sql.Decimal(10, 2), item.price)
        .query(
          `INSERT INTO Order_item (order_item_id, order_id, design_id, fabric_id, quantity, price)
           VALUES (@order_item_id, @order_id, @design_id, @fabric_id, @quantity, @price)`
        );
    }

    await transaction.commit();
    return getById(orderId);
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

async function updateStatus(id, status_id) {
  const pool = await getPool();
  await pool
    .request()
    .input('id', sql.Int, id)
    .input('status_id', sql.Int, status_id)
    .query('UPDATE Orders SET status_id = @status_id WHERE order_id = @id');
  return getById(id);
}

async function remove(id) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    await new sql.Request(transaction).input('id', sql.Int, id).query('DELETE FROM Payment WHERE order_id = @id');
    await new sql.Request(transaction).input('id', sql.Int, id).query('DELETE FROM Delivery WHERE order_id = @id');
    await new sql.Request(transaction).input('id', sql.Int, id).query('DELETE FROM Order_item WHERE order_id = @id');
    const result = await new sql.Request(transaction)
      .input('id', sql.Int, id)
      .query('DELETE FROM Orders WHERE order_id = @id');
    if (result.rowsAffected[0] === 0) {
      throw new ApiError(404, `Order ${id} not found.`);
    }
    await transaction.commit();
    return { id };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = { getAll, getById, create, updateStatus, remove };
