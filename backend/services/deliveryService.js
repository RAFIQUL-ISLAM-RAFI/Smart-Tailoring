const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Delivery', 'delivery_id', {
  order_id: sql.Int,
  delivery_date: sql.Date,
  delivery_man: sql.NVarChar(100),
  address: sql.NVarChar(200),
  status: sql.NVarChar(50),
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['delivery_man', 'address', 'status'] });
}

module.exports = { ...base, getAll };
