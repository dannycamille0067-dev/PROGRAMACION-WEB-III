// [ETIQUETA: IMPORTACIONES SERVIDOR | Carga Express, CORS, conexión Sequelize, modelos y rutas]
import express from 'express';
import cors from 'cors';
import { bd } from './bd.js';
import './modelos/inventarioModelo.js';
import { registrarRutas } from './rutas/inventarioRuta.js';

// [ETIQUETA: CONEXIÓN SWAGGER Y RUTAS ESM | Monta documentación y endpoints de usuario y correo]
import { montarSwagger } from './swagger.js';
import usuarioRuta from './rutas/usuarioRuta.js';
import correoRuta from './rutas/correoRuta.js';

// [ETIQUETA: INICIALIZACIÓN APP | Crea instancia de Express y define puerto]
const app = express();
const PUERTO = process.env.PORT || 3001;

// [ETIQUETA: MIDDLEWARES GLOBALES | Habilita CORS y parsea JSON]
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// [ETIQUETA: DOCUMENTACIÓN Y RUTAS | Registra Swagger, rutas de usuario/correo y rutas de inventario]
montarSwagger(app, '/api-docs');
app.use('/', usuarioRuta);

app.use('/', correoRuta);

app.use('/api', correoRuta);

registrarRutas(app);

// [ETIQUETA: ARRANQUE Y SINCRONIZACIÓN BD | Autentica BD, sincroniza modelos y escucha en PUERTO]
const iniciarServidor = async () => {
  try {
    await bd.authenticate();
    await bd.sync({ alter: true });
    app.listen(PUERTO, '0.0.0.0', () => {
      console.log(`Servidor corriendo en http://localhost:${PUERTO}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor o conectar a la BD:', error);
  }
};

// [ETIQUETA: EJECUCIÓN INICIAL | Arranca el servidor]
iniciarServidor();