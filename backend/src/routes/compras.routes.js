import { Router } from 'express';
import * as c from '../controllers/compras.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken, permitirRoles('ADMIN', 'ALMACEN'));

router.get('/', c.getCompras);         // GET  /api/compras
router.get('/:id', c.getCompra);       // GET  /api/compras/1
router.post('/', c.postCompra);        // POST /api/compras

export default router;
