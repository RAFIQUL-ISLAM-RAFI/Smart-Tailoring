const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Measurement', 'measurement_id', {
  customer_id: sql.Int,
  employee_id: sql.Int,
  waist: sql.Decimal(5, 2),
  sleeve: sql.Decimal(5, 2),
  length: sql.Decimal(5, 2),
  neck: sql.Decimal(5, 2),
  shoulder: sql.Decimal(5, 2),
  chest: sql.Decimal(5, 2),
  notes: sql.NVarChar(255),
});

module.exports = { ...base };
