import {
  ClipboardList, LayoutDashboard, Package, Receipt, ShieldCheck, ShoppingCart, Truck, Users,
} from 'lucide-react'

// Opciones del menú y qué roles las ven (deben coincidir con el backend)
export const MENU = [
  { ruta: '/', texto: 'Dashboard', icono: LayoutDashboard, roles: ['ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { ruta: '/vender', texto: 'Punto de venta', icono: ShoppingCart, roles: ['ADMIN', 'VENDEDOR'] },
  { ruta: '/ventas', texto: 'Ventas', icono: Receipt, roles: ['ADMIN', 'VENDEDOR'] },
  { ruta: '/clientes', texto: 'Clientes', icono: Users, roles: ['ADMIN', 'VENDEDOR'] },
  { ruta: '/productos', texto: 'Productos', icono: Package, roles: ['ADMIN', 'VENDEDOR', 'ALMACEN'] },
  { ruta: '/compras', texto: 'Compras', icono: Truck, roles: ['ADMIN', 'ALMACEN'] },
  { ruta: '/kardex', texto: 'Kardex', icono: ClipboardList, roles: ['ADMIN', 'ALMACEN'] },
  { ruta: '/auditoria', texto: 'Auditoría', icono: ShieldCheck, roles: ['ADMIN'] },
]

export const NOMBRE_ROL = {
  ADMIN: 'Administrador',
  VENDEDOR: 'Vendedor',
  ALMACEN: 'Almacén',
}
