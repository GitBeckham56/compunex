import './preparar.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { texto, entero, dinero, opcion, booleano, lista } from '../src/utils/validar.js';
import { leerPaginacion, sqlPagina } from '../src/utils/paginacion.js';
import { traducirErrorFirebird } from '../src/utils/erroresFirebird.js';

describe('Validaciones', () => {
  it('texto: recorta espacios y controla el largo', () => {
    assert.equal(texto('  Hola  ', 'nombre'), 'Hola');
    assert.throws(() => texto('', 'nombre'), /obligatorio/);
    assert.throws(() => texto('abcdef', 'nombre', { max: 3 }), /más de 3/);
    assert.equal(texto('', 'nota', { requerido: false }), null);
  });

  it('entero: solo números enteros dentro del rango', () => {
    assert.equal(entero('5', 'cantidad'), 5);
    assert.throws(() => entero('2.5', 'cantidad'));
    assert.throws(() => entero(0, 'cantidad'));
    assert.throws(() => entero('abc', 'cantidad'));
  });

  it('dinero: redondea a 2 decimales y no acepta negativos', () => {
    assert.equal(dinero('10.456', 'precio'), 10.46);
    assert.throws(() => dinero(-1, 'precio'));
    assert.throws(() => dinero('mucho', 'precio'));
  });

  it('opcion: solo valores permitidos (sin importar mayúsculas)', () => {
    assert.equal(opcion('boleta', 'tipo', ['BOLETA', 'FACTURA']), 'BOLETA');
    assert.throws(() => opcion('TICKET', 'tipo', ['BOLETA', 'FACTURA']));
  });

  it('booleano y lista', () => {
    assert.equal(booleano('1', 'activo'), true);
    assert.equal(booleano(false, 'activo'), false);
    assert.throws(() => booleano('quizás', 'activo'));
    assert.throws(() => lista([], 'items'));
    assert.deepEqual(lista([1], 'items'), [1]);
  });
});

describe('Paginación', () => {
  it('usa valores seguros aunque lleguen datos raros', () => {
    assert.deepEqual(leerPaginacion({}), { pagina: 1, limite: 20, desde: 0 });
    assert.deepEqual(leerPaginacion({ pagina: '3', limite: '10' }), { pagina: 3, limite: 10, desde: 20 });
    assert.equal(leerPaginacion({ limite: '5000' }).limite, 100);
    assert.equal(leerPaginacion({ pagina: '-4' }).pagina, 1);
    assert.equal(leerPaginacion({ pagina: '1; DROP TABLE VENTAS' }).pagina, 1);
  });

  it('genera el SQL de una página', () => {
    assert.equal(sqlPagina({ desde: 20, limite: 10 }), 'OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY');
  });
});

describe('Traducción de errores de Firebird', () => {
  it('muestra el mensaje de una EXCEPTION de un procedimiento', () => {
    const e = traducirErrorFirebird({
      gdscode: 335544517,
      message: "exception 4, E_STOCK_INSUFICIENTE, Stock insuficiente para Laptop ASUS. Disponible: 4, At procedure 'SP_AGREGAR_PRODUCTO_VENTA' line: 40, col: 5",
    });
    assert.equal(e.status, 400);
    assert.equal(e.message, 'Stock insuficiente para Laptop ASUS. Disponible: 4');
  });

  it('traduce un documento repetido', () => {
    const e = traducirErrorFirebird({
      gdscode: 335544665,
      message: 'violation of PRIMARY or UNIQUE KEY constraint "UQ_CLIENTES_DOCUMENTO" on table "CLIENTES"',
    });
    assert.equal(e.status, 409);
    assert.equal(e.message, 'Ya existe un cliente con ese documento.');
  });

  it('traduce una regla CHECK', () => {
    const e = traducirErrorFirebird({
      gdscode: 335544558,
      message: 'Operation violates CHECK constraint CHK_PRODUCTOS_PRECIOS on view or table PRODUCTOS',
    });
    assert.equal(e.message, 'El precio de venta no puede ser menor que el costo del producto.');
  });

  it('traduce un conflicto entre dos usuarios', () => {
    const e = traducirErrorFirebird({ gdscode: 335544336, message: 'deadlock, update conflicts with concurrent update' });
    assert.equal(e.status, 409);
  });

  it('no traduce errores que no son de Firebird', () => {
    assert.equal(traducirErrorFirebird(new Error('otra cosa')), null);
  });
});
