<template>
  <div class="dashboard-container">
    <main class="content">
      <section v-if="rolUsuario === 'Admin'">
        <div class="bienvenida-card bienvenida-card--compacta">
          <h3>Hola, {{ nombreUsuario }}</h3>
          <p>Estado operativo y legal de la flota.</p>
        </div>

        <ErrorBanner v-if="errorMensaje" :mensaje="errorMensaje" @cerrar="errorMensaje = ''" />

        <!-- Indicadores: al hacer clic filtran la lista de abajo -->
        <div v-if="cargando" class="kpi-grid">
          <div class="skeleton-card" v-for="s in 4" :key="s"></div>
        </div>
        <div v-else class="kpi-grid" role="group" aria-label="Filtrar vehículos por indicador">
          <button v-for="k in indicadores" :key="k.id" type="button"
            :class="['kpi', `kpi--${k.clase}`, { 'kpi--activo': filtro === k.id, 'kpi--atenuado': filtro && filtro !== k.id }]"
            :aria-pressed="filtro === k.id" @click="alternarFiltro(k.id)">
            <span class="kpi-valor">{{ k.valor }}<small v-if="k.total !== undefined"> / {{ k.total }}</small></span>
            <span class="kpi-etiqueta">{{ k.etiqueta }}</span>
            <span class="kpi-accion">{{ filtro === k.id ? 'Quitar filtro' : 'Ver vehículos' }}</span>
          </button>
        </div>

        <!-- Lista de vehículos (alertas por defecto, o según el indicador elegido) -->
        <div class="alertas-seccion">
          <div class="alertas-encabezado">
            <h3>{{ tituloLista }}</h3>
            <button v-if="filtro" type="button" class="alertas-quitar-filtro" @click="filtro = null">
              ✕ Quitar filtro
            </button>
            <router-link v-else to="/vehiculos" class="alertas-ver-todo">Ver vehículos →</router-link>
          </div>

          <div v-if="cargando" class="alertas-lista">
            <div class="skeleton-card" v-for="s in 3" :key="s"></div>
          </div>
          <div v-else-if="vehiculosListados.length === 0" class="alerta-vacia">
            {{ mensajeVacio }}
          </div>
          <ul v-else class="alertas-lista alertas-lista--vehiculos">
            <li v-for="v in vehiculosListados" :key="v.id" :class="['alerta-vehiculo', claseVehiculo(v)]">
              <div class="alerta-vehiculo-info">
                <strong class="alerta-placa">{{ v.placa }}</strong>
                <span class="alerta-marca">{{ v.marca }}</span>
                <span v-if="v.estado === 'Mantenimiento'" class="chip-estado chip-estado--mantenimiento">En mantenimiento</span>
              </div>
              <div class="alerta-docs">
                <span v-for="doc in docsVisibles(v)" :key="doc.tipo"
                  :class="['chip-doc', doc.estado === 'VENCIDO' ? 'chip-doc--vencido' : 'chip-doc--proximo']">
                  <strong>{{ doc.nombre }}</strong> · {{ doc.texto }}
                </span>
                <span v-if="v.documentos.length === 0" class="chip-doc chip-doc--ok">Documentos al día</span>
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
// null = vista por defecto (vehículos con alertas); si no: 'vencidos' | 'proximos' | 'alDia' | 'mantenimiento'
const filtro = ref(null);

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

// Vehículos con sus documentos no vigentes, ordenados por urgencia
const vehiculosProcesados = computed(() => vehiculos.value
  .map(v => {
    const documentos = [
      { tipo: 'soat', nombre: 'SOAT', estado: v.soat_estado, dias: v.soat_dias_restantes },
      { tipo: 'tecno', nombre: 'Tecnomecánica', estado: v.tecno_estado, dias: v.tecno_dias_restantes },
      { tipo: 'aceite', nombre: 'Aceite', estado: v.aceite_estado, dias: v.aceite_dias_restantes },
    ]
      .filter(d => d.estado !== 'OK')
      .sort((a, b) => a.dias - b.dias)
      .map(d => ({ ...d, texto: textoDias(d.dias) }));
    return {
      id: v.id,
      placa: v.placa,
      marca: v.marca,
      estado: v.estado,
      documentos,
      tieneVencidos: documentos.some(d => d.estado === 'VENCIDO'),
      tieneProximos: documentos.some(d => d.estado === 'PROXIMO'),
      urgencia: documentos.length ? documentos[0].dias : Infinity,
    };
  })
  .sort((a, b) => a.urgencia - b.urgencia || a.placa.localeCompare(b.placa)));

const contarDocs = (estado) => vehiculosProcesados.value
  .reduce((acc, v) => acc + v.documentos.filter(d => d.estado === estado).length, 0);

const indicadores = computed(() => {
  const lista = vehiculosProcesados.value;
  return [
    { id: 'vencidos', clase: 'vencido', valor: contarDocs('VENCIDO'), etiqueta: 'Documentos vencidos' },
    { id: 'proximos', clase: 'proximo', valor: contarDocs('PROXIMO'), etiqueta: 'Por vencer' },
    { id: 'alDia', clase: 'ok', valor: lista.filter(v => v.documentos.length === 0).length, total: lista.length, etiqueta: 'Vehículos al día' },
    { id: 'mantenimiento', clase: 'mantenimiento', valor: lista.filter(v => v.estado === 'Mantenimiento').length, etiqueta: 'En mantenimiento' },
  ];
});

const FILTROS = {
  vencidos: { titulo: 'Vehículos con documentos vencidos', vacio: 'No hay vehículos con documentos vencidos.', cumple: v => v.tieneVencidos, docs: 'VENCIDO' },
  proximos: { titulo: 'Vehículos con documentos por vencer', vacio: 'No hay documentos próximos a vencer.', cumple: v => v.tieneProximos, docs: 'PROXIMO' },
  alDia: { titulo: 'Vehículos al día', vacio: 'Ningún vehículo tiene todos sus documentos al día.', cumple: v => v.documentos.length === 0 },
  mantenimiento: { titulo: 'Vehículos en mantenimiento', vacio: 'No hay vehículos en mantenimiento.', cumple: v => v.estado === 'Mantenimiento' },
};

const alternarFiltro = (id) => {
  filtro.value = filtro.value === id ? null : id;
};

const vehiculosListados = computed(() => {
  if (!filtro.value) return vehiculosProcesados.value.filter(v => v.documentos.length > 0);
  return vehiculosProcesados.value.filter(FILTROS[filtro.value].cumple);
});

const tituloLista = computed(() => (filtro.value ? FILTROS[filtro.value].titulo : 'Alertas de documentación'));
const mensajeVacio = computed(() => (filtro.value ? FILTROS[filtro.value].vacio : 'Todos los vehículos de la flota están al día.'));

// Con el filtro de vencidos o por vencer solo se muestran esos documentos
const docsVisibles = (v) => {
  const estado = filtro.value && FILTROS[filtro.value].docs;
  return estado ? v.documentos.filter(d => d.estado === estado) : v.documentos;
};

const claseVehiculo = (v) => {
  if (v.tieneVencidos) return 'alerta-vehiculo--critica';
  if (v.tieneProximos) return 'alerta-vehiculo--advertencia';
  return 'alerta-vehiculo--ok';
};
</script>
