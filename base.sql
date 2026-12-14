-- [ETIQUETA: CONFIGURACIÓN BD | Crea la base de datos si no existe con soporte UTF-8 completo]
CREATE DATABASE IF NOT EXISTS sistema_inventario_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- [ETIQUETA: SELECCIÓN BD | Selecciona sistema_inventario_db]
USE sistema_inventario_db;

-- [ETIQUETA: TABLA DDL / USUARIOS | Incluye correo único, rol y estado activo para baja lógica]
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  correo VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nombre_completo VARCHAR(150) NOT NULL,
  rol VARCHAR(30) NOT NULL DEFAULT 'ADMIN',
  activo TINYINT(1) NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- [ETIQUETA: TABLA DDL / INVENTARIOS + RELACIÓN | Enlaza inventarios con usuarios por username]
CREATE TABLE IF NOT EXISTS inventarios (
  id VARCHAR(80) PRIMARY KEY,
  usuario VARCHAR(100) NOT NULL,
  nombre VARCHAR(200) NOT NULL,
  nit VARCHAR(50) NOT NULL,
  tipo_cambio DECIMAL(10, 2) NOT NULL DEFAULT 6.96,
  anio VARCHAR(10) NOT NULL,
  periodo VARCHAR(120) NOT NULL,
  fecha_creacion VARCHAR(40) NOT NULL,
  datos_json LONGTEXT NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventarios_usuario
    FOREIGN KEY (usuario) REFERENCES usuarios(username)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;