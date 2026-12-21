import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import RutaProtegida from './components/RutaProtegida.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import PuntoVenta from './pages/PuntoVenta.jsx'
import Ventas from './pages/Ventas.jsx'
import Clientes from './pages/Clientes.jsx'
import Productos from './pages/Productos.jsx'
import Compras from './pages/Compras.jsx'
import Kardex from './pages/Kardex.jsx'
import Auditoria from './pages/Auditoria.jsx'

// Mapa de pantallas. Cada ruta indica qué roles pueden entrar (SEC-02).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <RutaProtegida>
            <Layout />
          </RutaProtegida>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="vender" element={<RutaProtegida roles={['ADMIN', 'VENDEDOR']}><PuntoVenta /></RutaProtegida>} />
        <Route path="ventas" element={<RutaProtegida roles={['ADMIN', 'VENDEDOR']}><Ventas /></RutaProtegida>} />
        <Route path="clientes" element={<RutaProtegida roles={['ADMIN', 'VENDEDOR']}><Clientes /></RutaProtegida>} />
        <Route path="productos" element={<Productos />} />
        <Route path="compras" element={<RutaProtegida roles={['ADMIN', 'ALMACEN']}><Compras /></RutaProtegida>} />
        <Route path="kardex" element={<RutaProtegida roles={['ADMIN', 'ALMACEN']}><Kardex /></RutaProtegida>} />
        <Route path="auditoria" element={<RutaProtegida roles={['ADMIN']}><Auditoria /></RutaProtegida>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
