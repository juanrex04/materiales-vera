import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
process.env.TZ = 'America/Bogota';
const { diasHasta, enriquecerVehiculo, calcularAlertas, textoAlertas, SIN_REGISTRO } =
  require('../src/modules/vehiculos/vencimientos.js');

// 30 de noviembre de 2026, 10:00 a. m. hora Colombia
const HOY = new Date(2026, 10, 30, 10, 0, 0);

describe('vencimientos', () => {
  it('cuenta días calendario y acepta cadenas YYYY-MM-DD sin desfase UTC', () => {
    expect(diasHasta('2026-11-30', HOY)).toBe(0);
    expect(diasHasta('2026-12-01', HOY)).toBe(1);
    expect(diasHasta('2026-11-29', HOY)).toBe(-1);
    expect(diasHasta(new Date(2026, 11, 15), HOY)).toBe(15);
  });

  it('sin fecha devuelve SIN_REGISTRO', () => {
    expect(diasHasta(null, HOY)).toBe(SIN_REGISTRO);
  });

  it('enriquece el vehículo con estados según umbrales', () => {
    const v = enriquecerVehiculo({
      fecha_soat: '2026-12-15',          // 15 días → PROXIMO
      fecha_tecnomecanica: '2026-11-29', // vencida
      fecha_ultimo_cambio_aceite: '2026-06-01' // próximo cambio 2026-09-01 → vencido
    }, HOY);
    expect(v.soat_estado).toBe('PROXIMO');
    expect(v.tecno_estado).toBe('VENCIDO');
    expect(v.aceite_dias_restantes).toBe(-90);
    expect(v.aceite_estado).toBe('VENCIDO');
  });

  it('aceite sin registro se marca urgente', () => {
    const v = enriquecerVehiculo({ fecha_soat: '2027-01-01', fecha_tecnomecanica: '2027-01-01', fecha_ultimo_cambio_aceite: null }, HOY);
    expect(v.aceite_dias_restantes).toBe(SIN_REGISTRO);
    expect(v.aceite_estado).toBe('VENCIDO');
  });

  it('genera alertas solo para documentos a 1 día o menos', () => {
    const alertas = calcularAlertas([
      { id: 1, placa: 'AAA111', fecha_soat: '2026-12-01', fecha_tecnomecanica: '2027-05-01', fecha_ultimo_cambio_aceite: '2026-10-01' },
    ], HOY);
    expect(alertas).toEqual([{ vehiculo_id: 1, placa: 'AAA111', tipo: 'SOAT', dias: 1 }]);
    expect(textoAlertas(alertas)).toContain('SOAT vehículo AAA111 vence en 1 día(s)');
  });
});
