import express from 'express';
import cors from 'cors';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { logger } from './config/logger.js';
import { cabecerasSeguridad, limiteGeneral } from './middlewares/seguridad.js';
import { especificacion } from './docs/openapi.js';
import saludRoutes from './routes/salud.routes.js';
import authRoutes from './routes/auth.routes.js';
import catalogosRoutes from './routes/catalogos.routes.js';
import productosRoutes from './routes/productos.routes.js';
import clientesRoutes from './routes/clientes.routes.js';
import ventasRoutes from './routes/ventas.routes.js';
import comprasRoutes from './routes/compras.routes.js';
import reportesRoutes from './routes/reportes.routes.js';
import { ErrorApp } from './utils/ErrorApp.js';
import { traducirErrorFirebird } from './utils/erroresFirebird.js';

const app = express();

// ---------- Seguridad (SEC-02) ----------
app.use(cabecerasSeguridad);                                // cabeceras HTTP seguras (Helmet)
app.use(cors({ origin: 'http://localhost:5173' }));         // solo la página de React
app.use(express.json({ limit: '100kb' }));                  // JSON, con tamaño máximo

// ---------- Log de cada petición en JSON (FUN-04) ----------
app.use(
  pinoHttp({
    logger,
    customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    customProps: (req) => ({ usuario: req.usuario?.username }),
    serializers: {
      req: (req) => ({ metodo: req.method, url: req.url }),
      res: (res) => ({ estado: res.statusCode }),
    },
  })
);

// ---------- Documentación (ARQ-04) ----------
app.get('/api/docs.json', (req, res) => res.json(especificacion));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(especificacion, { customSiteTitle: 'API COMPUNEX' }));

// ---------- Rutas ----------
app.use('/api', limiteGeneral);              // máximo 300 peticiones por minuto por IP
app.use('/api/salud', saludRoutes);          // pública
app.use('/api/auth', authRoutes);            // login (pública) y perfil
app.use('/api/catalogos', catalogosRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/compras', comprasRoutes);
app.use('/api/reportes', reportesRoutes);

// Ruta no encontrada → 404
app.use((req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
});

// ---------- Manejador de errores (FUN-02): mensajes claros, sin detalles técnicos ----------
app.use((err, req, res, next) => {
  // 1. Errores esperados de la aplicación (validaciones, login...)
  if (err instanceof ErrorApp) {
    return res.status(err.status).json({ mensaje: err.message });
  }

  // 2. JSON mal formado o demasiado grande
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'Los datos enviados no tienen un formato válido.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ mensaje: 'Los datos enviados son demasiado grandes.' });
  }

  // 3. Errores de Firebird traducidos (stock, duplicados, reglas CHECK...)
  const traducido = traducirErrorFirebird(err);
  if (traducido) {
    return res.status(traducido.status).json({ mensaje: traducido.message });
  }

  // 4. Errores inesperados: el detalle solo va al log
  (req.log ?? logger).error({ err }, 'Error inesperado');
  res.status(500).json({ mensaje: 'Ocurrió un error en el servidor' });
});

export default app;
