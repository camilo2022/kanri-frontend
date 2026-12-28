/**
 * Application Routes Configuration
 *
 * Defines all protected routes in the application using React lazy loading
 * for code splitting and performance optimization.
 *
 * Each route object contains:
 * - path: URL path for the route
 * - name: Human-readable name for breadcrumbs
 * - element: Lazy-loaded React component
 * - exact: (optional) Requires exact path match
 *
 * @module routes
 */

import React from 'react'
import ManagementSkeleton from './components/ManagementSkeleton'

const Dashboard = React.lazy(() => import('./views/pages/Dashboard'))
const Profile = React.lazy(() => import('./views/pages/Profile'))
const Guides = React.lazy(() => import('./views/pages/Guides'))
const Users = React.lazy(() => import('./views/pages/Users'))
const Roles = React.lazy(() => import('./views/pages/Roles'))
const Permissions = React.lazy(() => import('./views/pages/Permissions'))
const Modules = React.lazy(() => import('./views/pages/Modules'))
const People = React.lazy(() => import('./views/pages/People'))
const Employees = React.lazy(() => import('./views/pages/Employees'))
const Areas = React.lazy(() => import('./views/pages/Areas'))
const Genders = React.lazy(() => import('./views/pages/Genders'))
const BloodTypes = React.lazy(() => import('./views/pages/BloodTypes'))
const RiskManagers = React.lazy(() => import('./views/pages/RiskManagers'))
const HealthEntities = React.lazy(() => import('./views/pages/HealthEntities'))
const CompensationFunds = React.lazy(() => import('./views/pages/CompensationFunds'))
const PensionFunds = React.lazy(() => import('./views/pages/PensionFunds'))
const Trademarks = React.lazy(() => import('./views/pages/Trademarks'))
const Sizes = React.lazy(() => import('./views/pages/Sizes'))
const Subgroups = React.lazy(() => import('./views/pages/Subgroups'))
const Groups = React.lazy(() => import('./views/pages/Groups'))
const Pieces = React.lazy(() => import('./views/pages/Pieces'))
const GarmentTypes = React.lazy(() => import('./views/pages/GarmentTypes'))
const BootTypes = React.lazy(() => import('./views/pages/BootTypes'))
const BackTypes = React.lazy(() => import('./views/pages/BackTypes'))
const WaistbandTypes = React.lazy(() => import('./views/pages/WaistbandTypes'))
const Categories = React.lazy(() => import('./views/pages/Categories'))
const Subcategories = React.lazy(() => import('./views/pages/Subcategories'))
const Processes = React.lazy(() => import('./views/pages/Processes'))
const WashTones = React.lazy(() => import('./views/pages/WashTones'))
const Colors = React.lazy(() => import('./views/pages/Colors'))
const Collections = React.lazy(() => import('./views/pages/Collections'))
const YokeTypes = React.lazy(() => import('./views/pages/YokeTypes'))
const SupplyTypes = React.lazy(() => import('./views/pages/SupplyTypes'))
const SupplierTypes = React.lazy(() => import('./views/pages/SupplierTypes'))
const ManagementCollection = React.lazy(() => import('./views/pages/ManagementCollection'))
const Products = React.lazy(() => import('./views/pages/Products'))
const ManagementProduction = React.lazy(() => import('./views/pages/ManagementProduction'))
const FileTypes = React.lazy(() => import('./views/pages/FileTypes'))
const PersonTypes = React.lazy(() => import('./views/pages/PersonTypes'))
const Countries = React.lazy(() => import('./views/pages/Countries'))
const NotificationTypes = React.lazy(() => import('./views/pages/NotificationTypes'))
const Banks = React.lazy(() => import('./views/pages/Banks'))
const AccountTypes = React.lazy(() => import('./views/pages/AccountTypes'))
const ProductionSchedules = React.lazy(() => import('./views/pages/ProductionSchedules'))
const Reports = React.lazy(() => import('./views/pages/Reports'))
const Typologies = React.lazy(() => import('./views/pages/Typologies'))
const Movements = React.lazy(() => import('./views/pages/Movements'))
const Productivity = React.lazy(() => import('./views/pages/Productivity'))
const Dashboards = React.lazy(() => import('./views/pages/Dashboards'))
const Assistant = React.lazy(() => import('./views/pages/assistant/Assistant'))
const StopTypes = React.lazy(() => import('./views/pages/StopTypes'))
const Rules = React.lazy(() => import('./views/pages/Rules'))
/**
 * Array of route configuration objects
 *
 * @type {Array<Object>}
 * @property {string} path - URL path pattern
 * @property {string} name - Display name for breadcrumbs and navigation
 * @property {React.LazyExoticComponent} element - Lazy-loaded component
 * @property {boolean} [exact] - Whether to match path exactly
 *
 * @example
 * // Route renders when URL matches '/dashboard'
 * { path: '/dashboard', name: 'Dashboard', element: Dashboard }
 */
