const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { CORS_ORIGIN, JWT_SECRET } = require('./config/env');

// Socket.io solo para administradores (estado/QR de WhatsApp en tiempo real)
function crearSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: CORS_ORIGIN, credentials: true }
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Token requerido'));

      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded.rol !== 'Admin') return next(new Error('No autorizado'));

      socket.data.usuario = decoded;
      next();
    } catch {
      next(new Error('Token inválido o expirado'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('admin-room');
    if (process.env.VERBOSE_SOCKETS === 'true') {
      console.log(`[Socket] Admin conectado: ${socket.data.usuario.nombre}`);
      socket.on('disconnect', () => {
        console.log(`[Socket] Admin desconectado: ${socket.data.usuario.nombre}`);
      });
    }
  });

  return io;
}

module.exports = { crearSocketIO };
