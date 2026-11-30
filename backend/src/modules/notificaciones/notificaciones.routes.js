const { Router } = require('express');
const { body, param } = require('express-validator');
const { pool, esErrorDuplicado } = require('../../config/db');
const { validar } = require('../../middlewares/validar');
const whatsapp = require('./whatsapp.client');
const { enviarAlertas } = require('./alertas.service');
const { iniciarCron, HORA_POR_DEFECTO } = require('./alertas.cron');

const router = Router();

const ERROR_INTERNO = { error: 'Error interno del servidor' };
const validarTelefono = (campo) => body(campo).trim().matches(/^\+?\d{7,15}$/);

// ==========================================
// CONEXIÓN WHATSAPP
// ==========================================
router.get('/api/admin/whatsapp-status', (req, res) => {
  res.json(whatsapp.obtenerEstado());
});

// Iniciar conexión (genera QR)
router.post('/api/admin/whatsapp-connect', (req, res) => {
  const estado = whatsapp.obtenerEstado();
  if (estado.estado === 'conectado') {
    return res.json({ mensaje: 'WhatsApp ya está conectado', estado: estado.estado });
  }
  whatsapp.iniciarSesion().catch((e) => console.error('[WhatsApp] Error al iniciar sesión:', e));
  res.json({ mensaje: 'Iniciando conexión...', estado: 'qr_pendiente' });
});

// Cancelar conexión (mientras se muestra el QR)
router.post('/api/admin/whatsapp-disconnect', (req, res) => {
  if (!whatsapp.cancelarSesion()) {
    return res.status(400).json({ error: 'No hay conexión en progreso para cancelar.' });
  }
  res.json({ mensaje: 'Conexión cancelada', estado: 'desconectado' });
});

// Cerrar sesión (desvincula el teléfono y borra la sesión guardada)
router.post('/api/admin/whatsapp-logout', async (req, res) => {
  try {
    await whatsapp.cerrarSesion();
    res.json({ mensaje: 'Sesión de WhatsApp cerrada. Puedes conectar con otra cuenta.' });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Error al cerrar sesión' });
  }
});

router.post('/api/admin/whatsapp-test', [
  validarTelefono('telefono').withMessage('Teléfono inválido'),
], validar, async (req, res) => {
  try {
    const texto = '✅ *Materiales Vera* - Mensaje de prueba.\n\nSi recibes este mensaje, la conexión WhatsApp está funcionando correctamente.';
    await whatsapp.enviarMensaje(req.body.telefono, texto);
    res.json({ mensaje: 'Mensaje de prueba enviado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Error al enviar mensaje de prueba' });
  }
});

// Envío manual de alertas (incluye las ya notificadas hoy)
const ERRORES_ENVIO = {
  whatsapp_desconectado: 'WhatsApp no está conectado. Conecte primero.',
  sin_destinatarios: 'No hay destinatarios configurados con alertas activas.',
  sin_alertas: 'No hay documentos en alerta o vencidos pendientes por notificar.',
};

router.post('/api/admin/whatsapp-send-alerts', async (req, res) => {
  try {
    const r = await enviarAlertas({ soloPendientesHoy: false, registrar: true });
    if (r.motivo) return res.status(400).json({ error: ERRORES_ENVIO[r.motivo] });
    res.json({
      mensaje: `Alertas enviadas a ${r.enviados} destinatario(s)`,
      alertas: r.alertas,
      destinatarios: r.enviados
    });
  } catch (error) {
    console.error('Error al enviar alertas manuales:', error);
    res.status(500).json({ error: 'Error al enviar alertas' });
  }
});

