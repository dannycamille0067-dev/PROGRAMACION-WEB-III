// [ETIQUETA: IMPORTACIONES MODELO | Carga DataTypes de Sequelize y la instancia de conexión 'bd']
import { DataTypes } from 'sequelize';
import { bd } from '../bd.js';

// [ETIQUETA: MODELO / ENTIDAD USUARIO | Mapea tabla 'usuarios' (id, username único, password, nombre_completo, rol)]
export const Usuario = bd.define(
  'Usuario',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    nombreCompleto: {
      type: DataTypes.STRING(150),
      allowNull: false,
      field: 'nombre_completo'
    },
    rol: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'ADMIN'
    }
  },
  {
    tableName: 'usuarios',
    timestamps: true
  }
);

// [ETIQUETA: MODELO / ENTIDAD INVENTARIO | Mapea tabla 'inventarios' con campos fiscales/contables y JSON]
export const Inventario = bd.define(
  'Inventario',
  {
    id: {
      type: DataTypes.STRING(80),
      primaryKey: true
    },
    usuario: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    nombre: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    nit: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    tipoCambio: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 6.96,
      field: 'tipo_cambio'
    },
    anio: {
      type: DataTypes.STRING(10),
      allowNull: false
    },
    periodo: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    fechaCreacion: {
      type: DataTypes.STRING(40),
      allowNull: false,
      field: 'fecha_creacion'
    },
    datos: {
      type: DataTypes.JSON,
      allowNull: false,
      field: 'datos_json'
    }
  },
  {
    tableName: 'inventarios',
    timestamps: true
  }
);

// [ETIQUETA: MODELO / ENTIDAD LOG_ACCESO | Mapea tabla 'logs_acceso' para auditoría de ingresos y salidas]
export const LogAcceso = bd.define(
  'LogAcceso',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    usuario: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    ip: {
      type: DataTypes.STRING(60),
      allowNull: false
    },
    evento: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    browser: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    fecha: {
      type: DataTypes.STRING(25),
      allowNull: false
    },
    hora: {
      type: DataTypes.STRING(25),
      allowNull: false
    }
  },
  {
    tableName: 'logs_acceso',
    timestamps: true
  }
);

// [ETIQUETA: ASOCIACIÓN 1:N | Un Usuario tiene muchos Inventarios (cascada en delete/update por username)]
Usuario.hasMany(Inventario, {
  foreignKey: 'usuario',
  sourceKey: 'username',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

// [ETIQUETA: ASOCIACIÓN N:1 | Cada Inventario pertenece a un Usuario enlazado por username]
Inventario.belongsTo(Usuario, {
  foreignKey: 'usuario',
  targetKey: 'username'
});



