import { ITEMS_CHECKLIST } from './checklistItems.js';

// Puntos del checklist con la redacción completa que va en los reportes PDF
// (las claves coinciden con utils/checklistItems.js y con el backend).
export const CATEGORIAS_REVISION = [
  {
    titulo: 'LUCES Y SEGURIDAD',
    items: [
      { key: 'luces_frontales', label: 'Frontales de servicio (altas y bajas)' },
      { key: 'luces_traseras', label: 'Traseras de trabajo (Reflector)' },
      { key: 'direccionales_delanteras', label: 'Direccionales delanteras de parqueo' },
      { key: 'direccionales_traseras', label: 'Direccionales traseras de parqueo' },
      { key: 'espejos_laterales', label: 'Espejos laterales' },
      { key: 'alarma_retroceso', label: 'Alarma de retroceso' },
      { key: 'pito', label: 'Pito' }
    ]
  },
  {
    titulo: 'CABINA Y FRENOS',
    items: [
      { key: 'freno_servicio', label: 'Freno de servicio' },
      { key: 'freno_emergencia', label: 'Freno de emergencia' },
      { key: 'direccion_suspension', label: 'Dirección/suspensión (terminales)' },
      { key: 'cinturon_seguridad', label: 'Cinturón de seguridad' },
      { key: 'vidrio_frontal', label: 'Vidrio frontal (en buen estado)' },
      { key: 'limpia_brisas', label: 'Limpia brisas' },
      { key: 'silleteria', label: 'Silletería y tapicería' },
      { key: 'indicadores_tablero', label: 'Indicadores (hidráulicos, voltímetro, etc)' },
      { key: 'baterias_cables', label: 'Baterías y cables' },
      { key: 'presion_aire', label: 'Presión de Aire' }
    ]
  },
  {
    titulo: 'MECÁNICA Y VOLCO',
    items: [
      { key: 'llantas_estado', label: 'Llantas en buen estado (sin cortaduras ni abultamientos)' },
      { key: 'fugas_hidraulicas', label: 'Control de fugas hidráulicas' },
      { key: 'pasadores_suspension', label: 'Pasadores, suspensión' },
      { key: 'fugas_aire', label: 'Control fuga de aire' },
      { key: 'grapas_chasis', label: 'Grapas y anclajes de chasis' },
      { key: 'cadena_cardan', label: 'Cadena del cardán' },
      { key: 'acoples_rapidos', label: 'Acoples rápidos' },
      { key: 'mangueras', label: 'Mangueras' },
      { key: 'estado_volco', label: 'Estado general del volco' },
      { key: 'soporte_volco', label: 'Soporte del volco (Gato hidráulico)' },
      { key: 'tanque_combustible', label: 'Tanque de combustible (abrazaderas soporte)' },
      { key: 'motor', label: 'Motor' },
      { key: 'sistema_cargado', label: 'Sistema de cargado' },
      { key: 'ganchos_compuerta', label: 'Ganchos compuerta' },
      { key: 'soportes_buge', label: 'Soportes buje volco' }
    ]
  },
  {
    titulo: 'DOCUMENTOS Y KIT CARRETERA',
    items: [
      { key: 'documentos', label: 'Documentos conductor y del vehículo' },
      { key: 'gato', label: 'Gato' },
      { key: 'cruceta', label: 'Cruceta' },
      { key: 'taco', label: 'Taco' },
      { key: 'caja_herramientas', label: 'Caja de Herramientas' },
      { key: 'llanta_repuesto', label: 'Llanta de Repuesto' },
      { key: 'linterna', label: 'Linterna' },
      { key: 'senales_carretera', label: 'Señales de Carretera (Triángulos)' },
      { key: 'botiquin', label: 'Botiquín de Primeros Auxilios' },
      { key: 'extintor', label: 'Extintor de incendio (10 lbs) PQS' }
    ]
  }
];



// ============================================================
// CONFIGURACIÓN GENERAL
// ============================================================

