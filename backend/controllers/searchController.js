const { sql, getPool } = require('../config/database');

async function search(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, data: { customers: [], orders: [], employees: [], fabrics: [], designs: [] } });
    }
    const pool = await getPool();
    const like = `%${q}%`;

    const [customers, orders, employees, fabrics, designs] = await Promise.all([
      pool.request().input('q', sql.NVarChar, like).query(
        `SELECT TOP 5 customer_id, name, phone_no FROM Customer WHERE name LIKE @q OR phone_no LIKE @q`
      ),
      pool.request().input('q', sql.NVarChar, like).query(
        `SELECT TOP 5 o.order_id, c.name AS customer_name, o.total_amount
         FROM Orders o JOIN Customer c ON c.customer_id = o.customer_id
         WHERE c.name LIKE @q OR CAST(o.order_id AS NVARCHAR) LIKE @q`
      ),
      pool.request().input('q', sql.NVarChar, like).query(
        `SELECT TOP 5 employee_id, name, specialization FROM Employee WHERE name LIKE @q OR specialization LIKE @q`
      ),
      pool.request().input('q', sql.NVarChar, like).query(
        `SELECT TOP 5 fabric_id, fabric_name, type FROM Fabric WHERE fabric_name LIKE @q OR type LIKE @q`
      ),
      pool.request().input('q', sql.NVarChar, like).query(
        `SELECT TOP 5 design_id, design_name, category FROM Design WHERE design_name LIKE @q OR category LIKE @q`
      ),
    ]);

    res.json({
      success: true,
      data: {
        customers: customers.recordset,
        orders: orders.recordset,
        employees: employees.recordset,
        fabrics: fabrics.recordset,
        designs: designs.recordset,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { search };
