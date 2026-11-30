// ============================================================
// Lógica de vencimiento de documentos de los vehículos.
// Fuente única para la API (vehículos, conductor) y para las alertas.
// ============================================================

const MS_DIA = 1000 * 60 * 60 * 24;
const MESES_CAMBIO_ACEITE = 3;
const SIN_REGISTRO = -999; // sin fecha de cambio de aceite = cambio urgente

const UMBRAL_PROXIMO = { SOAT: 15, TECNOMECANICA: 15, ACEITE: 8 };
const UMBRAL_ALERTA_WHATSAPP = 1;

// Convierte Date o 'YYYY-MM-DD' en un Date a medianoche LOCAL.
// (new Date('2027-01-01') se interpreta como UTC y en Colombia
// quedaría en el día anterior, por eso las cadenas se parsean a mano.)
function aFechaLocal(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  fecha.setHours(0, 0, 0, 0);
  return fecha;
}

function diasHasta(fecha, hoy = new Date()) {
  const objetivo = aFechaLocal(fecha);
  if (!objetivo) return SIN_REGISTRO;
  return Math.round((objetivo - aFechaLocal(hoy)) / MS_DIA);
}

function proximoCambioAceite(fechaUltimoCambio) {
  const fecha = aFechaLocal(fechaUltimoCambio);
  if (!fecha) return null;
  fecha.setMonth(fecha.getMonth() + MESES_CAMBIO_ACEITE);
  return fecha;
}

function estadoSegunDias(dias, umbralProximo) {
  if (dias < 0) return 'VENCIDO';
  return dias <= umbralProximo ? 'PROXIMO' : 'OK';
}

/** Días restantes de cada documento: [{ tipo, dias }]. */
function documentosDeVehiculo(vehiculo, hoy = new Date()) {
  const aceite = proximoCambioAceite(vehiculo.fecha_ultimo_cambio_aceite);
  return [
    { tipo: 'SOAT', dias: diasHasta(vehiculo.fecha_soat, hoy) },
    { tipo: 'TECNOMECANICA', dias: diasHasta(vehiculo.fecha_tecnomecanica, hoy) },
    { tipo: 'ACEITE', dias: aceite ? diasHasta(aceite, hoy) : SIN_REGISTRO },
  ];
}

/** Devuelve el vehículo con los campos *_dias_restantes y *_estado que usa el frontend. */
function enriquecerVehiculo(vehiculo, hoy = new Date()) {
  const [soat, tecno, aceite] = documentosDeVehiculo(vehiculo, hoy);
  return {
    ...vehiculo,
    soat_dias_restantes: soat.dias,
    tecno_dias_restantes: tecno.dias,
    aceite_dias_restantes: aceite.dias,
    soat_estado: estadoSegunDias(soat.dias, UMBRAL_PROXIMO.SOAT),
    tecno_estado: estadoSegunDias(tecno.dias, UMBRAL_PROXIMO.TECNOMECANICA),
    aceite_estado: estadoSegunDias(aceite.dias, UMBRAL_PROXIMO.ACEITE),
  };
}

/** Documentos que deben notificarse por WhatsApp: [{ vehiculo_id, placa, tipo, dias }]. */
function calcularAlertas(vehiculos, hoy = new Date(), umbral = UMBRAL_ALERTA_WHATSAPP) {
  const alertas = [];
  for (const v of vehiculos) {
    for (const doc of documentosDeVehiculo(v, hoy)) {
      if (doc.dias <= umbral) {
        alertas.push({ vehiculo_id: v.id, placa: v.placa, tipo: doc.tipo, dias: doc.dias });
      }
    }
  }
  return alertas;
}

function textoAlertas(alertas) {
  const lineas = alertas.map(a => {
    let textoDias;
    if (a.dias === SIN_REGISTRO) textoDias = 'sin fecha de cambio registrada';
    else if (a.dias < 0) textoDias = `venció hace ${Math.abs(a.dias)} día(s)`;
    else if (a.dias === 0) textoDias = 'vence HOY';
    else textoDias = `vence en ${a.dias} día(s)`;
    return `• ${a.tipo} vehículo ${a.placa} ${textoDias}`;
  });
  return `⚠️ *Materiales Vera - Alerta Documentos*\n\n${lineas.join('\n')}\n\nPor favor tome las acciones necesarias a la brevedad.`;
}

module.exports = {
  SIN_REGISTRO,
  aFechaLocal,
  diasHasta,
  documentosDeVehiculo,
  enriquecerVehiculo,
  calcularAlertas,
  textoAlertas,
};
