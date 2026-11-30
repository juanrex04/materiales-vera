<template>
  <div class="dashboard-container">
    <main class="content">
      <div class="bienvenida-card">
        <h3>Inspección Preoperacional</h3>
        <p>Buen día, {{ nombreUsuario }}. Diligencie el estado de todos los componentes del vehiculo antes de iniciar ruta.</p>
      </div>

      <ErrorBanner v-if="errorMensaje" :mensaje="errorMensaje" @cerrar="errorMensaje = ''" />

      <div class="gestion-seccion checklist-container">
        <div v-if="mensajeExito" class="alerta-vacia" style="margin-bottom: 1.5rem;">
          {{ mensajeExito }}
        </div>

        <form v-if="!checklistEnviado" @submit.prevent="enviarChecklist">

          <div class="form-group vehiculo-selector">
            <label for="vehiculoSelect">Vehículo Asignado:</label>
            <div v-if="cargando" class="skeleton-bar" style="height: 40px; margin-top: 0.5rem;"></div>
            <select v-else v-model="formulario.vehiculo_id" id="vehiculoSelect" required @change="seleccionarVehiculo">
              <option value="" disabled>-- Seleccione su volqueta --</option>
              <option v-for="v in listaVehiculos" :key="v.id" :value="v.id">
                Placa: {{ v.placa }} - {{ v.marca }} ({{ v.estado }})
              </option>
            </select>
          </div>

          <div v-if="vehiculoActual" class="alert-documentos">
            <h4>Estado de Documentos</h4>
            <p><strong>Importante:</strong> Informe a la administración si alguno de los documentos del vehículo está próximo a vencer o ya se encuentra vencido. Asimismo, recuerde verificar periódicamente el estado y la fecha correspondiente al próximo cambio de aceite del vehículo.</p>
            <div class="docs-grid">
              
              <!-- SOAT -->
              <div :class="['doc-item', 'doc-' + (vehiculoActual.soat_estado?.toLowerCase() || 'ok')]">
                <strong>SOAT</strong>
                <span>{{ formatearFecha(vehiculoActual.fecha_soat) }}</span>
                <span v-if="vehiculoActual.soat_estado === 'VENCIDO'" class="doc-estado">VENCIDO hace {{
                  Math.abs(vehiculoActual.soat_dias_restantes) }} días</span>
                <span v-else-if="vehiculoActual.soat_estado === 'PROXIMO'" class="doc-estado">Faltan {{
                  vehiculoActual.soat_dias_restantes }} días</span>
                <span v-else class="doc-estado doc-ok">Al día ({{ vehiculoActual.soat_dias_restantes }} días)</span>
              </div>

              <!-- TECNOMECÁNICA -->
              <div :class="['doc-item', 'doc-' + (vehiculoActual.tecno_estado?.toLowerCase() || 'ok')]">
                <strong>Tecnomecánica</strong>
                <span>{{ formatearFecha(vehiculoActual.fecha_tecnomecanica) }}</span>
                <span v-if="vehiculoActual.tecno_estado === 'VENCIDO'" class="doc-estado">VENCIDA hace {{
                  Math.abs(vehiculoActual.tecno_dias_restantes) }} días</span>
                <span v-else-if="vehiculoActual.tecno_estado === 'PROXIMO'" class="doc-estado">Faltan {{
                  vehiculoActual.tecno_dias_restantes }} días</span>
                <span v-else class="doc-estado doc-ok">Al día ({{ vehiculoActual.tecno_dias_restantes }} días)</span>
              </div>

              <!-- ACEITE -->
              <div v-if="vehiculoActual.fecha_ultimo_cambio_aceite"
                :class="['doc-item', 'doc-' + (vehiculoActual.aceite_estado?.toLowerCase() || 'ok')]">
                <strong>Cambio Aceite</strong>
                <span>{{ formatearFecha(vehiculoActual.fecha_ultimo_cambio_aceite) }}</span>
                <span v-if="vehiculoActual.aceite_estado === 'VENCIDO'" class="doc-estado">VENCIDO hace {{
                  Math.abs(vehiculoActual.aceite_dias_restantes) }} días</span>
                <span v-else-if="vehiculoActual.aceite_estado === 'PROXIMO'" class="doc-estado">Faltan {{
                  vehiculoActual.aceite_dias_restantes }} días</span>
                <span v-else class="doc-estado doc-ok">Al día ({{ vehiculoActual.aceite_dias_restantes }} días)</span>
              </div>
              <div v-else class="doc-item doc-proximo">
                <strong>Cambio Aceite</strong>
                <span class="doc-estado">Sin registro de cambio</span>
              </div>
            </div>
          </div>
          <div v-if="vehiculoSeleccionado" class="checklist-box">
            <p class="instruccion">Marque la casilla únicamente si el elemento se encuentra en <strong>BUEN
                ESTADO</strong>. Lo que quede sin marcar se reportará como <strong>falla o no presente</strong>.
              Los puntos <span class="etiqueta-critico">Crítico</span> dejan el vehículo en Mantenimiento si fallan.</p>

            <template v-for="categoria in CATEGORIAS_CHECKLIST" :key="categoria.titulo">
              <h4 class="categoria-titulo">
                {{ categoria.titulo }}
                <span class="categoria-conteo">{{ marcadosEn(categoria) }}/{{ categoria.items.length }}</span>
              </h4>
              <div class="grid-checkboxes">
                <label v-for="item in categoria.items" :key="item.campo"
                  :class="['check-item', { 'check-item--ok': formulario[item.campo], 'check-item--critico': item.critico }]">
                  <input type="checkbox" v-model="formulario[item.campo]">
                  <span class="check-item-texto">{{ item.label }}</span>
                  <span v-if="item.critico" class="etiqueta-critico">Crítico</span>
                </label>
              </div>
            </template>

            <div class="form-group" style="margin-top: 2rem;">
              <label for="observaciones">Novedades u Observaciones (Fallas encontradas):</label>
              <textarea v-model="formulario.observaciones" id="observaciones" rows="3"
                placeholder="Si dejó alguna casilla sin marcar, explique el motivo aquí..."></textarea>
            </div>

            <div class="checklist-barra-envio">
              <div class="checklist-progreso" aria-live="polite">
                <div class="checklist-progreso-texto">
                  <strong>{{ totalMarcados }} de {{ ITEMS_CHECKLIST.length }}</strong> en buen estado
                  <span v-if="itemsSinMarcar.length" class="checklist-progreso-fallas">
                    · {{ itemsSinMarcar.length }} como falla/no presente
                  </span>
                </div>
                <div class="checklist-progreso-barra">
                  <div class="checklist-progreso-relleno" :style="{ width: porcentajeMarcados + '%' }"></div>
                </div>
              </div>
              <button type="submit" class="btn-primary" :disabled="guardando">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                {{ guardando ? 'Guardando Reporte...' : 'Firmar y Enviar Checklist' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { decodificarToken } from '@/auth';
import { peticion } from '@/api';
import ErrorBanner from '@/components/ErrorBanner.vue';
import { mostrarAlerta, mostrarToast, confirmarEnvioChecklist } from '@/utils/alertas';
import { CATEGORIAS_CHECKLIST, ITEMS_CHECKLIST, formularioChecklistVacio } from '@/utils/checklistItems';

const usuario = decodificarToken()
const nombreUsuario = ref(usuario?.nombre || '');
const listaVehiculos = ref([]);
const cargando = ref(false);
const errorMensaje = ref('');
const vehiculoSeleccionado = ref(false);
const guardando = ref(false);
const mensajeExito = ref('');
const checklistEnviado = ref(false);

// NUEVO: Variable para guardar toda la información del vehículo actual (incluyendo SOAT/Tecno)
const vehiculoActual = ref(null);

const formulario = ref(formularioChecklistVacio());

// Progreso de la inspección (sin marcar = falla o no presente)
const itemsSinMarcar = computed(() => ITEMS_CHECKLIST.filter(item => !formulario.value[item.campo]));
const totalMarcados = computed(() => ITEMS_CHECKLIST.length - itemsSinMarcar.value.length);
const porcentajeMarcados = computed(() => Math.round((totalMarcados.value / ITEMS_CHECKLIST.length) * 100));
const marcadosEn = (categoria) => categoria.items.filter(item => formulario.value[item.campo]).length;
// NUEVO: Función para poner la fecha bonita (Ej: 15 de Agosto de 2026)
const formatearFecha = (fecha) => {
  if (!fecha) return 'No registrada';

  // Asumimos que la fecha llega como YYYY-MM-DD
  const partes = fecha.split('-');
  if (partes.length !== 3) return fecha;

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const dia = partes[2];
  const mes = meses[parseInt(partes[1]) - 1]; // -1 porque los arrays empiezan en 0
  const anio = partes[0];

  return `${dia} de ${mes} de ${anio}`;
};

onMounted(() => {
  cargarVehiculosDisponibles();
});

const cargarVehiculosDisponibles = async () => {
  cargando.value = true;
  errorMensaje.value = '';
  try {
    const data = await peticion('/api/conductor/vehiculos-disponibles');
    if (data.yaRealizadoHoy) {
      checklistEnviado.value = true;
      mensajeExito.value = data.vehiculo
        ? `Ya realizaste tu inspección de hoy en la volqueta ${data.vehiculo.placa}. Vuelve mañana para la próxima inspección.`
        : 'Ya realizaste tu inspección de hoy. Vuelve mañana para la próxima inspección.';
      return;
    }
    listaVehiculos.value = data.vehiculos;
  } catch (error) {
    errorMensaje.value = error.message;
  } finally {
    cargando.value = false;
  }
};

//Función que se dispara cuando el conductor elige un carro en el <select>
const seleccionarVehiculo = () => {
  // Buscamos en la lista el vehículo que coincida con el ID seleccionado
  const carroEncontrado = listaVehiculos.value.find(v => v.id === formulario.value.vehiculo_id);

  if (carroEncontrado) {
    vehiculoActual.value = carroEncontrado; // Guardamos sus datos (fechas) para mostrar la alerta
    vehiculoSeleccionado.value = true;      // Cambiamos tu variable a true para habilitar el checklist
  } else {
    vehiculoActual.value = null;
    vehiculoSeleccionado.value = false;
  }
};

const enviarChecklist = async () => {
  // El conductor confirma qué quedará reportado como falla antes de firmar
  if (itemsSinMarcar.value.length > 0) {
    const confirmado = await confirmarEnvioChecklist(itemsSinMarcar.value);
    if (!confirmado) return;
  }

  guardando.value = true;
  errorMensaje.value = '';
  try {
    const data = await peticion('/api/conductor/checklist', {
      metodo: 'POST',
      cuerpo: formulario.value
    });
    if (data) {
      await mostrarAlerta(
        'success',
        'Inspección registrada',
        data.mensaje || 'Su firma electrónica ha sido aplicada al documento.'
      );
      mensajeExito.value = data.mensaje || "Inspección registrada. Su firma electrónica ha sido aplicada al documento.";
      checklistEnviado.value = true;
    }
  } catch (error) {
    if (error.message.includes('Ya realizaste tu inspección de hoy')) {
      await mostrarAlerta('info', 'Inspección ya realizada', error.message);
      checklistEnviado.value = true;
      mensajeExito.value = error.message;
    } else {
      errorMensaje.value = error.message;
      mostrarToast('error', 'No se pudo guardar la inspección', error.message);
    }
  } finally {
    guardando.value = false;
  }
};
</script>