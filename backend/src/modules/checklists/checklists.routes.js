const { Router } = require('express');
const { body } = require('express-validator');
const { pool, esErrorDuplicado, conTransaccion } = require('../../config/db');
const { validar } = require('../../middlewares/validar');
const { verificarToken } = require('../../middlewares/auth');
const { obtenerPaginacion } = require('../../utils/paginacion');
const { enriquecerVehiculo } = require('../vehiculos/vencimientos');

const router = Router();

const MSG_VEHICULO_YA_VERIFICADO = 'Este vehículo ya fue verificado por otro conductor el día de hoy.';
const MSG_CONDUCTOR_YA_VERIFICO = 'Ya realizaste tu inspección de hoy. Solo se permite una por día.';

// Puntos de la inspección preoperacional (orden = orden de columnas en el INSERT)
const CAMPOS_CHECKLIST = [
  'luces_frontales', 'luces_traseras', 'direccionales_delanteras', 'direccionales_traseras',
  'espejos_laterales', 'alarma_retroceso', 'pito', 'freno_servicio', 'freno_emergencia',
  'direccion_suspension', 'cinturon_seguridad', 'vidrio_frontal', 'limpia_brisas',
  'silleteria', 'indicadores_tablero', 'baterias_cables', 'presion_aire', 'llantas_estado',
  'fugas_hidraulicas', 'pasadores_suspension', 'fugas_aire', 'grapas_chasis', 'cadena_cardan',
  'acoples_rapidos', 'mangueras', 'estado_volco', 'soporte_volco', 'tanque_combustible',
  'motor', 'sistema_cargado', 'ganchos_compuerta', 'soportes_buge', 'documentos', 'gato',
  'cruceta', 'taco', 'caja_herramientas', 'llanta_repuesto', 'linterna', 'senales_carretera',
  'botiquin', 'extintor'
];

// Puntos críticos: si alguno falla, el vehículo pasa a Mantenimiento
const CAMPOS_CRITICOS = ['freno_servicio', 'freno_emergencia', 'llantas_estado', 'documentos'];

const COLUMNAS_INSERT = ['vehiculo_id', 'colaborador_id', 'fecha', 'hora', ...CAMPOS_CHECKLIST, 'observaciones', 'apto_para_trabajar'];
const PLACEHOLDERS_INSERT = ['?', '?', 'CURRENT_DATE()', 'CURRENT_TIME()', ...CAMPOS_CHECKLIST.map(() => '?'), '?', '?'];
const SQL_INSERT_CHECKLIST = `INSERT INTO checklists_diarios (${COLUMNAS_INSERT.join(', ')}) VALUES (${PLACEHOLDERS_INSERT.join(', ')})`;

const validacionesChecklist = [
  body('vehiculo_id').isInt({ min: 1 }).toInt().withMessage('Vehículo inválido'),
  ...CAMPOS_CHECKLIST.map(campo =>
    body(campo)
      .isBoolean()
      .toBoolean()
      .withMessage(`El campo ${campo.replace(/_/g, ' ')} debe ser verdadero o falso`)
  ),
  body('observaciones')
    .optional({ values: 'null' })
    .trim()
    .stripLow()
    .isLength({ max: 1000 })
    .withMessage('Las observaciones no pueden superar 1000 caracteres')
];

async function vehiculoVerificadoHoy(vehiculoId) {
  const [filas] = await pool.query(
    'SELECT id FROM checklists_diarios WHERE vehiculo_id = ? AND fecha = CURRENT_DATE() LIMIT 1',
    [vehiculoId]
  );
  return filas.length > 0;
}

async function obtenerChecklistConductorHoy(colaboradorId) {
  const [filas] = await pool.query(
    `SELECT c.id, v.placa
     FROM checklists_diarios c
     JOIN vehiculos v ON v.id = c.vehiculo_id
     WHERE c.colaborador_id = ? AND c.fecha = CURRENT_DATE()
     LIMIT 1`,
    [colaboradorId]
  );
  return filas[0] || null;
}

// ------------------------------------------------------------
// CONDUCTOR
// ------------------------------------------------------------
router.get('/api/conductor/vehiculos-disponibles', verificarToken, async (req, res) => {
  try {
    const checklistConductor = await obtenerChecklistConductorHoy(req.usuario.id);
    if (checklistConductor) {
      return res.json({ yaRealizadoHoy: true, vehiculo: { placa: checklistConductor.placa }, vehiculos: [] });
    }

    // Vehículos que NO tienen checklist registrado hoy
    const [vehiculos] = await pool.query(`
      SELECT v.id, v.placa, v.marca, v.estado,
             DATE_FORMAT(v.fecha_soat, '%Y-%m-%d') as fecha_soat,
             DATE_FORMAT(v.fecha_tecnomecanica, '%Y-%m-%d') as fecha_tecnomecanica,
             DATE_FORMAT(v.fecha_ultimo_cambio_aceite, '%Y-%m-%d') as fecha_ultimo_cambio_aceite
      FROM vehiculos v
      WHERE NOT EXISTS (
        SELECT 1 FROM checklists_diarios c
        WHERE c.vehiculo_id = v.id AND c.fecha = CURRENT_DATE()
      )
    `);

    const hoy = new Date();
    res.json({ yaRealizadoHoy: false, vehiculo: null, vehiculos: vehiculos.map(v => enriquecerVehiculo(v, hoy)) });
  } catch (error) {
    console.error('Error al obtener vehículos:', error);
    res.status(500).json({ error: 'Error en el servidor al consultar vehículos.' });
  }
});

