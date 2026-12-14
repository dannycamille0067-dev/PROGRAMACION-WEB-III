// [ETIQUETA: MODELOS TABLAS INVENTARIO | Define tablas reales items, movimientos, categorias, subcategorias, unidades, proveedores y hojas]
import { DataTypes } from 'sequelize';
import { bd } from '../bd.js';

export const HojaInventario = bd.define(
  'hojas_inventario',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: false },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'hojas_inventario', timestamps: true }
);

export const ItemInventario = bd.define(
  'items',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    hoja: { type: DataTypes.STRING(150), allowNull: true },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    nombre: { type: DataTypes.STRING(255), allowNull: false },
    stock: { type: DataTypes.INTEGER, defaultValue: 0 },
    stockInicial: { type: DataTypes.INTEGER, defaultValue: 0 },
    precioCompra: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    unidad: { type: DataTypes.STRING(80), allowNull: true },
    categoria: { type: DataTypes.STRING(120), allowNull: true },
    subcategoria: { type: DataTypes.STRING(120), allowNull: true },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'items', timestamps: true }
);

export const MovimientoInventario = bd.define(
  'movimientos',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    hoja: { type: DataTypes.STRING(150), allowNull: true },
    fecha: { type: DataTypes.STRING(40), allowNull: true },
    tipo: { type: DataTypes.STRING(20), defaultValue: 'ENTRADA' },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    itemNombre: { type: DataTypes.STRING(255), allowNull: false },
    cantidad: { type: DataTypes.INTEGER, defaultValue: 0 },
    costoUnitario: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    costoTotal: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
    observacion: { type: DataTypes.TEXT, allowNull: true },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'movimientos', timestamps: true }
);

export const CategoriaInventario = bd.define(
  'categorias',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'categorias', timestamps: true }
);

export const SubcategoriaInventario = bd.define(
  'subcategorias',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    categoria: { type: DataTypes.STRING(150), allowNull: true },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'subcategorias', timestamps: true }
);

export const UnidadInventario = bd.define(
  'unidades',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'unidades', timestamps: true }
);

export const ProveedorInventario = bd.define(
  'proveedores',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    inventarioId: { type: DataTypes.STRING(100), allowNull: true },
    codigo: { type: DataTypes.STRING(80), allowNull: true },
    nombre: { type: DataTypes.STRING(200), allowNull: false },
    contacto: { type: DataTypes.STRING(120), allowNull: true },
    direccion: { type: DataTypes.STRING(255), allowNull: true },
    ciudad: { type: DataTypes.STRING(120), allowNull: true },
    activo: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  { tableName: 'proveedores', timestamps: true }
);
2. index.js (completo, importando las nuevas tablas antes de bd.sync)Reemplaza tu index.js por este para que Sequelize cree y actualice automáticamente todas esas tablas en sistema_inventario_db al arrancar:   JavaScript// [ETIQUETA: IMPORTACIONES SERVIDOR | Carga Express, CORS, conexión Sequelize, modelos y rutas]
import express from 'express';
import cors from 'cors';
import { bd } from './bd.js';
import './modelos/inventarioModelo.js';
import './modelos/inventarioTablasModelo.js';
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