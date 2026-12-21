import { Router } from 'express';
import * as c from '../controllers/catalogos.controller.js';
import { verificarToken } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken); // todos los roles, con sesión iniciada

router.get('/categorias', c.getCategorias);      // GET /api/catalogos/categorias
router.get('/marcas', c.getMarcas);              // GET /api/catalogos/marcas
router.get('/metodos-pago', c.getMetodosPago);   // GET /api/catalogos/metodos-pago
router.get('/proveedores', c.getProveedores);    // GET /api/catalogos/proveedores

export default router;
