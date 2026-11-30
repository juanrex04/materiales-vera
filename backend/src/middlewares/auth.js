const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

const EXPIRACION_TOKEN = '8h';

function firmarToken({ id, rol, nombre, debe_cambiar_password }) {
  return jwt.sign(
    { id, rol, nombre, debe_cambiar_password: !!debe_cambiar_password },
    JWT_SECRET,
    { expiresIn: EXPIRACION_TOKEN }
  );
}

const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(403).json({ error: 'Acceso denegado. Token requerido.' });

  try {
    req.usuario = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
};

const esAdmin = (req, res, next) => {
  if (req.usuario && req.usuario.rol === 'Admin') return next();
  res.status(403).json({ error: 'Acceso denegado. Se requiere perfil de Administrador.' });
};

module.exports = { verificarToken, esAdmin, firmarToken, JWT_SECRET };