// ==========================================
// DESTINATARIOS DE ALERTAS
// ==========================================
router.get('/api/admin/notificaciones-config', async (req, res) => {
  try {
    const [filas] = await pool.query(`
      SELECT nc.id, nc.colaborador_id, nc.telefono, nc.recibir_alertas, c.nombre
      FROM notificaciones_config nc
      JOIN colaboradores c ON c.id = nc.colaborador_id
      ORDER BY c.nombre ASC
    `);
    res.json(filas);
  } catch (error) {
    console.error('Error al listar notificaciones config:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.post('/api/admin/notificaciones-config', [
  body('colaborador_id').isInt().withMessage('colaborador_id debe ser un número entero'),
  body('telefono').trim().notEmpty().withMessage('El teléfono es requerido'),
  validarTelefono('telefono').withMessage('Formato de teléfono inválido (ej: +573001234567)'),
], validar, async (req, res) => {
  const { colaborador_id, telefono } = req.body;
  try {
    const [existe] = await pool.query('SELECT id FROM colaboradores WHERE id = ?', [colaborador_id]);
    if (existe.length === 0) return res.status(404).json({ error: 'Colaborador no encontrado' });

    const [result] = await pool.query(
      'INSERT INTO notificaciones_config (colaborador_id, telefono) VALUES (?, ?)',
      [colaborador_id, telefono]
    );
    res.json({ id: result.insertId, mensaje: 'Destinatario guardado exitosamente' });
  } catch (error) {
    // El índice UNIQUE(colaborador_id) evita duplicados sin una consulta previa
    if (esErrorDuplicado(error)) {
      return res.status(409).json({ error: 'Este administrador ya tiene un número configurado. Edítalo en su lugar.' });
    }
    console.error('Error al crear notificación config:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.put('/api/admin/notificaciones-config/:id', [
  param('id').isInt().withMessage('ID inválido'),
  body('telefono').optional().trim()
    .matches(/^\+?\d{7,15}$/).withMessage('Formato de teléfono inválido'),
  body('recibir_alertas').optional().isBoolean().withMessage('recibir_alertas debe ser booleano'),
], validar, async (req, res) => {
  const campos = [];
  const valores = [];

  if (req.body.telefono !== undefined) { campos.push('telefono = ?'); valores.push(req.body.telefono); }
  if (req.body.recibir_alertas !== undefined) { campos.push('recibir_alertas = ?'); valores.push(req.body.recibir_alertas ? 1 : 0); }
  if (campos.length === 0) return res.status(400).json({ error: 'No hay campos para actualizar' });

  try {
    const [result] = await pool.query(`UPDATE notificaciones_config SET ${campos.join(', ')} WHERE id = ?`, [...valores, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Destinatario no encontrado' });
    res.json({ mensaje: 'Destinatario actualizado' });
  } catch (error) {
    console.error('Error al actualizar notificación config:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.delete('/api/admin/notificaciones-config/:id', [
  param('id').isInt().withMessage('ID inválido'),
], validar, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM notificaciones_config WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Destinatario no encontrado' });
    res.json({ mensaje: 'Destinatario eliminado' });
  } catch (error) {
    console.error('Error al eliminar notificación config:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

// ==========================================
// HORA DEL REPORTE AUTOMÁTICO
// ==========================================
router.get('/api/admin/configuracion-whatsapp', async (req, res) => {
  try {
    const [filas] = await pool.query('SELECT hora_reporte, activo FROM configuracion_whatsapp WHERE id = 1');
    if (filas.length === 0) return res.json({ hora_reporte: HORA_POR_DEFECTO, activo: true });
    res.json({ hora_reporte: filas[0].hora_reporte, activo: !!filas[0].activo });
  } catch (error) {
    console.error('[Config] Error leyendo configuración:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.put('/api/admin/configuracion-whatsapp', [
  body('hora_reporte').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Formato de hora inválido (HH:MM)'),
], validar, async (req, res) => {
  try {
    const { hora_reporte } = req.body;
    await pool.query(
      'INSERT INTO configuracion_whatsapp (id, hora_reporte) VALUES (1, ?) ON DUPLICATE KEY UPDATE hora_reporte = ?',
      [hora_reporte, hora_reporte]
    );
    iniciarCron(hora_reporte);
    res.json({ mensaje: 'Hora de reporte actualizada', hora_reporte });
  } catch (error) {
    console.error('[Config] Error actualizando configuración:', error);
    res.status(500).json(ERROR_INTERNO);
  }
});

module.exports = router;