const routes = [
  { path: '/', exact: true, name: 'Home' },
  { path: '/account_types', name: 'Tipos de Cuenta', element: AccountTypes },
  { path: '/areas', name: 'Áreas', element: Areas },
  { path: '/back_types', name: 'Tipos de Trasero', element: BackTypes },
  { path: '/banks', name: 'Bancos', element: Banks },
  { path: '/blood_types', name: 'Tipos de Sangre', element: BloodTypes },
  { path: '/boot_types', name: 'Tipos de Bota', element: BootTypes },
  { path: '/categories', name: 'Categorías', element: Categories },
  { path: '/collections', name: 'Colecciones', element: Collections },
  { path: '/colors', name: 'Colores', element: Colors },
  { path: '/compensation_funds', name: 'Cajas de Compensación', element: CompensationFunds },
  { path: '/dashboard', name: 'Dashboard', element: Dashboard },
  { path: '/employees', name: 'Empleados', element: Employees },
  { path: '/file_types', name: 'Tipos de Archivo', element: FileTypes },
  { path: '/garment_types', name: 'Tipos de Prenda', element: GarmentTypes },
  { path: '/genders', name: 'Géneros', element: Genders },
  { path: '/groups', name: 'Grupos', element: Groups },
  { path: '/guides', name: 'Guías', element: Guides },
  { path: '/health_entities', name: 'Entidades de Salud', element: HealthEntities },
  {
    path: '/management/collections',
    name: 'Gestión de Colecciones',
    element: ManagementCollection,
    skeleton: ManagementSkeleton,
  },
  {
    path: '/management/production',
    name: 'Gestión de Producción',
    element: ManagementProduction,
    skeleton: ManagementSkeleton,
  },
  { path: '/modules', name: 'Módulos', element: Modules },
  { path: '/movements', name: 'Movimientos', element: Movements },
  { path: '/pension_funds', name: 'Fondos de Pensión', element: PensionFunds },
  { path: '/people', name: 'Personas', element: People },
  { path: '/permissions', name: 'Permisos', element: Permissions },
  { path: '/person_types', name: 'Tipos de Persona', element: PersonTypes },
  { path: '/countries', name: 'Países', element: Countries },
  { path: '/notification_types', name: 'Eventos', element: NotificationTypes },
  { path: '/pieces', name: 'Piezas', element: Pieces },
  { path: '/processes', name: 'Procesos', element: Processes },
  { path: '/production_schedule', name: 'Cronograma de Producción', element: ProductionSchedules },
  {
    path: '/productivity',
    name: 'Productividad',
    element: Productivity,
    skeleton: ManagementSkeleton,
  },
  { path: '/assistant', name: 'Asistente', element: Assistant },
  { path: '/dashboards', name: 'Tableros', element: Dashboards },
  { path: '/products', name: 'Productos', element: Products },
  { path: '/profile', name: 'Perfil', element: Profile },
  { path: '/reports', name: 'Reportes', element: Reports },
  { path: '/risk_managers', name: 'Administradoras de Riesgos', element: RiskManagers },
  { path: '/roles', name: 'Roles', element: Roles },
  { path: '/rules', name: 'Reglas', element: Rules },
  { path: '/sizes', name: 'Tallas', element: Sizes },
  { path: '/stop_types', name: 'Tipos de Parada', element: StopTypes },
  { path: '/subcategories', name: 'Subcategorías', element: Subcategories },
  { path: '/subgroups', name: 'Subgrupos', element: Subgroups },
  { path: '/supplier_types', name: 'Tipos de Proveedores', element: SupplierTypes },
  { path: '/supply_types', name: 'Tipos de Insumo', element: SupplyTypes },
  { path: '/trademarks', name: 'Marcas', element: Trademarks },
  { path: '/typologies', name: 'Tipologías', element: Typologies },
  { path: '/users', name: 'Usuarios', element: Users },
  { path: '/waistband_types', name: 'Tipos de Pretina', element: WaistbandTypes },
  { path: '/wash_tones', name: 'Tonos de Lavado', element: WashTones },
  { path: '/yoke_types', name: 'Tipos de Cotilla', element: YokeTypes },
]

export default routes
