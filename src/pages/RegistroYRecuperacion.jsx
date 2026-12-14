// [ETIQUETA: LIBRERÍAS Y API | 'react' (hooks), 'lucide-react' (iconos) y 'API_URL' (conexión al backend)]
import React, { useState } from 'react';
import {
  UserPlus,
  Mail,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';
import { API_URL } from '../configApi.js';

// [ETIQUETA: FUNCIÓN EVALUAR CONTRASEÑA | Calcula si es Débil, Media o Fuerte mientras escribes]
function evaluarPassword(pass = '') {
  let score = 0;
  if (pass.length >= 6) score++;
  if (pass.length >= 10) score++;
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
  if (/\d/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  if (!pass) return { texto: 'Sin ingresar', color: 'text-slate-500', barra: 'w-0 bg-slate-300', ok: false };
  if (score <= 2) return { texto: 'Débil', color: 'text-red-700', barra: 'w-1/3 bg-red-600', ok: false };
  if (score <= 4) return { texto: 'Media', color: 'text-amber-700', barra: 'w-2/3 bg-amber-500', ok: true };
  return { texto: 'Fuerte', color: 'text-emerald-700', barra: 'w-full bg-emerald-600', ok: true };
}

// [ETIQUETA: COMPONENTE REGISTRO Y RECUPERACIÓN | Alterna entre 'registro' (con correo obligatorio) y 'recuperar' (código por correo)]
export default function RegistroYRecuperacion({ onUsuarioCreado }) {
  const [vista, setVista] = useState('registro'); // 'registro' | 'recuperar'

  // Estados de Registro (Usuario + Correo + Contraseña)
  const [username, setUsername] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  // Estados de Recuperación por Correo ("Olvidé mi contraseña")
  const [correoRec, setCorreoRec] = useState('');
  const [correoConfirmado, setCorreoConfirmado] = useState('');
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [pasoRecuperacion, setPasoRecuperacion] = useState('pedir_correo'); // 'pedir_correo' | 'ingresar_codigo'

  const [mensaje, setMensaje] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fuerzaPass = evaluarPassword(password);
  const fuerzaNuevaPass = evaluarPassword(nuevaPassword);

  const limpiarMensajes = () => {
    setMensaje('');
    setErrorMsg('');
  };

  // [ETIQUETA: FUNCIÓN REGISTRAR USUARIO | Valida usuario, correo y contraseña y envía POST /usuarios]
  const handleRegistrar = async (e) => {
    e.preventDefault();
    limpiarMensajes();

    const u = username.trim();
    const c = correo.trim();

    if (u.length < 3) {
      setErrorMsg('El nombre de usuario debe tener al menos 3 caracteres.');
      return;
    }
    if (!c || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) {
      setErrorMsg('Debes introducir un correo electrónico válido para registrar el usuario.');
      return;
    }
    if (!fuerzaPass.ok) {
      setErrorMsg('La contraseña es muy débil. Usa al menos 6 caracteres con números o mayúsculas.');
      return;
    }

    setCargando(true);
    try {
      const resp = await fetch(`${API_URL}/usuarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: u,
          correo: c,
          password
        })
      });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        setErrorMsg(data.mensaje || 'No se pudo registrar el usuario.');
      } else {
        setMensaje(`Usuario "${u}" registrado con el correo "${c}".`);
        setUsername('');
        setCorreo('');
        setPassword('');
        if (typeof onUsuarioCreado === 'function') {
          onUsuarioCreado(data.usuario);
        }
      }
    } catch {
      setErrorMsg('Error de conexión con el servidor. Verifica que el backend esté encendido.');
    } finally {
      setCargando(false);
    }
  };

  // [ETIQUETA: FUNCIÓN ENVIAR CÓDIGO AL CORREO | Llama a POST /recuperar-password y muestra el correo destino]
  const handleEnviarCodigoCorreo = async (e) => {
    e.preventDefault();
    limpiarMensajes();

    const c = correoRec.trim();
    if (!c || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }

    setCargando(true);
    try {
      const resp = await fetch(`${API_URL}/recuperar-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: c })
      });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        setErrorMsg(data.mensaje || 'No se pudo enviar el código al correo.');
      } else {
        setCorreoConfirmado(c);
        setPasoRecuperacion('ingresar_codigo');
        setMensaje(`Se envió un código de recuperación al correo: ${c}`);
      }
    } catch {
      setErrorMsg('Error al conectar con el servidor para enviar el correo.');
    } finally {
      setCargando(false);
    }
  };

  // [ETIQUETA: FUNCIÓN RESTABLECER CONTRASEÑA | Envía correo + código + nueva contraseña a POST /restablecer-password]
  const handleRestablecerPassword = async (e) => {
    e.preventDefault();
    limpiarMensajes();

    if (!codigoCorreo.trim()) {
      setErrorMsg('Ingresa el código que llegó a tu correo.');
      return;
    }
    if (!fuerzaNuevaPass.ok) {
      setErrorMsg('La nueva contraseña debe ser de fortaleza Media o Fuerte.');
      return;
    }

    setCargando(true);
    try {
      const resp = await fetch(`${API_URL}/restablecer-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correo: correoConfirmado,
          codigo: codigoCorreo.trim(),
          nuevaPassword
        })
      });
      const data = await resp.json();

      if (!resp.ok || !data.ok) {
        setErrorMsg(data.mensaje || 'Código incorrecto o expirado.');
      } else {
        setMensaje(`Contraseña actualizada correctamente para ${correoConfirmado}. Ya puedes iniciar sesión.`);
        setCodigoCorreo('');
        setNuevaPassword('');
        setPasoRecuperacion('pedir_correo');
      }
    } catch {
      setErrorMsg('Error al actualizar la contraseña.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-6 bg-white border-2 border-[#0a192f] shadow-lg">
      <div className="bg-[#0a192f] text-white px-4 py-3 flex items-center justify-between">
        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2">
          {vista === 'registro' ? (
            <>
              <UserPlus className="w-4 h-4 text-blue-300" />
              <span>Registrar Usuario</span>
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4 text-blue-300" />
              <span>Recuperar Contraseña</span>
            </>
          )}
        </h2>

        {vista === 'recuperar' && (
          <button
            type="button"
            onClick={() => {
              limpiarMensajes();
              setVista('registro');
            }}
            className="text-xs text-blue-200 hover:text-white flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {mensaje && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-400 text-emerald-900 text-xs font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>{mensaje}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 bg-red-50 border border-red-400 text-red-900 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {vista === 'registro' ? (
          <form onSubmit={handleRegistrar} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#0a192f] mb-1">
                Nombre de usuario *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. usuario123"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border border-slate-400 px-3 py-1.5 text-xs"
              />
            </div>

            {/* [ETIQUETA: CAMPO CORREO ELECTRÓNICO OBLIGATORIO | Permite introducir el correo al registrar usuario] */}
            <div>
              <label className="block text-xs font-bold text-[#0a192f] mb-1">
                Correo electrónico *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="Ej. correo@ejemplo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  className="w-full border border-slate-400 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0a192f] mb-1">
                Contraseña *
              </label>
              <input
                type="password"
                required
                placeholder="Escribe tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-400 px-3 py-1.5 text-xs"
              />

              <div className="mt-1.5">
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span>Seguridad:</span>
                  <span className={fuerzaPass.color}>{fuerzaPass.texto}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded overflow-hidden">
                  <div className={`h-full transition-all ${fuerzaPass.barra}`} />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-2 bg-[#0a192f] hover:bg-blue-900 text-white text-xs font-bold"
            >
              {cargando ? 'Registrando...' : 'Registrar Usuario'}
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  limpiarMensajes();
                  setCorreoRec(correo);
                  setVista('recuperar');
                }}
                className="text-xs font-bold text-blue-700 hover:underline"
              >
                ¿Olvidaste tu contraseña? Recuperar por correo
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {pasoRecuperacion === 'pedir_correo' ? (
              <form onSubmit={handleEnviarCodigoCorreo} className="space-y-3">
                <p className="text-xs text-slate-600">
                  Introduce tu correo registrado y te enviaremos un código de recuperación.
                </p>
                <div>
                  <label className="block text-xs font-bold text-[#0a192f] mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="correo@ejemplo.com"
                    value={correoRec}
                    onChange={(e) => setCorreoRec(e.target.value)}
                    className="w-full border border-slate-400 px-3 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={cargando}
                  className="w-full py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-4 h-4" />
                  <span>{cargando ? 'Enviando código...' : 'Enviar código al correo'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleRestablecerPassword} className="space-y-3">
                <div className="p-2 bg-blue-50 border border-blue-200 text-xs text-blue-950">
                  Código enviado a: <b>{correoConfirmado}</b>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0a192f] mb-1">
                    Código recibido en el correo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. 482910"
                    value={codigoCorreo}
                    onChange={(e) => setCodigoCorreo(e.target.value)}
                    className="w-full border border-slate-400 px-3 py-1.5 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0a192f] mb-1">
                    Nueva contraseña *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Ingresa tu nueva contraseña"
                    value={nuevaPassword}
                    onChange={(e) => setNuevaPassword(e.target.value)}
                    className="w-full border border-slate-400 px-3 py-1.5 text-xs"
                  />
                  <div className="mt-1 flex justify-between text-[11px] font-bold">
                    <span>Seguridad nueva clave:</span>
                    <span className={fuerzaNuevaPass.color}>{fuerzaNuevaPass.texto}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={cargando}
                  className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  {cargando ? 'Guardando...' : 'Cambiar Contraseña'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}