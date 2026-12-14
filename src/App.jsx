// [ETIQUETA: LIBRERÍAS / HOOKS REACT | Importa React y hooks useState (estado) y useEffect (ciclo de vida)]
import React, { useState, useEffect } from 'react';
// [ETIQUETA: COMPONENTES Y VISTAS HIJAS | Importa barra superior y todas las páginas de la aplicación]
import Topbar from './components/Topbar.jsx';
import Principal from './pages/Principal.jsx';
import Usuario from './pages/Usuario.jsx';
import NuevoInventario from './pages/NuevoInventario.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Reportes from './pages/Reportes.jsx';
import Estadistica from './pages/Estadistica.jsx';
import LogsAcceso from './pages/LogsAcceso.jsx';
// [ETIQUETA: CONFIGURACIÓN API | Importa la URL base del backend]
import { API_URL } from './configApi.js';

// [ETIQUETA: HELPER NORMALIZACIÓN / VALIDACIÓN DE ESTRUCTURA | Parsea JSON y asegura arreglos válidos en 'datos']
const normalizarInventario = (inv) => {
  if (!inv) return null;

  let datosObj = inv.datos;
  if (typeof datosObj === 'string') {
    try {
      datosObj = JSON.parse(datosObj);
    } catch (err) {
      datosObj = {};
    }
  }
  if (!datosObj || typeof datosObj !== 'object') {
    datosObj = {};
  }

  return {
    ...inv,
    tipoCambio: Number(inv.tipoCambio ?? inv.tipo_cambio) || 6.96,
    datos: {
      ...datosObj,
      hojas: Array.isArray(datosObj.hojas) ? datosObj.hojas : [],
      hojasInactivas: Array.isArray(datosObj.hojasInactivas) ? datosObj.hojasInactivas : [],
      items: Array.isArray(datosObj.items) ? datosObj.items : [],
      movimientos: Array.isArray(datosObj.movimientos) ? datosObj.movimientos : [],
      proveedores: Array.isArray(datosObj.proveedores) ? datosObj.proveedores : [],
      categorias: Array.isArray(datosObj.categorias) ? datosObj.categorias : [],
      subcategorias: Array.isArray(datosObj.subcategorias) ? datosObj.subcategorias : [],
      unidades: Array.isArray(datosObj.unidades) ? datosObj.unidades : []
    }
  };
};

