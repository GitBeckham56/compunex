import { Router } from 'express';
import * as c from '../controllers/reportes.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken);

router.get('/dashboard', c.getDashboard);                                 // todos los roles
router.get('/kardex', permitirRoles('ADMIN', 'ALMACEN'), c.getKardex);     // admin y almacén
router.get('/auditoria', permitirRoles('ADMIN'), c.getAuditoria);          // solo admin

export default router;
