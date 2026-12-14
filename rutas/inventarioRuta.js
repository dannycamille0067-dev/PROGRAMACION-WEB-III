// [ETIQUETA: IMPORTACIONES RUTAS Y VALIDACIÓN | Carga Router de Express, validador 'body' y funciones del controlador]
import { Router } from 'express';
import { body } from 'express-validator';
import {
  registrarUsuario,
  loginUsuario,
  logoutUsuario,
  recuperarPassword,
  obtenerLogsAcceso,
  obtenerInventariosPorUsuario,
  crearInventario,
  actualizarInventario,
  renombrarInventario,
  eliminarInventario
} from '../controladores/inventarioControlador.js';

// [ETIQUETA: INSTANCIA ROUTER | Crea el enrutador modular de la API]
const router = Router();

// [ETIQUETA: RUTA AUTH + CRUD CREATE USUARIO | Valida username, password, nombreCompleto y rol opcional ('ADMIN'|'OPERADOR')]
router.post(
  '/registro',
  [
    body('username').trim().notEmpty().withMessage('El usuario es obligatorio'),
    body('password').trim().notEmpty().withMessage('La contraseña es obligatoria'),
    body('nombreCompleto').trim().notEmpty().withMessage('El nombre completo es obligatorio'),
    body('rol').optional().isIn(['ADMIN', 'OPERADOR'])
  ],
  registrarUsuario
);

// [ETIQUETA: RUTA AUTH LOGIN | Valida que username y password no estén vacíos antes de autenticar]
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('El usuario es obligatorio'),
    body('password').trim().notEmpty().withMessage('La contraseña es obligatoria')
  ],
  loginUsuario
);

// [ETIQUETA: RUTA AUTH LOGOUT + CRUD CREATE LOG | Registra salida de sesión]
router.post('/logout', logoutUsuario);

// [ETIQUETA: RUTA RECUPERACIÓN + CRUD UPDATE PASSWORD | Restablece contraseña]
router.post('/recuperar-password', recuperarPassword);

// [ETIQUETA: RUTA CONSULTA / CRUD READ LOGS | Obtiene logs filtrados por usuario o todos]
router.get('/logs/:usuario', obtenerLogsAcceso);
router.get('/logs', obtenerLogsAcceso);

// [ETIQUETA: RUTA CONSULTA / CRUD READ INVENTARIOS | Lista inventarios activos de un usuario]
router.get('/inventarios/:usuario', obtenerInventariosPorUsuario);

// [ETIQUETA: RUTA / CRUD CREATE INVENTARIO | Valida id, usuario, nombre, nit, anio y periodo obligatorios]
router.post(
  '/inventarios',
  [
    body('id').notEmpty(),
    body('usuario').notEmpty(),
    body('nombre').trim().notEmpty().withMessage('El nombre del inventario es obligatorio'),
    body('nit').trim().notEmpty().withMessage('El NIT es obligatorio'),
    body('anio').notEmpty().withMessage('La gestión/año es obligatoria'),
    body('periodo').notEmpty().withMessage('El periodo es obligatorio')
  ],
  crearInventario
);

// [ETIQUETA: RUTA / CRUD UPDATE INVENTARIO | Actualización completa/parcial por ID]
router.put('/inventarios/:id', actualizarInventario);

// [ETIQUETA: RUTA / CRUD UPDATE PARCIAL NOMBRE | Renombra un inventario por ID]
router.patch('/inventarios/:id/nombre', renombrarInventario);

// [ETIQUETA: RUTA / CRUD DELETE (ELIMINACIÓN LÓGICA) | Marca inventario como eliminado; valida rol ADMIN]
router.delete('/inventarios/:id', eliminarInventario);

// [ETIQUETA: EXPORTACIÓN DE MONTAJE | Registra el router bajo '/api' en la app Express]
export const registrarRutas = (app) => {
  app.use('/api', router);
};

// [ETIQUETA: EXPORTACIÓN POR DEFECTO | Expone la instancia router]
export default router;