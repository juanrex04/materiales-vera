const { initAuthCreds, BufferJSON, proto } = require('@whiskeysockets/baileys');

// Filas por consulta en las escrituras agrupadas (evita superar max_allowed_packet)
const TAMANO_LOTE = 100;

const enLotes = (lista, tamano) => {
  const lotes = [];
  for (let i = 0; i < lista.length; i += tamano) lotes.push(lista.slice(i, i + tamano));
  return lotes;
};

// Crea la tabla si no existe (se ejecuta una sola vez al iniciar sesión)
async function asegurarTabla(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS whatsapp_auth (
      id VARCHAR(255) PRIMARY KEY,
      data LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
}

/**
 * Reemplazo de useMultiFileAuthState pero guardando en MySQL/TiDB.
 * Necesario porque el plan Free de Render no tiene disco persistente:
 * cada redeploy o reinicio del contenedor borraría la carpeta de sesión.
 */
async function useMySQLAuthState(pool) {
  await asegurarTabla(pool);

  const escribir = async (id, data) => {
    const json = JSON.stringify(data, BufferJSON.replacer);
    await pool.query(
      'INSERT INTO whatsapp_auth (id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = ?',
      [id, json, json]
    );
  };

  const leer = async (id) => {
    const [filas] = await pool.query('SELECT data FROM whatsapp_auth WHERE id = ?', [id]);
    if (filas.length === 0) return null;
    try {
      return JSON.parse(filas[0].data, BufferJSON.reviver);
    } catch {
      return null;
    }
  };

  const credsGuardadas = await leer('creds');
  const creds = credsGuardadas || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        // Una sola consulta con IN (...) en vez de un SELECT por clave:
        // evita agotar el pool de conexiones que comparte con la API.
        get: async (type, ids) => {
          const data = {};
          if (ids.length === 0) return data;
          const claves = ids.map((id) => `${type}-${id}`);
          const [filas] = await pool.query('SELECT id, data FROM whatsapp_auth WHERE id IN (?)', [claves]);
          const porClave = new Map(filas.map((f) => [f.id, f.data]));
          for (const id of ids) {
            let value = null;
            const crudo = porClave.get(`${type}-${id}`);
            if (crudo) {
              try { value = JSON.parse(crudo, BufferJSON.reviver); } catch { value = null; }
            }
            if (type === 'app-state-sync-key' && value) {
              value = proto.Message.AppStateSyncKeyData.fromObject(value);
            }
            data[id] = value;
          }
          return data;
        },
        // Escrituras agrupadas: un INSERT múltiple y un DELETE con IN (...)
        // por lote, en vez de una consulta por clave (Baileys puede guardar
        // cientos de pre-keys de una vez al vincular el teléfono).
        set: async (data) => {
          const filas = [];
          const borrar = [];
          for (const categoria in data) {
            for (const id in data[categoria]) {
              const valor = data[categoria][id];
              const clave = `${categoria}-${id}`;
              if (valor) filas.push([clave, JSON.stringify(valor, BufferJSON.replacer)]);
              else borrar.push(clave);
            }
          }
          await Promise.all([
            ...enLotes(filas, TAMANO_LOTE).map((lote) => pool.query(
              'INSERT INTO whatsapp_auth (id, data) VALUES ? ON DUPLICATE KEY UPDATE data = VALUES(data)',
              [lote]
            )),
            ...enLotes(borrar, TAMANO_LOTE).map((lote) => pool.query(
              'DELETE FROM whatsapp_auth WHERE id IN (?)',
              [lote]
            )),
          ]);
        },
      },
    },
    saveCreds: () => escribir('creds', creds),
    // Borra TODA la sesión de WhatsApp (usar en logout/reset)
    clearAuth: async () => {
      await pool.query('DELETE FROM whatsapp_auth');
    },
  };
}

module.exports = { useMySQLAuthState };