// [ETIQUETA: COMPONENTE PRINCIPAL APP | Controlador central de sesión, navegación y CRUD contra API]
export default function App() {
  // [ETIQUETA: ESTADO SESIÓN + PERSISTENCIA LOCAL | Recupera el usuario activo desde localStorage al iniciar]
  const [usuarioActivo, setUsuarioActivo] = useState(() => {
    const saved = localStorage.getItem('sesion_activa_inv');
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch (err) {
      return null;
    }
  });

  // [ETIQUETA: ESTADOS GLOBALES DE NAVEGACIÓN Y DATOS | Lista de inventarios, ID abierto, vista y submódulo activo]
  const [inventarios, setInventarios] = useState([]);
  const [inventarioActivoId, setInventarioActivoId] = useState(null);
  const [vistaActual, setVistaActual] = useState('principal');
  const [submoduloActivo, setSubmoduloActivo] = useState('items');

  // [ETIQUETA: HELPER CABECERAS HTTP / AUTORIZACIÓN | Adjunta username y rol en headers para validación en backend]
  const headersConUsuario = () => ({
    'Content-Type': 'application/json',
    'x-username': usuarioActivo?.username || '',
    'x-user-rol': usuarioActivo?.rol || 'ADMIN'
  });

  // [ETIQUETA: CRUD READ (GET) INVENTARIOS | Consulta los inventarios del usuario en MySQL y los normaliza]
  const cargarInventariosDesdeBD = async (username) => {
    try {
      const resp = await fetch(`${API_URL}/inventarios/${encodeURIComponent(username)}`);
      const data = await resp.json();
      if (resp.ok && data.ok) {
        const lista = Array.isArray(data.inventarios)
          ? data.inventarios.map(normalizarInventario).filter(Boolean)
          : [];
        setInventarios(lista);
      }
    } catch (err) {
      console.error('Error al cargar inventarios desde el backend:', err);
    }
  };

  // [ETIQUETA: EFECTO CICLO DE VIDA | Carga inventarios al iniciar sesión o limpia estado al cerrar sesión]
  useEffect(() => {
    if (usuarioActivo && usuarioActivo.username) {
      cargarInventariosDesdeBD(usuarioActivo.username);
    } else {
      setInventarios([]);
    }
  }, [usuarioActivo]);

  // [ETIQUETA: ESTADO DERIVADO | Busca el objeto completo del inventario actualmente abierto]
  const inventarioActivo =
    inventarios.find((inv) => String(inv.id) === String(inventarioActivoId)) || null;

  // [ETIQUETA: HANDLER AUTH LOGIN | Guarda sesión en estado y localStorage y carga inventarios]
  const handleLoginExitoso = async (usuario) => {
    setUsuarioActivo(usuario);
    localStorage.setItem('sesion_activa_inv', JSON.stringify(usuario));
    setVistaActual('principal');
    await cargarInventariosDesdeBD(usuario.username);
  };

  // [ETIQUETA: HANDLER AUTH LOGOUT + API POST | Registra salida en log de auditoría y limpia sesión local]
  const handleCerrarSesion = async () => {
    const userActual = usuarioActivo?.username;
    try {
      if (userActual) {
        await fetch(`${API_URL}/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: userActual })
        });
      }
    } catch (err) {
      console.error('Error al registrar salida en el log:', err);
    }

    setUsuarioActivo(null);
    setInventarioActivoId(null);
    setInventarios([]);
    localStorage.removeItem('sesion_activa_inv');
    setVistaActual('principal');
  };

  // [ETIQUETA: CRUD CREATE (POST) INVENTARIO | Envía nuevo inventario al backend, actualiza estado y abre Dashboard]
  const handleCrearInventario = async (nuevoInv) => {
    try {
      const payload = normalizarInventario({
        ...nuevoInv,
        usuario: nuevoInv.usuario || usuarioActivo?.username
      });

      const resp = await fetch(`${API_URL}/inventarios`, {
        method: 'POST',
        headers: headersConUsuario(),
        body: JSON.stringify(payload)
      });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        alert(data.mensaje || 'No se pudo guardar el nuevo inventario en MySQL.');
        return;
      }

      const invGuardado = normalizarInventario(data.inventario || payload);
      setInventarios((prev) => [invGuardado, ...prev]);
      setInventarioActivoId(invGuardado.id);
      setSubmoduloActivo('items');
      setVistaActual('dashboard');
    } catch (err) {
      console.error('Error al crear inventario en backend:', err);
      alert('Error de conexión con el servidor al crear el inventario.');
    }
  };

  // [ETIQUETA: NAVEGACIÓN / SELECCIÓN | Abre un inventario existente en el Dashboard]
  const handleAbrirInventario = (inv) => {
    const normalizado = normalizarInventario(inv);
    if (!normalizado) return;
    setInventarios((prev) =>
      prev.map((item) => (String(item.id) === String(normalizado.id) ? normalizado : item))
    );
    setInventarioActivoId(normalizado.id);
    setSubmoduloActivo('items');
    setVistaActual('dashboard');
  };

  // [ETIQUETA: CRUD UPDATE PARCIAL (PATCH) INVENTARIO | Renombra un inventario en BD y en estado local]
  const handleEditarNombreInventario = async (id, nuevoNombre) => {
    try {
      const resp = await fetch(`${API_URL}/inventarios/${id}/nombre`, {
        method: 'PATCH',
        headers: headersConUsuario(),
        body: JSON.stringify({ nombre: nuevoNombre })
      });
      const data = await resp.json();
      if (resp.ok && data.ok) {
        setInventarios((prev) =>
          prev.map((inv) =>
            String(inv.id) === String(id) ? { ...inv, nombre: nuevoNombre } : inv
          )
        );
      } else {
        alert(data.mensaje || 'No se pudo renombrar en MySQL.');
      }
    } catch (err) {
      console.error('Error al renombrar inventario:', err);
    }
  };

  // [ETIQUETA: CRUD DELETE (DELETE) INVENTARIO | Solicita eliminación lógica al backend (requiere rol ADMIN)]
  const handleEliminarInventario = async (id) => {
    try {
      const resp = await fetch(`${API_URL}/inventarios/${id}`, {
        method: 'DELETE',
        headers: headersConUsuario()
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        alert(data.mensaje || 'No se pudo eliminar el inventario en el servidor.');
        return;
      }
      setInventarios((prev) => prev.filter((inv) => String(inv.id) !== String(id)));
      if (String(inventarioActivoId) === String(id)) {
        setInventarioActivoId(null);
        setVistaActual('principal');
      }
    } catch (err) {
      console.error('Error al eliminar inventario:', err);
    }
  };

  // [ETIQUETA: NAVEGACIÓN SALIDA | Cierra el inventario activo y vuelve al listado principal]
  const handleSalirInventario = () => {
    setInventarioActivoId(null);
    setVistaActual('principal');
  };

  // [ETIQUETA: CRUD UPDATE COMPLETO (PUT) INVENTARIO | Actualiza hojas, ítems, movimientos y catálogos en MySQL]
  const handleActualizarInventario = async (inventarioActualizado) => {
    if (!inventarioActualizado || !inventarioActualizado.id) return;

    const normalizadoEnvio = normalizarInventario(inventarioActualizado);

    setInventarios((prev) =>
      prev.map((inv) =>
        String(inv.id) === String(normalizadoEnvio.id) ? normalizadoEnvio : inv
      )
    );

    try {
      const resp = await fetch(`${API_URL}/inventarios/${normalizadoEnvio.id}`, {
        method: 'PUT',
        headers: headersConUsuario(),
        body: JSON.stringify(normalizadoEnvio)
      });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        alert(data.mensaje || 'Error al guardar cambios en MySQL.');
        if (usuarioActivo?.username) {
          await cargarInventariosDesdeBD(usuarioActivo.username);
        }
        return;
      }

      const finalInv = normalizarInventario(data.inventario || normalizadoEnvio);
      setInventarios((prev) =>
        prev.map((inv) =>
          String(inv.id) === String(finalInv.id) ? finalInv : inv
        )
      );
    } catch (err) {
      console.error('Error al actualizar datos del inventario:', err);
      alert('No se pudo conectar con el servidor para guardar en MySQL.');
      if (usuarioActivo?.username) {
        await cargarInventariosDesdeBD(usuarioActivo.username);
      }
    }
  };

  // [ETIQUETA: RENDERIZADO CONDICIONAL DE VISTAS | Muestra Topbar y la pantalla correspondiente según estado]
  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      <Topbar
        usuarioActivo={usuarioActivo}
        inventarioActivo={inventarioActivo}
        vistaActual={vistaActual}
        setVistaActual={setVistaActual}
        onCerrarSesion={handleCerrarSesion}
        onSalirInventario={handleSalirInventario}
        onSeleccionarSubmodulo={(sub) => setSubmoduloActivo(sub)}
      />

      <div className="flex-1">
        {!inventarioActivo && vistaActual === 'principal' && (
          <Principal
            usuarioActivo={usuarioActivo}
            inventarios={inventarios}
            onAbrirInventario={handleAbrirInventario}
            onEditarNombreInventario={handleEditarNombreInventario}
            onEliminarInventario={handleEliminarInventario}
            onIrLogin={() => setVistaActual('usuario')}
          />
        )}

        {!inventarioActivo && vistaActual === 'usuario' && (
          <Usuario onLoginExitoso={handleLoginExitoso} />
        )}

        {!inventarioActivo && vistaActual === 'logs' && (
          <LogsAcceso usuarioActivo={usuarioActivo} />
        )}

        {!inventarioActivo &&
          usuarioActivo &&
          vistaActual === 'nuevo-inventario' && (
            <NuevoInventario
              usuarioActivo={usuarioActivo}
              onCrearInventario={handleCrearInventario}
              onCancelar={() => setVistaActual('principal')}
            />
          )}

        {inventarioActivo && vistaActual === 'dashboard' && (
          <Dashboard
            inventarioActivo={inventarioActivo}
            usuarioActivo={usuarioActivo}
            submoduloActivo={submoduloActivo}
            setSubmoduloActivo={setSubmoduloActivo}
            onActualizarInventario={handleActualizarInventario}
          />
        )}

        {inventarioActivo && vistaActual === 'reportes' && (
          <Reportes inventarioActivo={inventarioActivo} />
        )}

        {inventarioActivo && vistaActual === 'estadistica' && (
          <Estadistica inventarioActivo={inventarioActivo} />
        )}
      </div>
    </div>
  );
}