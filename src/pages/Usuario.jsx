// [ETIQUETA: LIBRERÍAS REACT E ICONOS | useState, useEffect, iconos de lucide-react y API_URL]
import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  LogIn,
  ShieldAlert,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  RefreshCw,
  Mail
} from 'lucide-react';
import { API_URL } from '../configApi.js';

// [ETIQUETA: NORMALIZADOR BASE URL | Evita dobles barras // si API_URL termina en /]
const BASE_URL = String(API_URL || '').replace(/\/+$/, '');

// [ETIQUETA: EVALUADOR DE CONTRASEÑA | Clasifica la clave en Débil, Intermedio o Fuerte]
const evaluarFortalezaPassword = (clave) => {
  const texto = String(clave || '');
  let puntos = 0;

  if (texto.length >= 6) puntos += 1;
  if (texto.length >= 8) puntos += 1;
  if (/[A-Z]/.test(texto) && /[a-z]/.test(texto)) puntos += 1;
  if (/[0-9]/.test(texto)) puntos += 1;
  if (/[^A-Za-z0-9]/.test(texto)) puntos += 1;

  if (puntos <= 2) return 'Débil';
  if (puntos <= 4) return 'Intermedio';
  return 'Fuerte';
};

//  GENERADOR CAPTCHA 
const generarRetoCaptcha = () => {
  const numA = Math.floor(Math.random() * 9) + 1;
  const numB = Math.floor(Math.random() * 9) + 1;
  return {
    pregunta: `${numA} + ${numB} = ?`,
    respuesta: numA + numB
  };
};

// [ETIQUETA: VALIDADOR DE CORREO | Comprueba que el correo tenga formato válido]
const esCorreoValido = (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(valor || '').trim());

