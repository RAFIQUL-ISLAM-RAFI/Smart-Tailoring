const { sql } = require('../config/database');
const { createCrudService } = require('./crudFactory');

const base = createCrudService('Design', 'design_id', {
  design_name: sql.NVarChar(100),
  description: sql.NVarChar(255),
  category: sql.NVarChar(50),
});

async function getAll(opts) {
  return base.getAll({ ...opts, searchColumns: ['design_name', 'category', 'description'] });
}

module.exports = { ...base, getAll };
