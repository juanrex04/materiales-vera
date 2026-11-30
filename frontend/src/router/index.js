import { createRouter, createWebHistory } from 'vue-router';
import { decodificarToken } from '@/auth';
import { iniciarCarga, detenerCarga } from '@/loading';
// El login se carga de inmediato (es la primera pantalla); el resto de vistas
// se descarga solo cuando se visita, para que la carga inicial sea más liviana.
import LoginView from '../views/LoginView.vue';
const DashboardView = () => import('../views/DashboardView.vue');
const VehiculosView = () => import('../views/VehiculosView.vue');
const ColaboradoresView = () => import('../views/ColaboradoresView.vue');
const ConductoresView = () => import('../views/ConductorView.vue');
const ChecklistAdminView = () => import('../views/ChecklistAdminView.vue');
const CambiarPasswordView = () => import('../views/CambiarPasswordView.vue');
const ConfiguracionWhatsAppView = () => import('../views/ConfiguracionWhatsAppView.vue');

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'login', component: LoginView },
    { path: '/dashboard', name: 'dashboard', component: DashboardView },
    { path: '/vehiculos', name: 'vehiculos', component: VehiculosView },
    { path: '/colaboradores', name: 'colaboradores', component: ColaboradoresView },
    { path: '/conductores', name: 'conductores', component: ConductoresView },
    { path: '/checklistAdmin', name: 'checklistadmin', component: ChecklistAdminView },
    { path: '/cambiar-password', name: 'cambiar-password', component: CambiarPasswordView },
    { path: '/configuracion-whatsapp', name: 'config-whatsapp', component: ConfiguracionWhatsAppView }
  ]
});

router.beforeEach((to, from) => {
  const token = localStorage.getItem('token');
  const usuario = token ? decodificarToken(token) : null
  const debeCambiar = usuario?.debe_cambiar_password === true;

  if (!token && to.name !== 'login')
    return { name: 'login' };

  if (debeCambiar && to.name !== 'cambiar-password')
    return { name: 'cambiar-password' };

  const rutasAdmin = ['dashboard', 'vehiculos', 'colaboradores', 'checklistadmin', 'config-whatsapp'];
  if (usuario && usuario.rol !== 'Admin' && rutasAdmin.includes(to.name))
    return { name: 'login' };
});

router.beforeEach(() => {
  iniciarCarga('Cargando...');
});

router.afterEach(() => {
  detenerCarga();
});

export default router;