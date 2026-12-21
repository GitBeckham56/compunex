import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { TemaProvider } from './context/TemaContext.jsx'
import { NotificacionesProvider } from './components/Notificaciones.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <TemaProvider>
        <NotificacionesProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </NotificacionesProvider>
      </TemaProvider>
    </BrowserRouter>
  </StrictMode>,
)
