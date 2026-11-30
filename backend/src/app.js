const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { CORS_ORIGIN } = require('./config/env');
const { pool } = require('./config/db');
const { verificarToken, esAdmin } = require('./middlewares/auth');
const { manejadorErrores } = require('./middlewares/errores');

const authRoutes = require('./modules/auth/auth.routes');
const colaboradoresRoutes = require('./modules/colaboradores/colaboradores.routes');
const vehiculosRoutes = require('./modules/vehiculos/vehiculos.routes');
const checklistsRoutes = require('./modules/checklists/checklists.routes');
const notificacionesRoutes = require('./modules/notificaciones/notificaciones.routes');

const app = express();

// Render y otros proxies envían X-Forwarded-For; sin esto el rate limiter
// vería todas las peticiones desde la IP del proxy y bloquearía a todos juntos.
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '100kb' }));

// Health check para UptimeRobot y Render (no requiere token)
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok' });
  } catch {
    res.status(503).json({ estado: 'error' });
  }
});

// Ruta raíz: evita el 404 al abrir la URL del backend en el navegador
app.get('/', (req, res) => {
  res.json({ nombre: 'Materiales Vera API', estado: 'ok', health: '/health' });
});

// Todas las rutas /api/admin/* exigen token de Administrador
app.use('/api/admin', verificarToken, esAdmin);

app.use(authRoutes);
app.use(colaboradoresRoutes);
app.use(vehiculosRoutes);
app.use(checklistsRoutes);
app.use(notificacionesRoutes);

// Siempre al final, después de todas las rutas
app.use(manejadorErrores);

module.exports = { app };