router.post('/api/conductor/checklist', verificarToken, validacionesChecklist, validar, async (req, res) => {
  const data = req.body;
  const colaborador_id = req.usuario.id;
  const apto_para_trabajar = CAMPOS_CRITICOS.every(campo => data[campo] === true);

  try {
    // Validaciones previas (para dar un mensaje claro). La garantía real la dan
    // los índices UNIQUE (vehiculo_id, fecha) y (colaborador_id, fecha).
    const [yaVerificado, checklistConductor] = await Promise.all([
      vehiculoVerificadoHoy(data.vehiculo_id),
      obtenerChecklistConductorHoy(colaborador_id)
    ]);
    if (yaVerificado) return res.status(400).json({ error: MSG_VEHICULO_YA_VERIFICADO });
    if (checklistConductor) return res.status(400).json({ error: MSG_CONDUCTOR_YA_VERIFICO });

    const values = [
      data.vehiculo_id,
      colaborador_id,
      ...CAMPOS_CHECKLIST.map(campo => data[campo]),
      data.observaciones,
      apto_para_trabajar
    ];

    // Insert + cambio de estado en una sola transacción
    await conTransaccion(async (conexion) => {
      await conexion.query(SQL_INSERT_CHECKLIST, values);
      if (!apto_para_trabajar) {
        await conexion.query("UPDATE vehiculos SET estado = 'Mantenimiento' WHERE id = ?", [data.vehiculo_id]);
      }
    });

    res.json({ success: true, message: 'Checklist guardado con éxito.', apto: apto_para_trabajar });
  } catch (error) {
    if (esErrorDuplicado(error)) {
      const porConductor = String(error.sqlMessage || error.message).includes('colaborador');
      return res.status(400).json({ error: porConductor ? MSG_CONDUCTOR_YA_VERIFICO : MSG_VEHICULO_YA_VERIFICADO });
    }
    console.error('Error al insertar checklist:', error);
    res.status(500).json({ error: 'Error interno al guardar la inspección.' });
  }
});

// ------------------------------------------------------------
// ADMIN - HISTORIAL
// ------------------------------------------------------------
function construirFiltrosChecklists(req) {
  const condiciones = [];
  const parametros = [];
  const { texto, placa, fechaInicio, fechaFin, estado } = req.query;
  const tTexto = (texto || '').trim();
  const tPlaca = (placa || '').trim().toUpperCase();
  const tFechaInicio = (fechaInicio || '').trim();
  const tFechaFin = (fechaFin || '').trim();
  const tEstado = (estado || '').trim();

  if (tPlaca) {
    condiciones.push('v.placa = ?');
    parametros.push(tPlaca);
  }
  if (tTexto) {
    condiciones.push('(col.nombre LIKE ?)');
    parametros.push(`%${tTexto}%`);
  }
  if (tFechaInicio) {
    condiciones.push('c.fecha >= ?');
    parametros.push(tFechaInicio);
  }
  if (tFechaFin) {
    // +1 día para incluir todo el día final
    condiciones.push('c.fecha < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(tFechaFin);
  }
  if (tEstado === 'apto') {
    condiciones.push('c.apto_para_trabajar = 1');
  } else if (tEstado === 'falla') {
    condiciones.push('c.apto_para_trabajar = 0');
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, parametros };
}

const FROM_CHECKLISTS = `
  FROM checklists_diarios c
  JOIN vehiculos v ON c.vehiculo_id = v.id
  JOIN colaboradores col ON c.colaborador_id = col.id
`;

const SELECT_CHECKLISTS = `
  SELECT
    c.*,
    DATE_FORMAT(c.fecha, '%Y-%m-%d') as fecha_formateada,
    v.placa, v.marca,
    v.fecha_soat, v.fecha_tecnomecanica,
    col.nombre AS conductor
  ${FROM_CHECKLISTS}
`;

router.get('/api/admin/checklists', async (req, res) => {
  try {
    const { where, parametros } = construirFiltrosChecklists(req);
    const { porPagina, offset } = obtenerPaginacion(req);

    const [[contador], [checklists]] = await Promise.all([
      pool.query(`SELECT COUNT(*) as total ${FROM_CHECKLISTS} ${where}`, parametros),
      pool.query(
        `${SELECT_CHECKLISTS} ${where} ORDER BY c.fecha DESC, c.hora DESC LIMIT ? OFFSET ?`,
        [...parametros, porPagina, offset]
      )
    ]);
    res.json({ datos: checklists, total: contador[0].total });
  } catch (error) {
    console.error('Error al obtener checklists:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// EXPORTACIÓN COMPLETA (SIN PAGINACIÓN) PARA EL PDF SEMANAL
router.get('/api/admin/checklists/exportar', async (req, res) => {
  try {
    const { where, parametros } = construirFiltrosChecklists(req);
    const [checklists] = await pool.query(
      `${SELECT_CHECKLISTS} ${where} ORDER BY c.fecha ASC, c.hora ASC`,
      parametros
    );
    res.json(checklists);
  } catch (error) {
    console.error('Error al exportar checklists:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
