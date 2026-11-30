const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const { pool, esErrorDuplicado } = require('../../config/db');
const { validar } = require('../../middlewares/validar');
const { obtenerPaginacion } = require('../../utils/paginacion');

const router = Router();

const PASSWORD_INICIAL = '12345';
const ERROR_INTERNO = { error: 'Error interno en el servidor, notifique administración' };

const validarId = param('id').isInt({ min: 1 }).withMessage('ID de colaborador inválido');

const validacionesColaborador = [
  body('nombre')
    .trim()
    .stripLow()
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres')
    .matches(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ '.]+$/)
    .withMessage('El nombre contiene caracteres no permitidos'),
  body('documento')
    .trim()
    .stripLow()
    .isLength({ min: 4, max: 20 })
    .withMessage('El documento debe tener entre 4 y 20 dígitos')
    .matches(/^\d+$/)
    .withMessage('El documento solo debe contener números'),
  body('rol_id')
    .isInt({ min: 1 })
    .toInt()
    .withMessage('El rol asignado no es válido'),
  body('licencia_conducir')
    .optional({ values: 'null' })
    .trim()
    .stripLow()
    .matches(/^[A-Za-z0-9 -]{0,20}$/)
    .withMessage('La licencia de conducción no es válida')
];

function construirFiltrosColaboradores(req) {
  const condiciones = [];
  const parametros = [];
  const joins = [];
  const { nombre, rol, excluirId, sinNotificacion } = req.query;
  const tNombre = (nombre || '').trim().replace(/[^a-zA-ZÁÉÍÓÚÜÑáéíóúüñ '.0-9-]/g, '');
  const tRol = (rol || '').trim();

  if (tNombre) {
    condiciones.push('c.nombre LIKE ?');
    parametros.push(`%${tNombre}%`);
  }
  if (tRol === 'Admin' || tRol === 'Conductor') {
    condiciones.push('r.nombre = ?');
    parametros.push(tRol);
  }
  if (excluirId && /^\d+$/.test(excluirId)) {
    condiciones.push('c.id != ?');
    parametros.push(Number(excluirId));
  }
  if (sinNotificacion === '1') {
    joins.push('LEFT JOIN notificaciones_config nc ON nc.colaborador_id = c.id');
    condiciones.push('nc.id IS NULL');
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, parametros, joinExtra: joins.join(' ') };
}

router.get('/api/admin/colaboradores', async (req, res) => {
  try {
    const { where, parametros, joinExtra } = construirFiltrosColaboradores(req);
    const from = `FROM colaboradores c JOIN roles r ON c.rol_id = r.id ${joinExtra} ${where}`;
    const seleccion = `SELECT c.id, c.nombre, c.documento, r.nombre as rol, c.licencia_conducir ${from}`;

    if (req.query.pagina) {
      const { porPagina, offset } = obtenerPaginacion(req);
      const [[contador], [rows]] = await Promise.all([
        pool.query(`SELECT COUNT(*) as total ${from}`, parametros),
        pool.query(`${seleccion} ORDER BY c.nombre ASC LIMIT ? OFFSET ?`, [...parametros, porPagina, offset])
      ]);
      return res.json({ datos: rows, total: contador[0].total });
    }

    const [rows] = await pool.query(`${seleccion} ORDER BY c.nombre ASC`, parametros);
    res.json(rows);
  } catch (err) {
    console.error('Error al listar colaboradores:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.post('/api/admin/colaboradores', validacionesColaborador, validar, async (req, res) => {
  const { nombre, documento, rol_id, licencia_conducir } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(PASSWORD_INICIAL, 10);
    const [result] = await pool.query(
      'INSERT INTO colaboradores (nombre, documento, password, rol_id, licencia_conducir, debe_cambiar_password) VALUES (?, ?, ?, ?, ?, TRUE)',
      [nombre, documento, hashedPassword, rol_id, licencia_conducir || null]
    );
    res.status(201).json({ mensaje: 'Colaborador creado exitosamente', id: result.insertId });
  } catch (err) {
    if (esErrorDuplicado(err)) return res.status(400).json({ error: 'Ya existe un colaborador con ese documento.' });
    console.error('Error al crear colaborador:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.put('/api/admin/colaboradores/:id', [validarId, ...validacionesColaborador], validar, async (req, res) => {
  const { id } = req.params;
  const { nombre, documento, rol_id, licencia_conducir } = req.body;
  try {
    await pool.query(
      'UPDATE colaboradores SET nombre = ?, documento = ?, rol_id = ?, licencia_conducir = ? WHERE id = ?',
      [nombre, documento, rol_id, licencia_conducir || null, id]
    );
    res.json({ mensaje: 'Colaborador actualizado' });
  } catch (err) {
    if (esErrorDuplicado(err)) return res.status(400).json({ error: 'Ya existe un colaborador con ese documento.' });
    console.error('Error al actualizar colaborador:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

router.delete('/api/admin/colaboradores/:id', [validarId], validar, async (req, res) => {
  try {
    await pool.query('DELETE FROM colaboradores WHERE id = ?', [req.params.id]);
    res.json({ mensaje: 'Colaborador eliminado' });
  } catch {
    res.status(400).json({ error: 'No se puede eliminar un usuario con registros activos.' });
  }
});

router.post('/api/admin/colaboradores/:id/reset-password', [validarId], validar, async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash(PASSWORD_INICIAL, 10);
    const [result] = await pool.query(
      'UPDATE colaboradores SET password = ?, debe_cambiar_password = TRUE WHERE id = ?',
      [hashedPassword, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Colaborador no encontrado' });
    }
    res.json({ mensaje: `Clave restablecida a ${PASSWORD_INICIAL}. El colaborador deberá cambiarla al iniciar sesión.` });
  } catch (err) {
    console.error('Error al restablecer contraseña:', err);
    res.status(500).json(ERROR_INTERNO);
  }
});

module.exports = router;
