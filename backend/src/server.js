import 'dotenv/config';
import app from './app.js';
import { logger } from './config/logger.js';

// Comprobar que el .env tiene todo lo necesario antes de arrancar
const requeridas = ['FB_DATABASE', 'FB_USER', 'FB_PASSWORD', 'JWT_SECRET'];
const faltan = requeridas.filter((nombre) => !process.env[nombre]);

if (faltan.length > 0) {
  logger.fatal({ faltan }, `Faltan estas variables en el archivo .env: ${faltan.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  logger.info({ puerto: Number(PORT) }, `Servidor listo en http://localhost:${PORT}  ·  Documentación: http://localhost:${PORT}/api/docs`);
});
