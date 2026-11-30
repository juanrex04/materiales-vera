const { Router } = require('express');
const { body, param } = require('express-validator');
const { pool, esErrorDuplicado } = require('../../config/db');
const { validar } = require('../../middlewares/validar');
const { obtenerPaginacion } = require('../../utils/paginacion');
const { enriquecerVehiculo } = require('./vencimientos');

const router = Router();

const ERROR_INTERNO = { error: 'Error interno en el servidor, notifique administración' };

const validarId = param('id').isInt({ min: 1 }).withMessage('ID de vehículo inválido');

const validacionesVehiculo = [
  body('placa')
    .trim()
    .stripLow()
    .toUpperCase()
    .notEmpty()
    .withMessage('La placa es requerida')
    .matches(/^[A-Z0-9-]{4,10}$/)
    .withMessage('La placa no es válida'),
  body('marca')
    .trim()
    .stripLow()
    .notEmpty()
    .withMessage('La marca es requerida')
    .isLength({ max: 60 })
    .withMessage('La marca no puede superar 60 caracteres')
    .matches(/^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ .,-]+$/)
    .withMessage('La marca contiene caracteres no permitidos'),
  body('capacidad_carga_kg')
    .isFloat({ min: 1 })
    .toFloat()
    .withMessage('La capacidad debe ser un número mayor a 0'),
  body('fecha_soat')
    .isISO8601()
    .withMessage('La fecha del SOAT no es válida'),
  body('fecha_tecnomecanica')
    .isISO8601()
    .withMessage('La fecha de tecnomecánica no es válida'),
  body('fecha_ultimo_cambio_aceite')
    .isISO8601()
    .withMessage('La fecha de último cambio de aceite es requerida'),
  body('estado')
    .optional({ values: 'null' })
    .trim()
    .isIn(['Disponible', 'Mantenimiento'])
    .withMessage('El estado no es válido')
];

function construirFiltrosVehiculos(req) {
  const condiciones = [];
  const parametros = [];
  const { placa, estado } = req.query;
  const tPlaca = (placa || '').trim().replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
  const tEstado = (estado || '').trim();

  if (tPlaca) {
    condiciones.push('placa LIKE ?');
    parametros.push(`%${tPlaca}%`);
  }
  if (tEstado === 'Disponible' || tEstado === 'Mantenimiento') {
    condiciones.push('estado = ?');
    parametros.push(tEstado);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, parametros };
}

// LECTURA CON CÁLCULO DE VENCIMIENTOS
router.get('/api/admin/vehiculos', async (req, res) => {
  try {
    const hoy = new Date();
    const enriquecer = (v) => enriquecerVehiculo(v, hoy);
    const { where, parametros } = construirFiltrosVehiculos(req);

    if (req.query.pagina) {
      const { porPagina, offset } = obtenerPaginacion(req);
      const [[contador], [vehiculos]] = await Promise.all([
        pool.query(`SELECT COUNT(*) as total FROM vehiculos ${where}`, parametros),
        pool.query(`SELECT * FROM vehiculos ${where} ORDER BY id ASC LIMIT ? OFFSET ?`, [...parametros, porPagina, offset])
      ]);
      return res.json({ datos: vehiculos.map(enriquecer), total: contador[0].total });
    }

    const [vehiculos] = await pool.query(`SELECT * FROM vehiculos ${where} ORDER BY id ASC`, parametros);
    res.json(vehiculos.map(enriquecer));
  } catch (err) {
    console.error('Error al listar vehículos:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.post('/api/admin/vehiculos', validacionesVehiculo, validar, async (req, res) => {
  const { placa, marca, capacidad_carga_kg, fecha_soat, fecha_tecnomecanica, estado, fecha_ultimo_cambio_aceite } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO vehiculos (placa, marca, capacidad_carga_kg, fecha_soat, fecha_tecnomecanica, estado, fecha_ultimo_cambio_aceite) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [placa, marca, capacidad_carga_kg, fecha_soat, fecha_tecnomecanica, estado || 'Disponible', fecha_ultimo_cambio_aceite || null]
    );
    res.status(201).json({ mensaje: 'Vehículo registrado', id: result.insertId });
  } catch (err) {
    if (esErrorDuplicado(err)) return res.status(400).json({ error: 'Ya existe un vehículo con esa placa.' });
    console.error('Error al crear vehículo:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.put('/api/admin/vehiculos/:id', [validarId, ...validacionesVehiculo], validar, async (req, res) => {
  const { id } = req.params;
  const { placa, marca, capacidad_carga_kg, fecha_soat, fecha_tecnomecanica, estado, fecha_ultimo_cambio_aceite } = req.body;
  try {
    await pool.query(
      'UPDATE vehiculos SET placa = ?, marca = ?, capacidad_carga_kg = ?, fecha_soat = ?, fecha_tecnomecanica = ?, estado = ?, fecha_ultimo_cambio_aceite = ? WHERE id = ?',
      [placa, marca, capacidad_carga_kg, fecha_soat, fecha_tecnomecanica, estado || 'Disponible', fecha_ultimo_cambio_aceite || null, id]
    );
    res.json({ mensaje: 'Vehículo modificado con éxito' });
  } catch (err) {
    if (esErrorDuplicado(err)) return res.status(400).json({ error: 'Ya existe un vehículo con esa placa.' });
    console.error('Error al actualizar vehículo:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.delete('/api/admin/vehiculos/:id', [validarId], validar, async (req, res) => {
  try {
    await pool.query('DELETE FROM vehiculos WHERE id = ?', [req.params.id]);
    res.json({ mensaje: 'Vehículo eliminado de la flota' });
  } catch {
    res.status(400).json({ error: 'Error al eliminar. Verifique dependencias de asignación.' });
  }
});

module.exports = router;
