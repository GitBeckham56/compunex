/**
 * Error "esperado" de la aplicación: lleva el código HTTP y un mensaje
 * pensado para mostrarse al usuario (FUN-02).
 * Ejemplo: throw new ErrorApp(401, 'Usuario o contraseña incorrectos.');
 */
export class ErrorApp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}
