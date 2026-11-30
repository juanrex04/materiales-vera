<template>
    <header class="header">
        <router-link :to="rutaInicio" class="brand">
            <img class="brand-logo" src="/logo.png" alt="VERA S.A.S." />
            <h2>Materiales Vera - Portal</h2>
        </router-link>

        <!-- Menú único desplegable: navegación + cuenta (escritorio y celular) -->
        <div ref="menuRef" class="user-menu" :class="{ 'user-menu--abierto': menuAbierto }">
            <button type="button" class="user-menu-trigger" @click="menuAbierto = !menuAbierto"
                :aria-expanded="menuAbierto" aria-controls="menu-principal" aria-haspopup="true">
                <span class="user-avatar" aria-hidden="true">{{ iniciales }}</span>
                <span class="user-menu-textos">
                    <span class="user-menu-nombre">{{ nombreUsuario }}</span>
                    <span class="user-menu-seccion">{{ seccionActual }}</span>
                </span>
                <svg class="user-menu-flecha" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>

            <nav id="menu-principal" class="user-menu-panel" aria-label="Menú principal">
                <div class="user-menu-cabecera">
                    <span class="user-avatar user-avatar--grande" aria-hidden="true">{{ iniciales }}</span>
                    <div>
                        <strong>{{ nombreUsuario }}</strong>
                        <span>{{ rolUsuario === 'Admin' ? 'Administrador' : 'Conductor' }}</span>
                    </div>
                </div>

                <span class="user-menu-grupo">Navegación</span>
                <router-link v-for="op in opcionesNavegacion" :key="op.ruta" :to="op.ruta" class="user-menu-item"
                    active-class="activo" @click="menuAbierto = false">
                    <span class="user-menu-icono" aria-hidden="true" v-html="op.icono"></span>
                    {{ op.texto }}
                </router-link>

                <span class="user-menu-grupo">Cuenta</span>
                <router-link to="/cambiar-password" class="user-menu-item" active-class="activo"
                    @click="menuAbierto = false">
                    <span class="user-menu-icono" aria-hidden="true" v-html="ICONOS.candado"></span>
                    Cambiar contraseña
                </router-link>
                <button type="button" class="user-menu-item user-menu-item--salir" @click="cerrarSesionCuenta">
                    <span class="user-menu-icono" aria-hidden="true" v-html="ICONOS.salir"></span>
                    Cerrar sesión
                </button>
            </nav>
        </div>
    </header>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { decodificarToken } from '@/auth';

// Íconos SVG estáticos (contenido fijo, no proviene del usuario)
const svg = (contenido) => `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${contenido}</svg>`;
const ICONOS = {
    inicio: svg('<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'),
    vehiculos: svg('<path d="M1 6h13v10H1z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="5.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>'),
    trabajadores: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    inspecciones: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
    whatsapp: svg('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'),
    candado: svg('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
    salir: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>'),
};

const OPCIONES_ADMIN = [
    { ruta: '/dashboard', texto: 'Inicio', icono: ICONOS.inicio },
    { ruta: '/vehiculos', texto: 'Vehículos', icono: ICONOS.vehiculos },
    { ruta: '/colaboradores', texto: 'Trabajadores', icono: ICONOS.trabajadores },
    { ruta: '/checklistAdmin', texto: 'Inspecciones', icono: ICONOS.inspecciones },
    { ruta: '/configuracion-whatsapp', texto: 'WhatsApp', icono: ICONOS.whatsapp },
];
const OPCIONES_CONDUCTOR = [
    { ruta: '/conductores', texto: 'Inspección preoperacional', icono: ICONOS.inspecciones },
];

const router = useRouter();
const route = useRoute();
const menuAbierto = ref(false);
const menuRef = ref(null);

const usuario = decodificarToken();
const rolUsuario = usuario?.rol;
const nombreUsuario = ref(usuario?.nombre || 'Usuario');

const opcionesNavegacion = rolUsuario === 'Admin' ? OPCIONES_ADMIN : rolUsuario === 'Conductor' ? OPCIONES_CONDUCTOR : [];
const rutaInicio = opcionesNavegacion[0]?.ruta || '/';

// Sección actual, visible en el botón para que se sepa dónde se está
const seccionActual = computed(() => {
    if (route.path === '/cambiar-password') return 'Cambiar contraseña';
    return opcionesNavegacion.find(op => op.ruta === route.path)?.texto || '';
});

const iniciales = computed(() => nombreUsuario.value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join(''));

// Se cierra al navegar, al hacer clic fuera o con Escape
watch(() => route.fullPath, () => { menuAbierto.value = false; });

const cerrarSiFuera = (e) => {
    if (menuRef.value && !menuRef.value.contains(e.target)) menuAbierto.value = false;
};
const cerrarConEscape = (e) => {
    if (e.key === 'Escape') menuAbierto.value = false;
};

onMounted(() => {
    document.addEventListener('click', cerrarSiFuera);
    document.addEventListener('keydown', cerrarConEscape);
});
onBeforeUnmount(() => {
    document.removeEventListener('click', cerrarSiFuera);
    document.removeEventListener('keydown', cerrarConEscape);
});

const cerrarSesionCuenta = () => {
    localStorage.clear();
    router.push('/');
};
</script>
