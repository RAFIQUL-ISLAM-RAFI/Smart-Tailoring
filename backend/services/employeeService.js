const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Employee', 'employee_id', {
  name: sql.NVarChar(100),
  phone: sql.NVarChar(20),
  specialization: sql.NVarChar(100),
  salary: sql.Decimal(10, 2),
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['name', 'specialization', 'phone'] });
}

module.exports = { ...base, getAll };
