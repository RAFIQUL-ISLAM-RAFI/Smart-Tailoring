const { sql, getPool } = require('../config/database');
const ApiError = require('../utils/ApiError');

/**
 * Generic CRUD service for simple lookup/reference-style tables whose
 * primary key is a plain INT (not IDENTITY) in the source schema.
 * table    - SQL table name
 * pk       - primary key column name
 * columns  - map of { fieldName: sqlType } for insertable/updatable columns
 */
function createCrudService(table, pk, columns) {
  const columnNames = Object.keys(columns);

  async function getAll({ search, searchColumns } = {}) {
    const pool = await getPool();
    const request = pool.request();
    let query = `SELECT * FROM ${table}`;
    if (search && searchColumns && searchColumns.length) {
      const clauses = searchColumns.map((c, i) => {
        request.input(`s${i}`, sql.NVarChar, `%${search}%`);
        return `${c} LIKE @s${i}`;
      });
      query += ` WHERE ${clauses.join(' OR ')}`;
    }
    query += ` ORDER BY ${pk} DESC`;
    const result = await request.query(query);
    return result.recordset;
  }

  async function getById(id) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`SELECT * FROM ${table} WHERE ${pk} = @id`);
    if (!result.recordset.length) {
      throw new ApiError(404, `${table} record ${id} not found.`);
    }
    return result.recordset[0];
  }

  async function create(data) {
    const pool = await getPool();
    const idResult = await pool.request().query(`SELECT ISNULL(MAX(${pk}), 0) + 1 AS nextId FROM ${table}`);
    const nextId = idResult.recordset[0].nextId;

    const request = pool.request();
    request.input(pk, sql.Int, nextId);
    const insertCols = [pk];
    const insertVals = [`@${pk}`];
    for (const col of columnNames) {
      insertCols.push(col);
      insertVals.push(`@${col}`);
      request.input(col, columns[col], data[col] ?? null);
    }
    await request.query(
      `INSERT INTO ${table} (${insertCols.join(', ')}) VALUES (${insertVals.join(', ')})`
    );
    return getById(nextId);
  }

  async function update(id, data) {
    await getById(id); // 404 if missing
    const pool = await getPool();
    const request = pool.request();
    request.input('id', sql.Int, id);
    const setClauses = [];
    for (const col of columnNames) {
      if (Object.prototype.hasOwnProperty.call(data, col)) {
        setClauses.push(`${col} = @${col}`);
        request.input(col, columns[col], data[col] ?? null);
      }
    }
    if (!setClauses.length) {
      throw new ApiError(400, 'No valid fields provided to update.');
    }
    await request.query(`UPDATE ${table} SET ${setClauses.join(', ')} WHERE ${pk} = @id`);
    return getById(id);
  }

  async function remove(id) {
    await getById(id); // 404 if missing
    const pool = await getPool();
    await pool.request().input('id', sql.Int, id).query(`DELETE FROM ${table} WHERE ${pk} = @id`);
    return { id };
  }

  return { getAll, getById, create, update, remove };
}

module.exports = { createCrudService };
