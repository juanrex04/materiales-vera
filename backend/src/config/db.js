const mysql = require('mysql2/promise');
const { DB_TZ_OFFSET } = require('./env');

// Pool único de la aplicación: todos los módulos lo importan desde aquí.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE) || 10,
  queueLimit: 0,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
});

// CURRENT_DATE()/CURDATE()/CURRENT_TIME() deben devolver la fecha y hora de
// Colombia, no la UTC del servidor de base de datos.
pool.pool.on('connection', (conexion) => {
  conexion.query(`SET time_zone = '${DB_TZ_OFFSET}'`);
});

const esErrorDuplicado = (err) => err && err.code === 'ER_DUP_ENTRY';

/**
 * Ejecuta `fn(conexion)` dentro de una transacción y libera la conexión al final.
 * Si `fn` lanza un error se hace rollback y el error se propaga.
 */
async function conTransaccion(fn) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await fn(conexion);
    await conexion.commit();
    return resultado;
  } catch (err) {
    try { await conexion.rollback(); } catch { /* conexión ya cerrada */ }
    throw err;
  } finally {
    conexion.release();
  }
}

module.exports = { pool, esErrorDuplicado, conTransaccion };
