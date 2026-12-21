import './preparar.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { comoRol } from './ayudantes.js';

describe('Seguridad general', () => {
  it('responde 404 con mensaje claro en rutas que no existen', async () => {
    const r = await request(app).get('/api/no-existe');
    assert.equal(r.status, 404);
    assert.equal(r.body.mensaje, 'Ruta no encontrada');
  });

  it('envía cabeceras de seguridad (Helmet) y oculta que usa Express', async () => {
    const r = await request(app).get('/api/no-existe');
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.ok(r.headers['content-security-policy']);
    assert.equal(r.headers['x-powered-by'], undefined);
  });

  it('rechaza JSON mal formado con 400', async () => {
    const r = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{malo');
    assert.equal(r.status, 400);
  });

  it('informa los límites de peticiones en las cabeceras', async () => {
    const r = await request(app).get('/api/no-existe');
    assert.ok(r.headers['ratelimit-policy'] || r.headers['ratelimit']);
  });
});

describe('Autenticación (SEC-01)', () => {
  it('exige usuario y contraseña en el login', async () => {
    const r = await request(app).post('/api/auth/login').send({ username: 'admin' });
    assert.equal(r.status, 400);
    assert.equal(r.body.mensaje, 'Ingrese usuario y contraseña.');
  });

  it('rechaza datos demasiado largos en el login', async () => {
    const r = await request(app).post('/api/auth/login').send({ username: 'x'.repeat(31), password: 'y' });
    assert.equal(r.status, 400);
  });

  it('bloquea las rutas protegidas sin token', async () => {
    const r = await request(app).get('/api/productos');
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Debe iniciar sesión.');
  });

  it('rechaza un token falsificado', async () => {
    const falso = jwt.sign({ rol: 'ADMIN' }, 'otra-clave');
    const r = await request(app).get('/api/productos').set('Authorization', `Bearer ${falso}`);
    assert.equal(r.status, 401);
  });

  it('rechaza un token vencido', async () => {
    const vencido = jwt.sign({ rol: 'ADMIN', exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET);
    const r = await request(app).get('/api/productos').set('Authorization', `Bearer ${vencido}`);
    assert.equal(r.status, 401);
  });
});

describe('Permisos por rol (SEC-02)', () => {
  const casos = [
    ['VENDEDOR', 'get', '/api/reportes/auditoria', 'la auditoría'],
    ['ALMACEN', 'get', '/api/reportes/auditoria', 'la auditoría'],
    ['VENDEDOR', 'get', '/api/reportes/kardex', 'el kardex'],
    ['ALMACEN', 'get', '/api/clientes', 'los clientes'],
    ['ALMACEN', 'post', '/api/ventas', 'registrar ventas'],
    ['VENDEDOR', 'post', '/api/compras', 'registrar compras'],
    ['VENDEDOR', 'post', '/api/productos', 'crear productos'],
    ['VENDEDOR', 'post', '/api/ventas/1/anular', 'anular ventas'],
  ];

  for (const [rol, metodo, ruta, accion] of casos) {
    it(`${rol} no puede acceder a ${accion}`, async () => {
      const r = await request(app)[metodo](ruta).set(comoRol(rol)).send({});
      assert.equal(r.status, 403);
      assert.equal(r.body.mensaje, 'No tiene permiso para realizar esta acción.');
    });
  }
});

describe('Validación de ventas (FUN-02)', () => {
  const vender = (datos) => request(app).post('/api/ventas').set(comoRol('VENDEDOR')).send(datos);
  const base = { tipoComprobante: 'BOLETA', idCliente: 1, idMetodoPago: 1, items: [{ idProducto: 1, cantidad: 1 }] };

  it('rechaza un tipo de comprobante inválido', async () => {
    const r = await vender({ ...base, tipoComprobante: 'TICKET' });
    assert.equal(r.status, 400);
    assert.match(r.body.mensaje, /BOLETA o FACTURA/);
  });

  it('rechaza una venta sin productos', async () => {
    const r = await vender({ ...base, items: [] });
    assert.equal(r.status, 400);
  });

  it('rechaza cantidades en cero o negativas', async () => {
    const r = await vender({ ...base, items: [{ idProducto: 1, cantidad: 0 }] });
    assert.equal(r.status, 400);
  });

  it('exige un motivo de al menos 5 caracteres para anular', async () => {
    const r = await request(app).post('/api/ventas/1/anular').set(comoRol('ADMIN')).send({ motivo: 'no' });
    assert.equal(r.status, 400);
  });
});

describe('Validación de clientes', () => {
  const registrar = (datos) => request(app).post('/api/clientes').set(comoRol('VENDEDOR')).send(datos);

  it('rechaza un DNI que no tiene 8 dígitos', async () => {
    const r = await registrar({ tipoDoc: 'DNI', numDoc: '123', nombre: 'Prueba' });
    assert.equal(r.status, 400);
    assert.equal(r.body.mensaje, 'El DNI debe tener exactamente 8 dígitos.');
  });

  it('rechaza un RUC que no empieza con 10 o 20', async () => {
    const r = await registrar({ tipoDoc: 'RUC', numDoc: '30601234567', nombre: 'Prueba' });
    assert.equal(r.status, 400);
  });

  it('rechaza un correo inválido', async () => {
    const r = await registrar({ tipoDoc: 'DNI', numDoc: '72345678', nombre: 'Prueba', email: 'sin-arroba' });
    assert.equal(r.status, 400);
  });

  it('rechaza un tipo de documento desconocido', async () => {
    const r = await registrar({ tipoDoc: 'CE', numDoc: '12345678', nombre: 'Prueba' });
    assert.equal(r.status, 400);
  });
});

describe('Validación de productos y compras', () => {
  it('exige el SKU al crear un producto', async () => {
    const r = await request(app).post('/api/productos').set(comoRol('ALMACEN'))
      .send({ nombre: 'X', idCategoria: 1, idMarca: 1, precioVenta: 10 });
    assert.equal(r.status, 400);
  });

  it('rechaza un precio de venta en cero', async () => {
    const r = await request(app).post('/api/productos').set(comoRol('ADMIN'))
      .send({ sku: 'X-1', nombre: 'X', idCategoria: 1, idMarca: 1, precioVenta: 0 });
    assert.equal(r.status, 400);
  });

  it('rechaza una compra con costo cero', async () => {
    const r = await request(app).post('/api/compras').set(comoRol('ALMACEN'))
      .send({ idProveedor: 1, numDocumento: 'F001-1', items: [{ idProducto: 1, cantidad: 1, costoUnitario: 0 }] });
    assert.equal(r.status, 400);
  });

  it('rechaza un id que no es número', async () => {
    const r = await request(app).get('/api/productos/abc').set(comoRol('ADMIN'));
    assert.equal(r.status, 400);
  });
});

describe('Documentación (ARQ-04)', () => {
  it('publica la especificación OpenAPI', async () => {
    const r = await request(app).get('/api/docs.json');
    assert.equal(r.status, 200);
    assert.equal(r.body.openapi, '3.0.3');
    assert.ok(r.body.paths['/ventas']);
  });

  it('muestra la página de Swagger', async () => {
    const r = await request(app).get('/api/docs/');
    assert.equal(r.status, 200);
    assert.match(r.text, /swagger/i);
  });
});
