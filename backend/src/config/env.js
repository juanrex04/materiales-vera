require('dotenv').config();

// Zona horaria de la operación (Colombia no tiene horario de verano).
// Se fija ANTES de crear cualquier Date para que los cálculos de "hoy",
// los vencimientos y el cron usen la hora local y no la UTC del servidor.
const APP_TZ = process.env.APP_TZ || 'America/Bogota';
const DB_TZ_OFFSET = process.env.DB_TZ_OFFSET || '-05:00';
if (!/^[+-]\d{2}:\d{2}$/.test(DB_TZ_OFFSET)) {
  console.error(`Error: DB_TZ_OFFSET debe tener el formato ±HH:MM (recibido: ${DB_TZ_OFFSET})`);
  process.exit(1);
}
process.env.TZ = APP_TZ;

const requiredEnvVars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_DATABASE', 'JWT_SECRET'];
const missing = requiredEnvVars.filter(v => !process.env[v]);
if (missing.length > 0) {
  console.error(`Error: Faltan variables de entorno requeridas: ${missing.join(', ')}`);
  console.error('Crea un archivo .env basado en .env.example');
  process.exit(1);
}

const CORS_ORIGIN = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : 'http://localhost:5173';

module.exports = {
  APP_TZ,
  DB_TZ_OFFSET,
  CORS_ORIGIN,
  PORT: process.env.PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET,
};
