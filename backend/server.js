// Punto de entrada: crea el servidor HTTP + socket.io y arranca los procesos
// en segundo plano (WhatsApp y cron). La lógica de la API vive en src/.
const http = require('http');
const { PORT } = require('./src/config/env');
const { pool } = require('./src/config/db');
const { app } = require('./src/app');
const { crearSocketIO } = require('./src/socket');
const whatsapp = require('./src/modules/notificaciones/whatsapp.client');
const { iniciarCronDesdeConfiguracion } = require('./src/modules/notificaciones/alertas.cron');

const server = http.createServer(app);
const io = crearSocketIO(server);

whatsapp.configurarSocket(io);
whatsapp.configurarDB(pool);

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Servidor de Materiales Vera corriendo en: http://localhost:${PORT}`);
  });

  // Procesos en segundo plano: solo al ejecutar el servidor (no en los tests).
  // OJO: deben correr en UNA sola instancia; ver README (worker de notificaciones).
  whatsapp.autoReconectar();
  iniciarCronDesdeConfiguracion();
}

module.exports = { app, pool, server };
