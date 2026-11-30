import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { format } = require('mysql2');
const { useMySQLAuthState } = require('../src/modules/notificaciones/whatsapp.authStore.js');

// Pool simulado: registra cada consulta ya formateada como la enviaría mysql2
function crearPoolFalso() {
  const consultas = [];
  return {
    consultas,
    query: async (sql, params) => {
      consultas.push(format(sql, params));
      return [[], []];
    },
  };
}

describe('whatsapp.authStore – escrituras agrupadas', () => {
  it('guarda y borra varias claves con una consulta de cada tipo', async () => {
    const pool = crearPoolFalso();
    const { state } = await useMySQLAuthState(pool);
    pool.consultas.length = 0; // ignora CREATE TABLE y lectura de creds

    await state.keys.set({
      'pre-key': { 1: { a: 1 }, 2: { b: 2 }, 3: null },
      session: { abc: { c: 3 } },
    });

    expect(pool.consultas).toHaveLength(2);
    const insert = pool.consultas.find((q) => q.startsWith('INSERT'));
    const del = pool.consultas.find((q) => q.startsWith('DELETE'));
    expect(insert).toContain("('pre-key-1', '{\\\"a\\\":1}')");
    expect(insert).toContain("('session-abc', '{\\\"c\\\":3}')");
    expect(insert).toContain('ON DUPLICATE KEY UPDATE data = VALUES(data)');
    expect(del).toBe("DELETE FROM whatsapp_auth WHERE id IN ('pre-key-3')");
  });

  it('divide en lotes de 100 filas', async () => {
    const pool = crearPoolFalso();
    const { state } = await useMySQLAuthState(pool);
    pool.consultas.length = 0;

    const preKeys = {};
    for (let i = 0; i < 250; i++) preKeys[i] = { k: i };
    await state.keys.set({ 'pre-key': preKeys });

    expect(pool.consultas.filter((q) => q.startsWith('INSERT'))).toHaveLength(3);
  });

  it('no consulta la base si no hay cambios', async () => {
    const pool = crearPoolFalso();
    const { state } = await useMySQLAuthState(pool);
    pool.consultas.length = 0;

    await state.keys.set({});
    expect(pool.consultas).toHaveLength(0);
  });
});