// [ETIQUETA: COMPONENTE USUARIO | Login (usuario + clave), Registro (nombre, usuario, correo, clave) y Recuperación]
export default function Usuario({ onLoginExitoso }) {
  const [modo, setModo] = useState('login'); // 'login' | 'registro' | 'recuperar'
  const [username, setUsername] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [rol, setRol] = useState('ADMIN');

  // Estados exclusivos para recuperar contraseña directo con correo
  const [correoRecuperacion, setCorreoRecuperacion] = useState('');
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [enviandoCorreo, setEnviandoCorreo] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState('');

  const [captcha, setCaptcha] = useState(() => generarRetoCaptcha());
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [segundosBloqueo, setSegundosBloqueo] = useState(0);

  useEffect(() => {
    if (segundosBloqueo <= 0) return;

    const temporizador = setInterval(() => {
      setSegundosBloqueo((prev) => {
        if (prev <= 1) {
          clearInterval(temporizador);
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(temporizador);
  }, [segundosBloqueo]);

  const refrescarCaptcha = () => {
    setCaptcha(generarRetoCaptcha());
    setCaptchaInput('');
  };

  const limpiarMensajes = () => {
    setError('');
    setMensaje('');
    setMostrarPassword(false);
  };

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    limpiarMensajes();
    if (nuevoModo === 'login') {
      refrescarCaptcha();
    }
    if (nuevoModo === 'recuperar') {
      setCodigoEnviado(false);
      setCodigoCorreo('');
      setNuevaPassword('');
    }
  };

  const fortalezaRegistro = evaluarFortalezaPassword(password);
  const fortalezaRecuperar = evaluarFortalezaPassword(nuevaPassword);

  // [ETIQUETA: ENVIAR CÓDIGO AL CORREO | Llama a POST /recuperar-password solo con el correo electrónico]
  const handleEnviarCodigoCorreo = async () => {
    setError('');
    setMensaje('');

    const correoLimpio = correoRecuperacion.trim().toLowerCase();
    if (!esCorreoValido(correoLimpio)) {
      setError('Ingrese un correo electrónico válido para enviar el código.');
      return;
    }

    setEnviandoCorreo(true);
    try {
      const resp = await fetch(`${BASE_URL}/recuperar-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoLimpio })
      });

      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setError(data.mensaje || 'No se pudo enviar el código al correo.');
        return;
      }

      setCodigoEnviado(true);
      setMensaje(
        data.mensaje || `Código enviado a ${correoLimpio}. Ingrese el código y su nueva contraseña.`
      );
    } catch (err) {
      setError('No se pudo conectar con el servidor Backend para enviar el correo.');
    } finally {
      setEnviandoCorreo(false);
    }
  };

  // [ETIQUETA: SUBMIT FORMULARIO | Ejecuta Registro, Recuperación directa por correo o Login]
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (modo === 'login' && segundosBloqueo > 0) return;

    setError('');
    setMensaje('');

    try {
      if (modo === 'registro') {
        const userLimpio = username.trim();
        const correoLimpio = correo.trim().toLowerCase();
        const nombreLimpio = nombreCompleto.trim();

        if (!userLimpio || !password.trim() || !nombreLimpio || !correoLimpio) {
          setError('Complete nombre completo, usuario, correo electrónico y contraseña.');
          return;
        }

        if (userLimpio.length < 3) {
          setError('El nombre de usuario debe tener al menos 3 caracteres.');
          return;
        }

        if (!esCorreoValido(correoLimpio)) {
          setError('Ingrese un correo electrónico válido.');
          return;
        }

        if (fortalezaRegistro === 'Débil') {
          setError(
            'La contraseña es Débil. Use al menos 6 caracteres combinando letras, números o mayúsculas/símbolos.'
          );
          return;
        }

        const resp = await fetch(`${BASE_URL}/registro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: userLimpio,
            correo: correoLimpio,
            password: password.trim(),
            nombreCompleto: nombreLimpio,
            rol
          })
        });

        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          setError(data.mensaje || 'No se pudo registrar el usuario.');
          return;
        }

        setMensaje('Usuario registrado con correo y contraseña. Ahora puede iniciar sesión.');
        setModo('login');
        setUsername('');
        setPassword('');
        setCorreo('');
        setNombreCompleto('');
        refrescarCaptcha();
      } else if (modo === 'recuperar') {
        const correoRecLimpio = correoRecuperacion.trim().toLowerCase();

        if (!codigoEnviado) {
          await handleEnviarCodigoCorreo();
          return;
        }

        if (!esCorreoValido(correoRecLimpio) || !codigoCorreo.trim() || !nuevaPassword.trim()) {
          setError('Ingrese el código recibido en su correo y la nueva contraseña.');
          return;
        }

        if (fortalezaRecuperar === 'Débil') {
          setError('La nueva contraseña es Débil. Elija una contraseña Intermedia o Fuerte.');
          return;
        }

        const resp = await fetch(`${BASE_URL}/restablecer-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            correo: correoRecLimpio,
            codigo: codigoCorreo.trim(),
            nuevaPassword: nuevaPassword.trim()
          })
        });

        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          setError(data.mensaje || 'Código incorrecto o expirado.');
          return;
        }

        setMensaje(data.mensaje || 'Contraseña actualizada correctamente. Ya puede iniciar sesión.');
        setModo('login');
        setPassword('');
        setNuevaPassword('');
        setCodigoCorreo('');
        setCodigoEnviado(false);
        setSegundosBloqueo(0);
        refrescarCaptcha();
      } else {
        if (!username.trim() || !password.trim()) {
          setError('Complete usuario y contraseña.');
          return;
        }

        if (String(captchaInput).trim() !== String(captcha.respuesta)) {
          setError('Verifique el CAPTCHA antes de ingresar.');
          refrescarCaptcha();
          return;
        }

        const resp = await fetch(`${BASE_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: username.trim(),
            password: password.trim(),
            captchaRespuesta: captchaInput.trim(),
            captchaEsperado: captcha.respuesta
          })
        });

        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          if (data.bloqueado && data.segundosRestantes) {
            setSegundosBloqueo(data.segundosRestantes);
          }
          setError(data.mensaje || 'Usuario o contraseña incorrectos.');
          refrescarCaptcha();
          return;
        }

        setSegundosBloqueo(0);
        if (typeof onLoginExitoso === 'function') {
          onLoginExitoso(data.usuario);
        }
      }
    } catch (err) {
      setError('No se pudo conectar con el servidor Backend. Verifique que esté encendido.');
    }
  };

  const bloqueadoActivo = modo === 'login' && segundosBloqueo > 0;

  return (
    <div className="max-w-md mx-auto mt-6 sm:mt-10 px-3 sm:px-4">
      <div className="bg-white border-2 border-[#0a192f] shadow-xl">
        <div className="grid grid-cols-2 bg-[#0a192f] text-white text-xs sm:text-sm font-bold">
          <button
            type="button"
            onClick={() => cambiarModo('login')}
            className={`py-3 flex items-center justify-center space-x-2 transition ${
              modo === 'login' ? 'bg-blue-700 text-white' : 'text-blue-200 hover:bg-[#112240]'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>INICIAR SESIÓN</span>
          </button>

          <button
            type="button"
            onClick={() => cambiarModo('registro')}
            className={`py-3 flex items-center justify-center space-x-2 transition ${
              modo === 'registro' ? 'bg-blue-700 text-white' : 'text-blue-200 hover:bg-[#112240]'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>REGISTRARSE</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-[#0a192f] border-b border-slate-200 pb-2">
            {modo === 'registro'
              ? 'Registro de Nuevo Usuario'
              : modo === 'recuperar'
              ? 'Recuperar Contraseña por Correo'
              : 'Acceso al Sistema'}
          </h2>

          {bloqueadoActivo && (
            <div className="bg-amber-50 border-l-4 border-amber-600 p-3 text-xs text-amber-900 flex items-center space-x-2 font-semibold">
              <Lock className="w-4 h-4 flex-shrink-0 text-amber-700" />
              <span>
                Acceso bloqueado temporalmente por 3 intentos fallidos. Intente de nuevo en{' '}
                {segundosBloqueo} segundo(s).
              </span>
            </div>
          )}

          {!bloqueadoActivo && error && (
            <div className="bg-red-50 border-l-4 border-red-600 p-3 text-xs text-red-800 flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mensaje && (
            <div className="bg-green-50 border-l-4 border-green-600 p-3 text-xs text-green-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{mensaje}</span>
            </div>
          )}

          {modo === 'registro' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                  Nombre Completo Registrado
                </label>
                <input
                  type="text"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Ej. Diego Moya"
                  required
                  className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="Ej. diego@correo.com"
                  required
                  className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                  Rol / Permisos en el Sistema
                </label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0a192f]"
                >
                  <option value="ADMIN">ADMIN (Control total, editar y dar de baja)</option>
                  <option value="OPERADOR">OPERADOR (Registro y consulta sin dar de baja)</option>
                </select>
              </div>
            </>
          )}

          {(modo === 'login' || modo === 'registro') && (
            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                Nombre de Usuario
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={modo === 'registro' ? 'Ej. diegomoya' : 'Ingrese su usuario'}
                disabled={bloqueadoActivo}
                required
                className="w-full border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f] disabled:bg-slate-100"
              />
            </div>
          )}

          {modo === 'recuperar' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                  Correo Electrónico
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={correoRecuperacion}
                    onChange={(e) => setCorreoRecuperacion(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    required
                    className="flex-1 border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0a192f]"
                  />
                  <button
                    type="button"
                    disabled={enviandoCorreo}
                    onClick={handleEnviarCodigoCorreo}
                    className="px-3 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white text-xs font-bold inline-flex items-center space-x-1 whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{enviandoCorreo ? 'Enviando...' : 'Enviar código'}</span>
                  </button>
                </div>
              </div>

              {codigoEnviado && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                      Código Recibido en su Correo
                    </label>
                    <input
                      type="text"
                      value={codigoCorreo}
                      onChange={(e) => setCodigoCorreo(e.target.value)}
                      placeholder="Ej. 482910"
                      required
                      className="w-full border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#0a192f]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                      Nueva Contraseña
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={mostrarPassword ? 'text' : 'password'}
                        value={nuevaPassword}
                        onChange={(e) => setNuevaPassword(e.target.value)}
                        placeholder="Escriba su nueva contraseña"
                        required
                        className="w-full border border-slate-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:border-[#0a192f]"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarPassword((prev) => !prev)}
                        title={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 text-slate-500 hover:text-[#0a192f] focus:outline-none"
                      >
                        {mostrarPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {nuevaPassword.length > 0 && (
                      <p
                        className={`mt-1.5 text-xs font-bold ${
                          fortalezaRecuperar === 'Fuerte'
                            ? 'text-green-700'
                            : fortalezaRecuperar === 'Intermedio'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        Seguridad de contraseña: {fortalezaRecuperar}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {modo !== 'recuperar' && (
            <div>
              <label className="block text-xs font-bold text-[#0a192f] uppercase mb-1">
                Contraseña
              </label>
              <div className="relative flex items-center">
                <input
                  type={mostrarPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={bloqueadoActivo}
                  required
                  className="w-full border border-slate-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:border-[#0a192f] disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((prev) => !prev)}
                  title={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 text-slate-500 hover:text-[#0a192f] focus:outline-none"
                >
                  {mostrarPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {modo === 'registro' && password.length > 0 && (
                <p
                  className={`mt-1.5 text-xs font-bold ${
                    fortalezaRegistro === 'Fuerte'
                      ? 'text-green-700'
                      : fortalezaRegistro === 'Intermedio'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  Seguridad de contraseña: {fortalezaRegistro}
                </p>
              )}
            </div>
          )}

          {modo === 'login' && (
            <div className="bg-slate-50 border border-slate-300 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#0a192f] uppercase">
                  CAPTCHA de Seguridad: <span className="text-blue-800">{captcha.pregunta}</span>
                </label>
                <button
                  type="button"
                  onClick={refrescarCaptcha}
                  disabled={bloqueadoActivo}
                  title="Generar nuevo CAPTCHA"
                  className="text-slate-600 hover:text-[#0a192f] p-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="number"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value)}
                placeholder="Escriba el resultado"
                disabled={bloqueadoActivo}
                required
                className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-[#0a192f]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={bloqueadoActivo || enviandoCorreo}
            className="w-full bg-[#0a192f] hover:bg-blue-900 disabled:bg-slate-400 text-white font-bold py-2.5 text-sm uppercase tracking-wider transition"
          >
            {modo === 'registro'
              ? 'Crear Cuenta Única'
              : modo === 'recuperar'
              ? codigoEnviado
                ? 'Restablecer Contraseña'
                : enviandoCorreo
                ? 'Enviando Código...'
                : 'Enviar Código al Correo'
              : bloqueadoActivo
              ? `Bloqueado (${segundosBloqueo}s)`
              : 'Ingresar al Sistema'}
          </button>

          {modo === 'login' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => cambiarModo('recuperar')}
                className="text-xs font-bold text-blue-800 hover:underline inline-flex items-center space-x-1"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>¿Olvidó su contraseña? Recuperar aquí</span>
              </button>
            </div>
          )}

          {modo === 'recuperar' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => cambiarModo('login')}
                className="text-xs font-bold text-slate-600 hover:text-[#0a192f]"
              >
                Volver a Iniciar Sesión
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}