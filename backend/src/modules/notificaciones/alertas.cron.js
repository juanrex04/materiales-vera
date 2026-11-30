const cron = require('node-cron');
const { pool } = require('../../config/db');
const { APP_TZ } = require('../../config/env');
const { enviarAlertas } = require('./alertas.service');

const HORA_POR_DEFECTO = '09:00';
let tarea = null;
let ejecutando = false;

async function revisarYEnviar(hora) {
  // Evita solapamientos si un envío anterior sigue en curso
  if (ejecutando) {
    console.log('[Cron] Revisión anterior aún en curso, se omite esta ejecución.');
    return;
  }
  ejecutando = true;
  console.log(`[Cron] Iniciando revisión de alertas WhatsApp (${hora} ${APP_TZ})...`);
  try {
    const r = await enviarAlertas({ soloPendientesHoy: true, registrar: true });
    if (r.motivo === 'whatsapp_desconectado') console.log('[Cron] WhatsApp no conectado, saltando envío.');
    else if (r.motivo === 'sin_destinatarios') console.log('[Cron] No hay destinatarios configurados.');
    else if (r.motivo === 'sin_alertas') console.log('[Cron] No hay alertas pendientes.');
    else {
      for (const res of r.resultados) {
        if (res.ok) console.log(`[Cron] Mensaje enviado a ${res.numero}`);
        else console.error(`[Cron] Error enviando a ${res.numero}:`, res.error);
      }
      console.log(`[Cron] Procesadas ${r.alertas} alertas: ${r.enviados}/${r.destinatarios} destinatarios.`);
    }
  } catch (error) {
    console.error('[Cron] Error en revisión de alertas:', error);
  } finally {
    ejecutando = false;
  }
}

function detenerCron() {
  if (tarea) { tarea.stop(); tarea = null; }
}

function iniciarCron(hora) {
  detenerCron();
  const [h, m] = hora.split(':');
  const expr = `${parseInt(m)} ${parseInt(h)} * * *`;
  // timezone explícita: sin ella node-cron usa la hora del servidor (UTC en Render)
  tarea = cron.schedule(expr, () => revisarYEnviar(hora), { timezone: APP_TZ });
  console.log(`[Cron] Programado diariamente a las ${hora} (${APP_TZ}).`);
}

/** Lee la configuración guardada y programa (o no) el cron al arrancar. */
async function iniciarCronDesdeConfiguracion() {
  try {
    const [filas] = await pool.query('SELECT hora_reporte, activo FROM configuracion_whatsapp WHERE id = 1');
    if (filas.length === 0) return iniciarCron(HORA_POR_DEFECTO);
    if (!filas[0].activo) {
      console.log('[Cron] Reporte automático desactivado en configuracion_whatsapp.');
      return;
    }
    iniciarCron(String(filas[0].hora_reporte).slice(0, 5));
  } catch (e) {
    console.error('[Cron] No se pudo leer la configuración, se usa la hora por defecto:', e.message);
    iniciarCron(HORA_POR_DEFECTO);
  }
}

module.exports = { iniciarCron, detenerCron, iniciarCronDesdeConfiguracion, HORA_POR_DEFECTO };
