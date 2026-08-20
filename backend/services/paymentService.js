const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Payment', 'payment_id', {
  order_id: sql.Int,
  amount: sql.Decimal(10, 2),
  payment_date: sql.Date,
  payment_method: sql.NVarChar(50),
  payment_status: sql.NVarChar(50),
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['payment_method', 'payment_status'] });
}

module.exports = { ...base, getAll };
