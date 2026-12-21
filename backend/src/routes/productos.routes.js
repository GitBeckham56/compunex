import { Router } from 'express';
import * as c from '../controllers/productos.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken);

// Ver: todos los roles
router.get('/', c.getProductos);       // GET  /api/productos?q=lap
router.get('/:id', c.getProducto);     // GET  /api/productos/1

// Crear y editar: solo ADMIN y ALMACEN
router.post('/', permitirRoles('ADMIN', 'ALMACEN'), c.postProducto);     // POST /api/productos
router.put('/:id', permitirRoles('ADMIN', 'ALMACEN'), c.putProducto);    // PUT  /api/productos/1

export default router;
