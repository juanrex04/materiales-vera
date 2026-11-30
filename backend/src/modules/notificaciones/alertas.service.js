const { pool } = require('../../config/db');
const whatsapp = require('./whatsapp.client');
const { calcularAlertas, textoAlertas } = require('../vehiculos/vencimientos');

async function obtenerDestinatarios() {
  const [destinatarios] = await pool.query(
    `SELECT nc.id, nc.telefono, c.nombre
     FROM notificaciones_config nc
     JOIN colaboradores c ON c.id = nc.colaborador_id
     WHERE nc.recibir_alertas = 1`
  );
  return destinatarios;
}

/**
 * Calcula las alertas de documentos.
 * Con `soloPendientesHoy` descarta las que ya se notificaron hoy
 * (una sola consulta, en lugar de una por vehículo y documento).
 */
async function obtenerAlertas({ soloPendientesHoy = false } = {}) {
  const [vehiculos] = await pool.query(
    'SELECT id, placa, fecha_soat, fecha_tecnomecanica, fecha_ultimo_cambio_aceite FROM vehiculos'
  );
  let alertas = calcularAlertas(vehiculos);
  if (!soloPendientesHoy || alertas.length === 0) return alertas;

  const [enviadas] = await pool.query(
    'SELECT vehiculo_id, tipo_documento FROM notificaciones_enviadas WHERE fecha_notificacion = CURDATE()'
  );
  const yaEnviadas = new Set(enviadas.map(e => `${e.vehiculo_id}|${e.tipo_documento}`));
  alertas = alertas.filter(a => !yaEnviadas.has(`${a.vehiculo_id}|${a.tipo}`));
  return alertas;
}

async function registrarAlertasEnviadas(alertas) {
  if (alertas.length === 0) return;
  // Un solo INSERT para todas las alertas (antes era uno por alerta)
  const filas = alertas.map(() => '(?, ?, CURDATE())').join(', ');
  await pool.query(
    `INSERT IGNORE INTO notificaciones_enviadas (vehiculo_id, tipo_documento, fecha_notificacion) VALUES ${filas}`,
    alertas.flatMap(a => [a.vehiculo_id, a.tipo])
  );
}

/**
 * Envía las alertas a todos los destinatarios activos usando el envío por
 * lotes (con pausas aleatorias para no ser marcado como spam).
 * Devuelve { motivo } si no se envió nada, o el resumen del envío.
 */
async function enviarAlertas({ soloPendientesHoy, registrar }) {
  if (whatsapp.obtenerEstado().estado !== 'conectado') {
    return { motivo: 'whatsapp_desconectado' };
  }

  const destinatarios = await obtenerDestinatarios();
  if (destinatarios.length === 0) return { motivo: 'sin_destinatarios' };

  const alertas = await obtenerAlertas({ soloPendientesHoy });
  if (alertas.length === 0) return { motivo: 'sin_alertas' };

  const texto = textoAlertas(alertas);
  const resultados = await whatsapp.enviarMensajesEnLote(
    destinatarios.map(d => ({ numero: d.telefono, texto }))
  );
  const enviados = resultados.filter(r => r.ok).length;

  // Solo se marcan como notificadas si al menos un destinatario las recibió;
  // si todo falló, el siguiente intento las vuelve a incluir.
  if (registrar && enviados > 0) await registrarAlertasEnviadas(alertas);

  return { alertas: alertas.length, destinatarios: destinatarios.length, enviados, resultados };
}

module.exports = { obtenerAlertas, enviarAlertas };
