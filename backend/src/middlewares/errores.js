// Debe registrarse DESPUÉS de todas las rutas para poder capturar sus errores.
// Express 5 reenvía aquí también los errores de los handlers async.
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
  }
  console.error('Error no capturado:', err && err.stack ? err.stack : err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { manejadorErrores };
