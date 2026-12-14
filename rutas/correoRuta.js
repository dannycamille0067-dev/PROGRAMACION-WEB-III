// [ETIQUETA: RUTAS DE CORREO | Expone /recuperar-password y /restablecer-password]
import { Router } from 'express';
import {
  solicitarRecuperacionPassword,
  restablecerPassword
} from '../controladores/correoControlador.js';

const router = Router();

router.post('/recuperar-password', solicitarRecuperacionPassword);
router.post('/restablecer-password', restablecerPassword);

export default router;