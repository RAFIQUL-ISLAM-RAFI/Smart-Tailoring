const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Fabric', 'fabric_id', {
  fabric_name: sql.NVarChar(100),
  type: sql.NVarChar(50),
  unit: sql.NVarChar(20),
  price_per_unit: sql.Decimal(10, 2),
  stock_quantity: sql.Int,
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['fabric_name', 'type'] });
}

module.exports = { ...base, getAll };
