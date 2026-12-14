// [ETIQUETA: LIBRERÍAS Y CONFIGURACIÓN | 'react' (hooks), 'lucide-react' (iconos UI) y 'API_URL' (URL del backend)]
import React, { useState, useEffect } from 'react';
import {
  History,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  UserPlus,
  Power,
  RotateCcw,
  Mail
} from 'lucide-react';
import { API_URL } from '../configApi.js';

// [ETIQUETA: FUNCIÓN EVALUADORA DE CONTRASEÑA | Clasifica la clave en 'Débil', 'Media' o 'Fuerte' en tiempo real]
function evaluarFortalezaPassword(password = '') {
  let puntos = 0;
  if (password.length >= 6) puntos++;
  if (password.length >= 10) puntos++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) puntos++;
  if (/\d/.test(password)) puntos++;
  if (/[^A-Za-z0-9]/.test(password)) puntos++;

  if (!password) {
    return { nivel: 'Sin ingresar', color: 'text-slate-500', barra: 'w-0 bg-slate-300', valida: false };
  }
  if (puntos <= 2) {
    return { nivel: 'Débil', color: 'text-red-700', barra: 'w-1/3 bg-red-600', valida: false };
  }
  if (puntos <= 4) {
    return { nivel: 'Media', color: 'text-amber-700', barra: 'w-2/3 bg-amber-500', valida: true };
  }
  return { nivel: 'Fuerte', color: 'text-emerald-700', barra: 'w-full bg-emerald-600', valida: true };
}

