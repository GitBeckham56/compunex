/*
 * Configuración de las pruebas: se importa ANTES que la aplicación.
 * Las pruebas no necesitan Firebird: comprueban validaciones, permisos,
 * seguridad y traducción de errores, que ocurren antes de llegar a la base.
 */
process.env.JWT_SECRET = 'clave-solo-para-pruebas';
process.env.LOG_LEVEL = 'silent';
process.env.FB_HOST ??= 'localhost';
process.env.FB_PORT ??= '3050';
process.env.FB_DATABASE ??= 'prueba.fdb';
process.env.FB_USER ??= 'PRUEBA';
process.env.FB_PASSWORD ??= 'prueba';
