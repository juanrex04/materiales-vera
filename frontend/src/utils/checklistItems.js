// Puntos de la inspección preoperacional que diligencia el conductor.
// Regla de negocio: un punto SIN MARCAR queda reportado como "falla o no presente".
// `critico: true` = si falla, el vehículo no queda apto y pasa a Mantenimiento
// (debe coincidir con CAMPOS_CRITICOS del backend).
export const CATEGORIAS_CHECKLIST = [
  {
    titulo: 'LUCES Y SEGURIDAD',
    items: [
      { campo: 'luces_frontales', label: 'Frontales (Altas/Bajas)' },
      { campo: 'luces_traseras', label: 'Traseras de trabajo' },
      { campo: 'direccionales_delanteras', label: 'Direccionales delanteras' },
      { campo: 'direccionales_traseras', label: 'Direccionales traseras' },
      { campo: 'espejos_laterales', label: 'Espejos laterales' },
      { campo: 'alarma_retroceso', label: 'Alarma de retroceso' },
      { campo: 'pito', label: 'Pito' },
    ],
  },
  {
    titulo: 'CABINA Y FRENOS',
    items: [
      { campo: 'freno_servicio', label: 'Freno de servicio', critico: true },
      { campo: 'freno_emergencia', label: 'Freno de emergencia', critico: true },
      { campo: 'direccion_suspension', label: 'Dirección/Suspensión' },
      { campo: 'cinturon_seguridad', label: 'Cinturón de seguridad' },
      { campo: 'vidrio_frontal', label: 'Vidrio frontal' },
      { campo: 'limpia_brisas', label: 'Limpia brisas' },
      { campo: 'silleteria', label: 'Silletería y tapicería' },
      { campo: 'indicadores_tablero', label: 'Indicadores (Tablero)' },
      { campo: 'baterias_cables', label: 'Baterías y cables' },
      { campo: 'presion_aire', label: 'Presión de aire' },
    ],
  },
  {
    titulo: 'MECÁNICA Y VOLCO',
    items: [
      { campo: 'llantas_estado', label: 'Llantas en buen estado', critico: true },
      { campo: 'fugas_hidraulicas', label: 'Sin fugas hidráulicas' },
      { campo: 'pasadores_suspension', label: 'Pasadores de suspensión' },
      { campo: 'fugas_aire', label: 'Sin fugas de aire' },
      { campo: 'grapas_chasis', label: 'Grapas/Anclajes chasis' },
      { campo: 'cadena_cardan', label: 'Cadena del cardán' },
      { campo: 'acoples_rapidos', label: 'Acoples rápidos' },
      { campo: 'mangueras', label: 'Mangueras' },
      { campo: 'estado_volco', label: 'Estado general del volco' },
      { campo: 'soporte_volco', label: 'Soporte del volco (Gato)' },
      { campo: 'tanque_combustible', label: 'Tanque de combustible' },
      { campo: 'motor', label: 'Motor' },
      { campo: 'sistema_cargado', label: 'Sistema de cargado' },
      { campo: 'ganchos_compuerta', label: 'Ganchos compuerta' },
      { campo: 'soportes_buge', label: 'Soportes buje volco' },
    ],
  },
  {
    titulo: 'DOCUMENTOS Y KIT CARRETERA',
    items: [
      { campo: 'documentos', label: 'Documentos al día', critico: true },
      { campo: 'gato', label: 'Gato' },
      { campo: 'cruceta', label: 'Cruceta' },
      { campo: 'taco', label: 'Taco' },
      { campo: 'caja_herramientas', label: 'Caja de herramientas' },
      { campo: 'llanta_repuesto', label: 'Llanta de repuesto' },
      { campo: 'linterna', label: 'Linterna' },
      { campo: 'senales_carretera', label: 'Señales (Triángulos)' },
      { campo: 'botiquin', label: 'Botiquín Primeros Auxilios' },
      { campo: 'extintor', label: 'Extintor (10 lbs PQS)' },
    ],
  },
];

export const ITEMS_CHECKLIST = CATEGORIAS_CHECKLIST.flatMap(c => c.items);

/** Formulario inicial: todos los puntos sin marcar. */
export function formularioChecklistVacio() {
  const formulario = { vehiculo_id: '', observaciones: '' };
  for (const item of ITEMS_CHECKLIST) formulario[item.campo] = false;
  return formulario;
}
