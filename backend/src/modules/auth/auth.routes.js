const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { rateLimit } = require('express-rate-limit');
const { pool } = require('../../config/db');
const { validar } = require('../../middlewares/validar');
const { verificarToken, firmarToken } = require('../../middlewares/auth');

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 5,
  message: { error: 'Demasiados intentos. Intente de nuevo en 5 minutos.' }
});

router.post('/api/login', loginLimiter, [
  body('documento')
    .trim()
    .stripLow()
    .isLength({ min: 4, max: 20 })
    .withMessage('El documento debe tener entre 4 y 20 dígitos')
    .matches(/^\d+$/)
    .withMessage('El documento solo debe contener números'),
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida')
], validar, async (req, res) => {
  const { documento, password } = req.body;
  try {
    const [usuarios] = await pool.query(`
      SELECT c.id, c.nombre, c.password, c.debe_cambiar_password, r.nombre as nombre_rol
      FROM colaboradores c
      JOIN roles r ON c.rol_id = r.id
      WHERE c.documento = ?
    `, [documento]);

    if (usuarios.length === 0) return res.status(401).json({ error: 'Credenciales incorrectas.' });

    const usuario = usuarios[0];
    const contraseñaValida = await bcrypt.compare(password, usuario.password);
    if (!contraseñaValida) return res.status(401).json({ error: 'Credenciales incorrectas.' });

    const token = firmarToken({
      id: usuario.id,
      rol: usuario.nombre_rol,
      nombre: usuario.nombre,
      debe_cambiar_password: usuario.debe_cambiar_password
    });

    res.json({
      token,
      rol: usuario.nombre_rol,
      nombre: usuario.nombre,
      debe_cambiar_password: !!usuario.debe_cambiar_password
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error interno en el servidor, notifique administración' });
  }
});

// Cambio de contraseña (obligatorio en el primer inicio de sesión)
router.put('/api/cambiar-password', verificarToken, [
  body('password_nuevo')
    .isLength({ min: 8 })
    .withMessage('La nueva contraseña debe tener mínimo 8 caracteres')
    .matches(/\d/)
    .withMessage('La nueva contraseña debe contener al menos un número')
], validar, async (req, res) => {
  const { password_nuevo } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password_nuevo, 10);
    const [result] = await pool.query(
      'UPDATE colaboradores SET password = ?, debe_cambiar_password = FALSE WHERE id = ?',
      [hashedPassword, req.usuario.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Token nuevo con el flag en false (el usuario sigue con sesión activa)
    const token = firmarToken({ ...req.usuario, debe_cambiar_password: false });
    res.json({ mensaje: 'Contraseña actualizada exitosamente', token });
  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
