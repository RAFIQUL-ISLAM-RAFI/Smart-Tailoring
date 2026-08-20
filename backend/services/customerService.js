const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Customer', 'customer_id', {
  name: sql.NVarChar(100),
  address: sql.NVarChar(200),
  phone_no: sql.NVarChar(20),
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['name', 'address', 'phone_no'] });
}

module.exports = { ...base, getAll };
