<template>
  <div class="dashboard-container">
    <main class="content">
      <section v-if="rolUsuario === 'Admin'">
        <div class="bienvenida-card bienvenida-card--compacta">
          <h3>Hola, {{ nombreUsuario }}</h3>
          <p>Estado operativo y legal de la flota.</p>
        </div>

        <ErrorBanner v-if="errorMensaje" :mensaje="errorMensaje" @cerrar="errorMensaje = ''" />

        <!-- Indicadores -->
        <div v-if="cargando" class="kpi-grid">
          <div class="skeleton-card" v-for="s in 4" :key="s"></div>
        </div>
        <div v-else class="kpi-grid">
          <div class="kpi kpi--vencido">
            <span class="kpi-valor">{{ resumen.vencidos }}</span>
            <span class="kpi-etiqueta">Documentos vencidos</span>
          </div>
          <div class="kpi kpi--proximo">
            <span class="kpi-valor">{{ resumen.proximos }}</span>
            <span class="kpi-etiqueta">Por vencer</span>
          </div>
          <div class="kpi kpi--ok">
            <span class="kpi-valor">{{ resumen.alDia }}<small> / {{ resumen.total }}</small></span>
            <span class="kpi-etiqueta">Vehículos al día</span>
          </div>
          <div class="kpi kpi--mantenimiento">
            <span class="kpi-valor">{{ resumen.mantenimiento }}</span>
            <span class="kpi-etiqueta">En mantenimiento</span>
          </div>
        </div>

        <!-- Alertas agrupadas por vehículo, la más urgente primero -->
        <div class="alertas-seccion">
          <div class="alertas-encabezado">
            <h3>Alertas de documentación</h3>
            <router-link to="/vehiculos" class="alertas-ver-todo">Ver vehículos →</router-link>
          </div>

          <div v-if="cargando" class="alertas-lista">
            <div class="skeleton-card" v-for="s in 3" :key="s"></div>
          </div>
          <div v-else-if="vehiculosConAlerta.length === 0" class="alerta-vacia">
            Todos los vehículos de la flota están al día.
          </div>
          <ul v-else class="alertas-lista alertas-lista--vehiculos">
            <li v-for="v in vehiculosConAlerta" :key="v.id"
              :class="['alerta-vehiculo', v.critico ? 'alerta-vehiculo--critica' : 'alerta-vehiculo--advertencia']">
              <div class="alerta-vehiculo-info">
                <strong class="alerta-placa">{{ v.placa }}</strong>
                <span class="alerta-marca">{{ v.marca }}</span>
                <span v-if="v.estado === 'Mantenimiento'" class="chip-estado chip-estado--mantenimiento">En mantenimiento</span>
              </div>
              <div class="alerta-docs">
                <span v-for="doc in v.documentos" :key="doc.tipo"
                  :class="['chip-doc', doc.estado === 'VENCIDO' ? 'chip-doc--vencido' : 'chip-doc--proximo']">
                  <strong>{{ doc.nombre }}</strong> · {{ doc.texto }}
                </span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { decodificarToken } from '@/auth';
import { peticion } from '@/api';
import ErrorBanner from '@/components/ErrorBanner.vue';

const SIN_REGISTRO = -999;

const usuario = decodificarToken();
const nombreUsuario = ref(usuario?.nombre || '');
const rolUsuario = ref(usuario?.rol || '');
const vehiculos = ref([]);
const cargando = ref(false);
const errorMensaje = ref('');

onMounted(() => {
  if (rolUsuario.value === 'Admin') obtenerVehiculos();
});

const obtenerVehiculos = async () => {
  cargando.value = true;
  errorMensaje.value = '';
  try {
    vehiculos.value = await peticion('/api/admin/vehiculos');
  } catch (error) {
    errorMensaje.value = error.message;
  } finally {
    cargando.value = false;
  }
};

const textoDias = (dias) => {
  if (dias === SIN_REGISTRO) return 'sin registro';
  if (dias < 0) return `vencido hace ${Math.abs(dias)} d`;
  if (dias === 0) return 'vence hoy';
  return `vence en ${dias} d`;
};

const documentosDe = (v) => [
  { tipo: 'soat', nombre: 'SOAT', estado: v.soat_estado, dias: v.soat_dias_restantes },
  { tipo: 'tecno', nombre: 'Tecnomecánica', estado: v.tecno_estado, dias: v.tecno_dias_restantes },
  { tipo: 'aceite', nombre: 'Aceite', estado: v.aceite_estado, dias: v.aceite_dias_restantes },
];

const resumen = computed(() => {
  let vencidos = 0;
  let proximos = 0;
  let alDia = 0;
  for (const v of vehiculos.value) {
    const docs = documentosDe(v);
    vencidos += docs.filter(d => d.estado === 'VENCIDO').length;
    proximos += docs.filter(d => d.estado === 'PROXIMO').length;
    if (docs.every(d => d.estado === 'OK')) alDia++;
  }
  return {
    vencidos,
    proximos,
    alDia,
    total: vehiculos.value.length,
    mantenimiento: vehiculos.value.filter(v => v.estado === 'Mantenimiento').length,
  };
});

const vehiculosConAlerta = computed(() => vehiculos.value
  .map(v => {
    const documentos = documentosDe(v)
      .filter(d => d.estado !== 'OK')
      .sort((a, b) => a.dias - b.dias)
      .map(d => ({ ...d, texto: textoDias(d.dias) }));
    return {
      id: v.id,
      placa: v.placa,
      marca: v.marca,
      estado: v.estado,
      documentos,
      critico: documentos.some(d => d.estado === 'VENCIDO'),
      urgencia: documentos.length ? documentos[0].dias : Infinity,
    };
  })
  .filter(v => v.documentos.length > 0)
  .sort((a, b) => a.urgencia - b.urgencia));
</script>
