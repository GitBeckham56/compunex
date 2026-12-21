import { Router } from 'express';
import { consultar } from '../config/db.js';

const router = Router();

// GET /api/salud
router.get('/', async (req, res, next) => {
  try {
    const [fila] = await consultar(`
      SELECT CURRENT_USER AS USUARIO,
             CURRENT_ROLE AS ROL,
             RDB$GET_CONTEXT('SYSTEM', 'ENGINE_VERSION') AS VERSION_FIREBIRD
        FROM RDB$DATABASE`);
    res.json({ estado: 'ok', ...fila });
  } catch (error) {
    next(error);
  }
});

export default router;
