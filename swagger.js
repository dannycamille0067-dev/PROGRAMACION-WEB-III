// [ETIQUETA: LIBRERÍAS SWAGGER ESM | 'swagger-jsdoc' arma la especificación y 'swagger-ui-express' monta /api-docs]
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

// [ETIQUETA: DEFINICIÓN OPENAPI | Incluye POST /usuarios con correo obligatorio + recuperación por correo]
const opcionesSwagger = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Inventario IRDE (PEPS/FIFO)',
      version: '1.0.0',
      description: 'Documentación interactiva de usuarios, baja lógica y recuperación por correo'
    },
    servers: [
      { url: 'http://localhost:3001', description: 'Servidor local' }
    ],
    paths: {
      '/usuarios': {
        get: {
          summary: 'Listar usuarios registrados',
          responses: {
            200: { description: 'Lista de usuarios devuelta correctamente' }
          }
        },
        post: {
          summary: 'Crear usuario (requiere username, correo y password)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'correo', 'password'],
                  properties: {
                    username: { type: 'string', example: 'juanperez' },
                    correo: { type: 'string', example: 'juan@correo.com' },
                    password: { type: 'string', example: 'ClaveSegura123!' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Usuario creado correctamente' },
            400: { description: 'Datos incompletos o correo inválido' },
            409: { description: 'Correo ya registrado' }
          }
        }
      },
      '/usuarios/{id}/estado': {
        patch: {
          summary: 'Baja lógica o activación de usuario',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['activo'],
                  properties: {
                    activo: { type: 'boolean', example: false }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Estado actualizado' },
            404: { description: 'Usuario no encontrado' }
          }
        }
      },
      '/recuperar-password': {
        post: {
          summary: 'Enviar código de recuperación por correo',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['correo'],
                  properties: {
                    correo: { type: 'string', example: 'juan@correo.com' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Código enviado al correo' },
            400: { description: 'Correo inválido' }
          }
        }
      },
      '/restablecer-password': {
        post: {
          summary: 'Validar código y actualizar contraseña',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['correo', 'codigo', 'nuevaPassword'],
                  properties: {
                    correo: { type: 'string', example: 'juan@correo.com' },
                    codigo: { type: 'string', example: '123456' },
                    nuevaPassword: { type: 'string', example: 'NuevaClave123!' }
                  }
                }
              }
            }
          },
          responses: {
            200: { description: 'Contraseña actualizada' },
            400: { description: 'Código inválido o contraseña débil' }
          }
        }
      }
    }
  },
  apis: []
};

const especificacion = swaggerJsdoc(opcionesSwagger);

// [ETIQUETA: FUNCIÓN MONTAR SWAGGER | Expone la documentación en /api-docs]
export function montarSwagger(app, ruta = '/api-docs') {
  app.use(ruta, swaggerUi.serve, swaggerUi.setup(especificacion));
}