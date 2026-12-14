// [ETIQUETA: RUTAS DE USUARIOS Y LOGIN | Expone /login, /registro, /usuarios y estado de usuario]
import { Router } from 'express';
import {
  iniciarSesion,
  listarUsuarios,
  crearUsuario,
  cambiarEstadoUsuario
} from '../controladores/usuarioControlador.js';

const router = Router();

router.post('/login', iniciarSesion);
router.get('/usuarios', listarUsuarios);
router.post('/registro', crearUsuario);
router.post('/usuarios', crearUsuario);
router.patch('/usuarios/:id/estado', cambiarEstadoUsuario);

export default router;