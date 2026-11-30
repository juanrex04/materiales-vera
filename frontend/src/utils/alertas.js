import Swal from 'sweetalert2';

const COLOR_PRIMARIO = '#1e3a8a';
const COLOR_ELIMINAR = '#dc2626';
const COLOR_SECUNDARIO = '#64748b';

export const mostrarToast = (icono, titulo, texto = '') => {
  return Swal.fire({
    icon: icono,
    title: titulo,
    text: texto,
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true
  });
};

export const mostrarAlerta = (icono, titulo, texto = '') => {
  return Swal.fire({
    icon: icono,
    title: titulo,
    text: texto,
    confirmButtonColor: COLOR_PRIMARIO,
    confirmButtonText: 'Entendido'
  });
};

const escaparHtml = (texto) => String(texto).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/**
 * Resumen previo al envío del checklist: muestra los puntos que quedarán
 * reportados como falla o no presente y resalta los críticos.
 * @param {{ label: string, critico?: boolean }[]} itemsSinMarcar
 * @returns {Promise<boolean>} true si el conductor confirma el envío
 */
export const confirmarEnvioChecklist = async (itemsSinMarcar) => {
  const criticos = itemsSinMarcar.filter((i) => i.critico);
  const lista = itemsSinMarcar
    .map((i) => `<li class="${i.critico ? 'resumen-falla-critica' : ''}">${escaparHtml(i.label)}${i.critico ? ' <span class="etiqueta-critico">Crítico</span>' : ''}</li>`)
    .join('');
  const avisoCritico = criticos.length
    ? `<p class="resumen-aviso-critico">⚠️ Hay ${criticos.length} punto(s) crítico(s) sin marcar: el vehículo quedará <strong>NO APTO</strong> y pasará a <strong>Mantenimiento</strong>.</p>`
    : '';

  const resultado = await Swal.fire({
    title: 'Revise antes de firmar',
    html: `
      <p class="resumen-intro">Quedarán reportados como <strong>FALLA o NO PRESENTE (${itemsSinMarcar.length})</strong>:</p>
      <ul class="resumen-fallas">${lista}</ul>
      ${avisoCritico}`,
    icon: criticos.length ? 'warning' : 'info',
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    confirmButtonColor: COLOR_PRIMARIO,
    cancelButtonColor: COLOR_SECUNDARIO,
    confirmButtonText: 'Confirmar y enviar',
    cancelButtonText: 'Volver a revisar'
  });
  return resultado.isConfirmed;
};

export const confirmarAccion = async (titulo, texto) => {
  const resultado = await Swal.fire({
    title: titulo,
    text: texto,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: COLOR_ELIMINAR,
    cancelButtonColor: COLOR_SECUNDARIO,
    confirmButtonText: 'Sí, continuar',
    cancelButtonText: 'Cancelar'
  });
  return resultado.isConfirmed;
};
