const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Order_status', 'status_id', {
  status_name: sql.NVarChar(50),
});

module.exports = { ...base };
