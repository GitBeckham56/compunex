import { Router } from 'express';
import * as c from '../controllers/clientes.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken, permitirRoles('ADMIN', 'VENDEDOR'));

router.get('/', c.getClientes);        // GET  /api/clientes?q=mar
router.get('/:id', c.getCliente);      // GET  /api/clientes/2
router.post('/', c.postCliente);       // POST /api/clientes
router.put('/:id', c.putCliente);      // PUT  /api/clientes/2

export default router;
