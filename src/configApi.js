// [ETIQUETA: CONFIGURACIÓN DE RED / HOST | Obtiene el dominio o IP actual del navegador (por defecto 'localhost')]
const hostActual = window.location.hostname || 'localhost';

// [ETIQUETA: ENDPOINT BASE API | Exporta la URL raíz donde escucha el servidor Express (puerto 3001)]
export const API_URL = `http://${hostActual}:3001/api`;