// Puntos críticos: misma fuente que la vista del conductor (y CAMPOS_CRITICOS del backend)
const CAMPOS_CRITICOS = new Set(ITEMS_CHECKLIST.filter(i => i.critico).map(i => i.campo));

// A4 horizontal: 842 x 595 pt
const MARGEN = 18;
const ANCHO_UTIL = 842 - MARGEN * 2;

const COLOR = {
  marca: '#1e3a8a',
  texto: '#0f172a',
  suave: '#475569',
  borde: '#cbd5e1',
  fondoInfo: '#f1f5f9',
  ok: '#16a34a',
  okFondo: '#dcfce7',
  falla: '#dc2626',
  fallaFondo: '#fee2e2',
  sinDato: '#f1f5f9',
};

const TEXTO_FALLA = 'FALLA';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const DIAS_CORTOS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

// ============================================================
// FECHAS ('YYYY-MM-DD' en UTC para evitar desfases de zona horaria)
// ============================================================
function aISO(fecha) {
  return String(fecha || '').split('T')[0];
}

function parseISO(iso) {
  const [a, m, d] = aISO(iso).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function formatISO(fecha) {
  return fecha.toISOString().slice(0, 10);
}

function sumarDias(fecha, dias) {
  const f = new Date(fecha);
  f.setUTCDate(f.getUTCDate() + dias);
  return f;
}

function formatearFechaLarga(fecha) {
  if (!fecha) return 'No registrada';
  const texto = aISO(fecha);
  const partes = texto.split('-');
  if (partes.length !== 3) return texto;
  const mes = MESES[parseInt(partes[1]) - 1];
  if (!mes) return texto;
  return `${parseInt(partes[2])} de ${mes} de ${partes[0]}`;
}

function formatearFechaCorta(iso) {
  const [, m, d] = aISO(iso).split('-');
  return `${d}/${m}`;
}

function fechaGeneracion() {
  const a = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(a.getDate())}/${pad(a.getMonth() + 1)}/${a.getFullYear()} ${pad(a.getHours())}:${pad(a.getMinutes())}`;
}

const horaCorta = (hora) => (hora ? String(hora).slice(0, 5) : '');

// Primer nombre + primer apellido (para columnas estrechas)
function nombreCorto(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/);
  if (partes.length <= 2) return partes.join(' ');
  return `${partes[0]} ${partes[partes.length >= 4 ? 2 : 1]}`;
}

// ============================================================
// LOGO
// ============================================================
let logoCache = null;

export async function precargarLogo() {
  if (logoCache) return logoCache;
  try {
    const res = await fetch('/logo.png');
    const blob = await res.blob();
    logoCache = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    logoCache = null;
  }
  return logoCache;
}

// ============================================================
// BLOQUES COMUNES
// ============================================================
function encabezado(titulo, numeroDoc) {
  return [
    {
      columns: [
        logoCache
          ? { image: logoCache, fit: [46, 46], width: 60 }
          : { text: '', width: 60 },
        {
          width: '*',
          stack: [
            { text: 'VERA S.A.S.', fontSize: 15, bold: true, color: COLOR.marca, alignment: 'center' },
            { text: titulo, fontSize: 11, bold: true, color: COLOR.texto, alignment: 'center', margin: [0, 3, 0, 0] },
          ],
        },
        {
          width: 150,
          alignment: 'right',
          fontSize: 7.5,
          color: COLOR.suave,
          stack: [
            { text: [{ text: 'N° Doc: ', bold: true }, numeroDoc] },
            { text: [{ text: 'Generado: ', bold: true }, fechaGeneracion()], margin: [0, 2, 0, 0] },
          ],
        },
      ],
      columnGap: 8,
    },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: ANCHO_UTIL, y2: 0, lineWidth: 1.5, lineColor: COLOR.marca }], margin: [0, 6, 0, 8] },
  ];
}

function piePagina() {
  const fecha = fechaGeneracion();
  return (paginaActual, totalPaginas) => ({
    columns: [
      { text: `Materiales Vera – VERA S.A.S.  |  Generado ${fecha}`, fontSize: 7, color: '#78716c' },
      { text: `Página ${paginaActual} de ${totalPaginas}`, fontSize: 7, color: '#78716c', alignment: 'right' },
    ],
    margin: [MARGEN, 6, MARGEN, 0],
  });
}

const LAYOUT_TABLA = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => COLOR.borde,
  vLineColor: () => COLOR.borde,
  paddingTop: () => 1.5,
  paddingBottom: () => 1.5,
};

// Matriz: filas más compactas para que una semana completa quepa en una página
const LAYOUT_MATRIZ = {
  ...LAYOUT_TABLA,
  paddingTop: () => 0.2,
  paddingBottom: () => 0,
};

const LAYOUT_INFO = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => '#94a3b8',
  vLineColor: () => '#94a3b8',
};

function celdaDato(etiqueta, valor, fillColor) {
  return { text: [{ text: `${etiqueta}: `, bold: true }, valor ?? ''], fillColor, margin: [4, 3, 4, 3] };
}

function celdaEstado(ok) {
  return ok
    ? { text: 'OK', alignment: 'center', bold: true, color: '#ffffff', fillColor: COLOR.ok }
    : { text: TEXTO_FALLA, alignment: 'center', bold: true, color: '#ffffff', fillColor: COLOR.falla };
}

function etiquetaItem(item, fontSize) {
  const critico = CAMPOS_CRITICOS.has(item.key);
  return {
    text: critico ? [item.label, { text: '  CRÍTICO', bold: true, fontSize: fontSize - 1.5, color: COLOR.falla }] : item.label,
    fontSize,
  };
}

function lineaFirma(titulo, subtitulo, ancho = 240) {
  return {
    width: '*',
    stack: [
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: ancho, y2: 0, lineWidth: 0.6, lineColor: '#334155' }], margin: [0, 26, 0, 3] },
      { text: titulo, bold: true, fontSize: 8 },
      { text: subtitulo, fontSize: 7.5, color: COLOR.suave },
    ],
  };
}

function bloqueFirmas(izquierda, derecha) {
  return {
    columns: [lineaFirma(...izquierda), { width: 40, text: '' }, lineaFirma(...derecha)],
    unbreakable: true,
    margin: [0, 4, 0, 0],
  };
}

// ============================================================
// REPORTE INDIVIDUAL (una inspección, cabe en una página)
// ============================================================
function tablaCategorias(categorias, chk) {
  const body = [];
  categorias.forEach((cat) => {
    body.push([
      { text: cat.titulo, colSpan: 2, bold: true, fontSize: 7.5, color: '#ffffff', fillColor: COLOR.marca, margin: [3, 1, 3, 1] },
      '',
    ]);
    cat.items.forEach((item) => {
      const ok = !!chk[item.key];
      body.push([
        { ...etiquetaItem(item, 7.5), margin: [3, 0, 3, 0], fillColor: ok ? undefined : COLOR.fallaFondo },
        { ...celdaEstado(ok), fontSize: 7 },
      ]);
    });
  });
  return { table: { widths: ['*', 40], body, dontBreakRows: true }, layout: LAYOUT_TABLA };
}

export function generarReporteIndividual(chk) {
  if (!chk) return null;

  const numeroDoc = `INSP-${String(chk.placa).toUpperCase()}-${aISO(chk.fecha_formateada)}`;
  const apto = !!chk.apto_para_trabajar;
  const items = CATEGORIAS_REVISION.flatMap(c => c.items);
  const fallas = items.filter(i => !chk[i.key]);
  const fallasCriticas = fallas.filter(i => CAMPOS_CRITICOS.has(i.key));

  const content = [...encabezado('REPORTE DE INSPECCIÓN PREOPERACIONAL DE VEHÍCULO', numeroDoc)];

  // Datos generales + resultado (la celda completa se colorea)
  content.push({
    table: {
      widths: ['*', '*', '*', '*'],
      body: [
        [
          celdaDato('Conductor', chk.conductor, COLOR.fondoInfo),
          celdaDato('Vehículo', `${chk.placa} (${chk.marca})`, COLOR.fondoInfo),
          celdaDato('Fecha', formatearFechaLarga(chk.fecha_formateada), COLOR.fondoInfo),
          celdaDato('Hora', horaCorta(chk.hora), COLOR.fondoInfo),
        ],
        [
          {
            text: apto ? 'RESULTADO: VEHÍCULO APTO PARA TRABAJAR' : 'RESULTADO: NO APTO – REQUIERE REVISIÓN',
            colSpan: 2, bold: true, fontSize: 9.5, color: '#ffffff', fillColor: apto ? COLOR.ok : COLOR.falla,
            alignment: 'center', margin: [4, 4, 4, 4],
          },
          '',
          { text: [{ text: 'En buen estado: ', bold: true }, `${items.length - fallas.length} de ${items.length}`], fillColor: COLOR.okFondo, alignment: 'center', margin: [4, 4, 4, 4] },
          { text: [{ text: 'Falla o no presente: ', bold: true }, String(fallas.length)], fillColor: fallas.length ? COLOR.fallaFondo : undefined, alignment: 'center', margin: [4, 4, 4, 4] },
        ],
      ],
    },
    layout: LAYOUT_INFO,
    margin: [0, 0, 0, 6],
  });

  // Resumen de fallas: lo primero que debe ver quien revisa
  if (fallas.length) {
    const lista = [];
    fallas.forEach((i, idx) => {
      const critico = CAMPOS_CRITICOS.has(i.key);
      lista.push({ text: i.label, bold: critico });
      if (critico) lista.push({ text: ' (crítico)', color: COLOR.falla, bold: true });
      if (idx < fallas.length - 1) lista.push({ text: '   •   ', color: COLOR.suave });
    });

    content.push({
      table: {
        widths: ['*'],
        body: [[{
          stack: [
            { text: 'Puntos reportados como FALLA o NO PRESENTE', bold: true, color: COLOR.falla, fontSize: 8.5, margin: [0, 0, 0, 2] },
            { text: lista, fontSize: 8 },
            ...(fallasCriticas.length
              ? [{ text: `Incluye ${fallasCriticas.length} punto(s) crítico(s): el vehículo no queda apto y pasa a Mantenimiento.`, fontSize: 7.5, italics: true, color: COLOR.suave, margin: [0, 2, 0, 0] }]
              : []),
          ],
          fillColor: '#fef2f2',
          margin: [6, 4, 6, 4],
        }]],
      },
      layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => COLOR.falla },
      margin: [0, 0, 0, 6],
    });
  }

  // Checklist en tres columnas para que quepa en una sola página
  const [luces, cabina, mecanica, documentos] = CATEGORIAS_REVISION;
  content.push({
    columns: [
      { width: '*', ...tablaCategorias([luces, cabina], chk) },
      { width: '*', ...tablaCategorias([mecanica], chk) },
      { width: '*', ...tablaCategorias([documentos], chk) },
    ],
    columnGap: 8,
    margin: [0, 0, 0, 6],
  });

  content.push({
    table: {
      widths: ['*'],
      body: [[{
        text: [
          { text: 'Novedades y observaciones del conductor: ', bold: true },
          { text: chk.observaciones || 'Ninguna observación registrada.', italics: !chk.observaciones, color: chk.observaciones ? COLOR.texto : COLOR.suave },
        ],
        margin: [4, 3, 4, 3],
      }]],
    },
    layout: LAYOUT_INFO,
    margin: [0, 0, 0, 2],
  });

  content.push(bloqueFirmas(
    [chk.conductor, 'Firma del conductor y número de cédula'],
    ['Administrador / Jefe de Operaciones', 'Firma y sello'],
  ));

  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [MARGEN, MARGEN, MARGEN, 28],
    content,
    footer: piePagina(),
    defaultStyle: { font: 'Roboto', fontSize: 8.5, color: COLOR.texto },
    info: { title: `Inspección ${chk.placa} ${aISO(chk.fecha_formateada)}`, author: 'VERA S.A.S.' },
  };
}

// ============================================================
// MATRIZ SEMANAL (una sección por cada semana lunes–domingo del rango)
// ============================================================
function semanasDelRango(fechaInicio, fechaFin) {
  const inicio = parseISO(fechaInicio);
  const fin = parseISO(fechaFin);
  const diaSemana = (inicio.getUTCDay() + 6) % 7; // 0 = lunes
  let lunes = sumarDias(inicio, -diaSemana);
  const semanas = [];
  while (lunes <= fin) {
    semanas.push(Array.from({ length: 7 }, (_, i) => {
      const fecha = sumarDias(lunes, i);
      return { iso: formatISO(fecha), enRango: fecha >= inicio && fecha <= fin };
    }));
    lunes = sumarDias(lunes, 7);
  }
  return semanas;
}

function tablaSemana(dias, porFecha) {
  const chkDe = (dia) => (dia.enRango ? porFecha.get(dia.iso) : undefined);
  const celdaSinDato = (dia) => ({ text: dia.enRango ? '' : '—', alignment: 'center', color: '#94a3b8', fillColor: dia.enRango ? '#ffffff' : COLOR.sinDato });

  const cabecera = [
    { text: 'CONCEPTO', bold: true, fillColor: '#e2e8f0', margin: [3, 3, 3, 0] },
    ...dias.map((dia, i) => ({
      text: [{ text: DIAS_CORTOS[i], bold: true }, `\n${formatearFechaCorta(dia.iso)}`],
      alignment: 'center', fillColor: dia.enRango ? '#e2e8f0' : COLOR.sinDato, color: dia.enRango ? COLOR.texto : '#94a3b8',
    })),
  ];

  const filaMeta = (etiqueta, valor) => [
    { text: etiqueta, bold: true, fillColor: COLOR.fondoInfo, margin: [3, 0, 3, 0] },
    ...dias.map((dia) => {
      const chk = chkDe(dia);
      return chk
        ? { text: valor(chk), alignment: 'center', fillColor: COLOR.fondoInfo, fontSize: 6.5 }
        : { ...celdaSinDato(dia), fillColor: COLOR.fondoInfo };
    }),
  ];

  const body = [
    cabecera,
    filaMeta('Conductor', (chk) => nombreCorto(chk.conductor)),
    filaMeta('Hora / Resultado', (chk) => [
      horaCorta(chk.hora),
      { text: chk.apto_para_trabajar ? '  APTO' : '  NO APTO', bold: true, color: chk.apto_para_trabajar ? COLOR.ok : COLOR.falla },
    ]),
  ];

  CATEGORIAS_REVISION.forEach((cat) => {
    body.push([
      { text: cat.titulo, colSpan: 8, bold: true, fontSize: 6.5, color: '#ffffff', fillColor: COLOR.marca, margin: [3, 0, 3, 0] },
      '', '', '', '', '', '', '',
    ]);
    cat.items.forEach((item) => {
      body.push([
        { ...etiquetaItem(item, 6.5), margin: [3, 0, 3, 0] },
        ...dias.map((dia) => {
          const chk = chkDe(dia);
          return chk ? { ...celdaEstado(!!chk[item.key]), fontSize: 6 } : celdaSinDato(dia);
        }),
      ]);
    });
  });

  return {
    table: { headerRows: 1, dontBreakRows: true, widths: ['30%', '*', '*', '*', '*', '*', '*', '*'], body },
    layout: LAYOUT_MATRIZ,
    fontSize: 6.5,
  };
}

export function generarMatrizSemanal(checklists, filtros, vehiculo) {
  if (!checklists || checklists.length === 0) return null;

  const placa = filtros.placa ? filtros.placa.toUpperCase() : 'TODAS';
  const numeroDoc = `MAT-${placa}-${filtros.fechaInicio}`;
  const items = CATEGORIAS_REVISION.flatMap(c => c.items);

  // Un checklist por vehículo y día (si hubiera duplicados antiguos se toma el primero)
  const porFecha = new Map();
  checklists.forEach((chk) => {
    const iso = aISO(chk.fecha_formateada);
    if (!porFecha.has(iso)) porFecha.set(iso, chk);
  });

  // Solo las semanas del rango que tienen al menos una inspección
  const semanas = semanasDelRango(filtros.fechaInicio, filtros.fechaFin)
    .filter((dias) => dias.some((d) => d.enRango && porFecha.has(d.iso)));

  const content = [];

  semanas.forEach((dias, idx) => {
    const desde = dias.find((d) => d.enRango).iso;
    const hasta = [...dias].reverse().find((d) => d.enRango).iso;

    content.push({
      stack: encabezado('MATRIZ SEMANAL DE INSPECCIONES PREOPERACIONALES', numeroDoc),
      ...(idx > 0 ? { pageBreak: 'before' } : {}),
    });

    content.push({
      table: {
        widths: ['*', '*', '*', '*'],
        body: [[
          celdaDato('Placa', placa, COLOR.fondoInfo),
          celdaDato('Semana', `${formatearFechaCorta(desde)}/${desde.slice(0, 4)} al ${formatearFechaCorta(hasta)}/${hasta.slice(0, 4)}`, COLOR.fondoInfo),
          celdaDato('SOAT vence', vehiculo?.fecha_soat ? formatearFechaLarga(vehiculo.fecha_soat) : 'N/A', COLOR.fondoInfo),
          celdaDato('Tecnomecánica vence', vehiculo?.fecha_tecnomecanica ? formatearFechaLarga(vehiculo.fecha_tecnomecanica) : 'N/A', COLOR.fondoInfo),
        ]],
      },
      layout: LAYOUT_INFO,
      fontSize: 7.5,
      margin: [0, 0, 0, 4],
    });

    content.push(tablaSemana(dias, porFecha));

    // Observaciones de la semana, una línea por día
    const obs = dias
      .filter((d) => d.enRango && porFecha.get(d.iso)?.observaciones)
      .map((d) => {
        const chk = porFecha.get(d.iso);
        return {
          text: [{ text: `${DIAS_CORTOS[dias.indexOf(d)]} ${formatearFechaCorta(d.iso)} – ${nombreCorto(chk.conductor)}: `, bold: true }, chk.observaciones],
          margin: [0, 1, 0, 0],
        };
      });

    // Resumen de la semana
    const chkSemana = dias.filter((d) => d.enRango && porFecha.has(d.iso)).map((d) => porFecha.get(d.iso));
    const fallasSemana = chkSemana.reduce((acc, chk) => acc + items.filter(i => !chk[i.key]).length, 0);
    const noAptosSemana = chkSemana.filter((c) => !c.apto_para_trabajar).length;
    const conductoresSemana = [...new Set(chkSemana.map((c) => c.conductor).filter(Boolean))];

    // Pie de cada semana: observaciones a la izquierda y firmas a la derecha,
    // para que cada hoja semanal quede firmada sin páginas adicionales
    content.push({
      columns: [
        {
          width: '50%',
          stack: [
            {
              text: [
                { text: 'Resumen: ', bold: true },
                `${chkSemana.length} inspección(es) · ${fallasSemana} punto(s) en falla o no presente · ${noAptosSemana} día(s) NO APTO`,
              ],
              margin: [0, 0, 0, 2],
            },
            { text: 'Observaciones de la semana', bold: true, margin: [0, 0, 0, 1] },
            ...(obs.length ? obs : [{ text: 'Sin observaciones registradas.', italics: true, color: COLOR.suave }]),
          ],
        },
        lineaFirma(conductoresSemana.map(nombreCorto).join(', ') || '—', 'Conductor(es) – firma y cédula', 150),
        lineaFirma('Administrador / Jefe de Operaciones', 'Revisado por – firma y sello', 150),
      ],
      columnGap: 14,
      fontSize: 7,
      margin: [0, 4, 0, 0],
      unbreakable: true,
    });
  });

  return {
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: [MARGEN, MARGEN, MARGEN, 28],
    content,
    footer: piePagina(),
    defaultStyle: { font: 'Roboto', fontSize: 7.5, color: COLOR.texto },
    info: { title: `Matriz semanal ${placa}`, author: 'VERA S.A.S.' },
  };
}
