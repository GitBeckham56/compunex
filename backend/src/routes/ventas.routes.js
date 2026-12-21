import { Router } from 'express';
import * as c from '../controllers/ventas.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken, permitirRoles('ADMIN', 'VENDEDOR'));

router.get('/', c.getVentas);          // GET  /api/ventas
router.get('/:id', c.getVenta);        // GET  /api/ventas/1
router.post('/', c.postVenta);         // POST /api/ventas

// Anular: solo el ADMIN (operación delicada)
router.post('/:id/anular', permitirRoles('ADMIN'), c.postAnularVenta);  // POST /api/ventas/1/anular

export default router;