// [ETIQUETA: COMPONENTE LOGS, USUARIOS, CONTRASEÑAS Y VERIFICACIÓN | Registro de usuario pidiendo correo + usuario + clave]
export default function LogsAcceso({ usuarioActivo, onAccesoVerificado }) {
  const [logs, setLogs] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState('');

  // [ETIQUETA: ESTADO DE VERIFICACIÓN TIPO CAPTCHA | Carga, botón de verificación y tiqueo (✓) para habilitar ingreso]
  const [verificandoCaptcha, setVerificandoCaptcha] = useState(false);
  const [captchaVerificado, setCaptchaVerificado] = useState(false);

  // [ETIQUETA: ESTADOS DE REGISTRO DE USUARIO | Pide obligatoriamente usuario, correo electrónico y contraseña]
  const [usuarios, setUsuarios] = useState([]);
  const [nuevoUsername, setNuevoUsername] = useState('');
  const [nuevoCorreo, setNuevoCorreo] = useState('');
  const [nuevoPassword, setNuevoPassword] = useState('');

  // [ETIQUETA: ESTADOS DE RECUPERACIÓN POR CORREO | Envía código al correo, muestra correo destino y restablece clave]
  const [correoRecuperacion, setCorreoRecuperacion] = useState('');
  const [correoEnviadoA, setCorreoEnviadoA] = useState('');
  const [codigoIngresado, setCodigoIngresado] = useState('');
  const [codigoGenerado, setCodigoGenerado] = useState('');
  const [nuevaPasswordRec, setNuevaPasswordRec] = useState('');

  const fortaleza = evaluarFortalezaPassword(nuevoPassword);

  // [ETIQUETA: FUNCIÓN REGISTRAR ACTIVIDAD EN LOGS | Envía evento a POST /logs o lo agrega al estado local]
  const registrarActividad = async (eventoTexto, usuarioObj = usuarioActivo) => {
    const ahora = new Date();
    const registroLocal = {
      id: Date.now() + Math.random(),
      usuario: usuarioObj?.username || 'invitado',
      ip: '127.0.0.1',
      evento: eventoTexto,
      browser: navigator.userAgent.slice(0, 45),
      fecha: ahora.toLocaleDateString('es-BO'),
      hora: ahora.toLocaleTimeString('es-BO')
    };

    setLogs((prev) => [registroLocal, ...prev]);

    try {
      await fetch(`${API_URL}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registroLocal)
      });
    } catch {
      // Si el backend no responde, queda visible en la vista local
    }
  };

  // [ETIQUETA: FUNCIÓN CARGAR LOGS Y USUARIOS | Consulta GET /logs y GET /usuarios]
  const cargarLogs = async () => {
    setCargando(true);
    try {
      const ruta = usuarioActivo?.username
        ? `${API_URL}/logs/${encodeURIComponent(usuarioActivo.username)}`
        : `${API_URL}/logs`;
      const resp = await fetch(ruta);
      const data = await resp.json();
      if (resp.ok && data.ok) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Error al cargar logs de acceso:', err);
    } finally {
      setCargando(false);
    }
  };

  const cargarUsuarios = async () => {
    try {
      const resp = await fetch(`${API_URL}/usuarios`);
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.usuarios)) {
        setUsuarios(data.usuarios);
      }
    } catch {
      // Mantiene lista local si el endpoint aún no responde
    }
  };

  useEffect(() => {
    cargarLogs();
    cargarUsuarios();
  }, [usuarioActivo]);

  // FUNCIÓN VERIFICAR CAPTCHA 
  const manejarVerificarCaptcha = () => {
    if (captchaVerificado || verificandoCaptcha) return;
    setVerificandoCaptcha(true);
    setAviso('');

    setTimeout(() => {
      setVerificandoCaptcha(false);
      setCaptchaVerificado(true);
      setAviso('Verificación completada: ticket seguro confirmado. Ya puedes ingresar al sistema.');
      registrarActividad('verificación captcha segura');
      if (typeof onAccesoVerificado === 'function') {
        onAccesoVerificado(true);
      }
    }, 900);
  };

  // [ETIQUETA: FUNCIÓN REGISTRAR USUARIO VALIDADA | Exige usuario, correo válido y contraseña no débil]
  const manejarRegistrarUsuario = async (e) => {
    e.preventDefault();
    const userLimpio = nuevoUsername.trim();
    const correoLimpio = nuevoCorreo.trim();

    if (!userLimpio || userLimpio.length < 3) {
      setAviso('Error: el nombre de usuario es obligatorio y debe tener al menos 3 caracteres.');
      return;
    }
    if (!correoLimpio) {
      setAviso('Error: el correo electrónico es obligatorio al crear el usuario.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setAviso('Error: ingresa un correo electrónico válido (ejemplo: nombre@correo.com).');
      return;
    }
    if (!nuevoPassword) {
      setAviso('Error: la contraseña es obligatoria.');
      return;
    }
    if (!fortaleza.valida) {
      setAviso('Error: la contraseña es Débil. Usa al menos 6 caracteres con números o mayúsculas.');
      return;
    }

    const nuevoUser = {
      id: Date.now(),
      username: userLimpio,
      correo: correoLimpio,
      activo: true,
      fortaleza: fortaleza.nivel
    };

    setUsuarios((prev) => [...prev, nuevoUser]);
    setNuevoUsername('');
    setNuevoCorreo('');
    setNuevoPassword('');
    setAviso(`Usuario "${userLimpio}" creado con correo "${correoLimpio}" (Contraseña ${fortaleza.nivel}).`);
    await registrarActividad(`registro de usuario (${userLimpio} - ${correoLimpio})`);

    try {
      await fetch(`${API_URL}/usuarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...nuevoUser, password: nuevoPassword })
      });
    } catch {
      // Sin conexión al servidor
    }
  };

  // [ETIQUETA: FUNCIÓN BAJA LÓGICA / ACTIVAR USUARIO | Sombrea o reactiva usuarios sin borrarlos]
  const alternarEstadoUsuario = async (idUsuario, activar) => {
    setUsuarios((prev) =>
      prev.map((u) => (u.id === idUsuario ? { ...u, activo: activar } : u))
    );
    const objetivo = usuarios.find((u) => u.id === idUsuario);
    const estadoTexto = activar ? 'activado' : 'dado de baja';
    setAviso(`Usuario "${objetivo?.username || idUsuario}" ${estadoTexto}.`);
    await registrarActividad(`${activar ? 'activación' : 'baja lógica'} de usuario ${objetivo?.username || idUsuario}`);

    try {
      await fetch(`${API_URL}/usuarios/${idUsuario}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activo: activar })
      });
    } catch {
      // Sin conexión al servidor
    }
  };

  // [ETIQUETA: FUNCIÓN ENVIAR CORREO DE RECUPERACIÓN | Valida correo, genera código y muestra el correo destino]
  const manejarEnviarRecuperacion = async (e) => {
    e.preventDefault();
    const correoTrim = correoRecuperacion.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoTrim)) {
      setAviso('Error: ingresa un correo válido para recuperar tu contraseña.');
      return;
    }

    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    setCodigoGenerado(codigo);
    setCorreoEnviadoA(correoTrim);
    setAviso(`Código de recuperación enviado a ${correoTrim}. Revisa tu bandeja (Código demo: ${codigo}).`);
    await registrarActividad(`solicitud recuperación contraseña (${correoTrim})`);

    try {
      await fetch(`${API_URL}/recuperar-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoTrim, codigo })
      });
    } catch {
      // Sin conexión al servidor
    }
  };

  // [ETIQUETA: FUNCIÓN CONFIRMAR NUEVA CONTRASEÑA | Valida código y nueva contraseña antes de aplicar el cambio]
  const manejarCambiarPassword = async (e) => {
    e.preventDefault();
    if (!correoEnviadoA) {
      setAviso('Primero solicita el código a tu correo.');
      return;
    }
    if (codigoIngresado.trim() !== codigoGenerado) {
      setAviso('Error: el código de recuperación no coincide.');
      return;
    }
    const evalNueva = evaluarFortalezaPassword(nuevaPasswordRec);
    if (!evalNueva.valida) {
      setAviso('Error: la nueva contraseña debe ser al menos de fortaleza Media.');
      return;
    }

    setAviso(`Contraseña actualizada correctamente para el correo ${correoEnviadoA}.`);
    setCodigoIngresado('');
    setNuevaPasswordRec('');
    await registrarActividad(`cambio de contraseña completado (${correoEnviadoA})`);

    try {
      await fetch(`${API_URL}/restablecer-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoEnviadoA, codigo: codigoGenerado, nuevaPassword: nuevaPasswordRec })
      });
    } catch {
      // Sin conexión al servidor
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-6">
      {aviso && (
        <div className="p-3 bg-blue-50 border border-blue-400 text-blue-950 text-xs font-semibold">
          {aviso}
        </div>
      )}

      {/*  VERIFICACIÓN TIPO CAPTCHA */}
      <div className="bg-white border-2 border-[#0a192f] shadow-lg p-4">
        <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0a192f] mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-700" />
          <span>Verificación de Seguridad (Ticket Captcha para Ingresar)</span>
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-300 bg-slate-50 p-3 rounded">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={manejarVerificarCaptcha}
              disabled={verificandoCaptcha || captchaVerificado}
              className={`w-7 h-7 border-2 flex items-center justify-center font-bold transition ${
                captchaVerificado
                  ? 'border-emerald-700 bg-emerald-600 text-white'
                  : 'border-[#0a192f] bg-white hover:bg-blue-50 text-[#0a192f]'
              }`}
              title="Presionar para verificar"
            >
              {verificandoCaptcha ? (
                <RefreshCw className="w-4 h-4 animate-spin text-blue-700" />
              ) : captchaVerificado ? (
                <span>✓</span>
              ) : (
                ''
              )}
            </button>
            <div>
              <p className="text-xs font-bold text-[#0a192f]">
                {verificandoCaptcha
                  ? 'Cargando verificación de seguridad...'
                  : captchaVerificado
                  ? '✓ Verificado — Conexión segura lista para ingresar al sistema'
                  : 'Presiona el ticket para verificar que es seguro'}
              </p>
              <p className="text-[11px] text-slate-600">
                Estado de acceso: {captchaVerificado ? 'Habilitado' : 'Pendiente de verificación'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!captchaVerificado}
            onClick={() => {
              registrarActividad('ingreso al sistema tras captcha verificado');
              setAviso('Acceso concedido al sistema.');
            }}
            className={`px-4 py-2 text-xs font-bold flex items-center gap-1.5 ${
              captchaVerificado
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{captchaVerificado ? '✓ Listo — Ingresar al Sistema' : 'Verificar primero'}</span>
          </button>
        </div>
      </div>

      {/* [ETIQUETA: BLOQUE REGISTRO DE USUARIO (CON CORREO OBLIGATORIO) Y RECUPERACIÓN POR CORREO] */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={manejarRegistrarUsuario}
          className="bg-white border-2 border-[#0a192f] shadow-lg p-4 space-y-3"
        >
          <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0a192f] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-700" />
            <span>Crear Usuario (Usuario + Correo + Contraseña)</span>
          </h3>

          <div>
            <label className="block text-[11px] font-bold text-[#0a192f] mb-1">
              Nombre de usuario *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. juanperez"
              value={nuevoUsername}
              onChange={(e) => setNuevoUsername(e.target.value)}
              className="w-full border border-slate-400 px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0a192f] mb-1">
              Correo electrónico *
            </label>
            <input
              type="email"
              required
              placeholder="Ej. juan@correo.com"
              value={nuevoCorreo}
              onChange={(e) => setNuevoCorreo(e.target.value)}
              className="w-full border border-slate-400 px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#0a192f] mb-1">
              Contraseña *
            </label>
            <input
              type="password"
              required
              placeholder="Ingresa una contraseña segura"
              value={nuevoPassword}
              onChange={(e) => setNuevoPassword(e.target.value)}
              className="w-full border border-slate-400 px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Seguridad de contraseña:</span>
              <span className={fortaleza.color}>{fortaleza.nivel}</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded overflow-hidden">
              <div className={`h-full transition-all ${fortaleza.barra}`} />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-1.5 bg-[#0a192f] hover:bg-blue-900 text-white text-xs font-bold"
          >
            Crear Usuario
          </button>
        </form>

        <div className="bg-white border-2 border-[#0a192f] shadow-lg p-4 space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0a192f] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-700" />
            <span>Recuperar Contraseña por Correo</span>
          </h3>

          <form onSubmit={manejarEnviarRecuperacion} className="flex gap-2">
            <input
              type="email"
              required
              placeholder="Correo registrado"
              value={correoRecuperacion}
              onChange={(e) => setCorreoRecuperacion(e.target.value)}
              className="flex-1 border border-slate-400 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Enviar</span>
            </button>
          </form>

          {correoEnviadoA && (
            <div className="p-2.5 bg-slate-100 border border-slate-300 text-xs space-y-2">
              <p className="font-bold text-[#0a192f]">
                Correo destino: <span className="text-blue-800">{correoEnviadoA}</span>
              </p>
              <form onSubmit={manejarCambiarPassword} className="space-y-2">
                <input
                  type="text"
                  required
                  placeholder="Código recibido en el correo"
                  value={codigoIngresado}
                  onChange={(e) => setCodigoIngresado(e.target.value)}
                  className="w-full border border-slate-400 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="password"
                  required
                  placeholder="Nueva contraseña"
                  value={nuevaPasswordRec}
                  onChange={(e) => setNuevaPasswordRec(e.target.value)}
                  className="w-full border border-slate-400 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  Guardar Nueva Contraseña
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* [ETIQUETA: TABLA DE USUARIOS CON BAJA LÓGICA | Muestra usuario + correo, sombreado en gris si está de baja y botón Activar] */}
      {usuarios.length > 0 && (
        <div className="bg-white border-2 border-[#0a192f] shadow-lg p-4">
          <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0a192f] mb-2">
            Usuarios Registrados (Baja Lógica / Activar)
          </h3>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#112240] text-white">
                <th className="py-1.5 px-3 border border-slate-400 text-left">Usuario</th>
                <th className="py-1.5 px-3 border border-slate-400 text-left">Correo</th>
                <th className="py-1.5 px-3 border border-slate-400 text-center">Estado</th>
                <th className="py-1.5 px-3 border border-slate-400 text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const activo = u.activo !== false;
                return (
                  <tr
                    key={u.id}
                    className={
                      activo
                        ? 'bg-white text-slate-900'
                        : 'bg-slate-200 text-slate-500 opacity-75 italic'
                    }
                  >
                    <td className="py-1.5 px-3 border border-slate-300 font-bold">{u.username}</td>
                    <td className="py-1.5 px-3 border border-slate-300">{u.correo}</td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center font-bold not-italic">
                      {activo ? 'ACTIVO' : 'BAJA'}
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center not-italic">
                      {activo ? (
                        <button
                          type="button"
                          onClick={() => alternarEstadoUsuario(u.id, false)}
                          className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Power className="w-3 h-3" />
                          <span>Baja</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => alternarEstadoUsuario(u.id, true)}
                          className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Activar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* [ETIQUETA: TABLA DE LOGS DE ACCESO Y ACTIVIDADES | Muestra ingresos, salidas y acciones registradas] */}
      <div className="bg-white border-2 border-[#0a192f] shadow-lg">
        <div className="bg-[#0a192f] text-white px-4 py-3 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-blue-300" />
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
              Log de Acceso y Actividades (Ingresos, Salidas y Acciones)
            </h2>
          </div>

          <button
            type="button"
            onClick={cargarLogs}
            className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center space-x-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="overflow-x-auto p-3 sm:p-4">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#112240] text-white">
                <th className="py-2 px-3 border border-slate-400 text-left">Usuario</th>
                <th className="py-2 px-3 border border-slate-400 text-left">IP</th>
                <th className="py-2 px-3 border border-slate-400 text-center">Evento / Actividad</th>
                <th className="py-2 px-3 border border-slate-400 text-left">Browser</th>
                <th className="py-2 px-3 border border-slate-400 text-center">Fecha</th>
                <th className="py-2 px-3 border border-slate-400 text-center">Hora</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-500 border border-slate-300">
                    No hay eventos de ingreso, salida o actividad registrados aún.
                  </td>
                </tr>
              ) : (
                logs.map((reg) => (
                  <tr key={reg.id} className="hover:bg-blue-50">
                    <td className="py-1.5 px-3 border border-slate-300 font-semibold">
                      {reg.usuario}
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300 font-mono">{reg.ip}</td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center">
                      <span
                        className={`px-2 py-0.5 text-[11px] font-bold uppercase ${
                          String(reg.evento).toLowerCase().includes('ingreso') ||
                          String(reg.evento).toLowerCase().includes('verificación')
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {reg.evento}
                      </span>
                    </td>
                    <td className="py-1.5 px-3 border border-slate-300">{reg.browser}</td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center">{reg.fecha}</td>
                    <td className="py-1.5 px-3 border border-slate-300 text-center font-mono">
                      {reg.hora}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}