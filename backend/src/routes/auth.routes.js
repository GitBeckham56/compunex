import { Router } from 'express';
import { login, perfil } from '../controllers/auth.controller.js';
import { verificarToken } from '../middlewares/auth.js';
import { limiteLogin } from '../middlewares/seguridad.js';

const router = Router();

router.post('/login', limiteLogin, login);       // POST /api/auth/login   (público, con límite por IP)
router.get('/perfil', verificarToken, perfil);   // GET  /api/auth/perfil  (con token)

export default router;
