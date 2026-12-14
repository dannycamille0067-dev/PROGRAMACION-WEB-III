// [ETIQUETA: CONTROLADOR DE USUARIOS Y LOGIN | Maneja usuarios, 3 intentos y bloqueo temporal por segundos con Sequelize o memoria]
import { QueryTypes } from 'sequelize';

const usuariosMemoria = [];
const logsActividad = [];
const intentosLogin = new Map();

const MAX_INTENTOS = 3;
const TIEMPO_BLOQUEO_SEG = 30; // Segundos que tarda en volver a habilitarse tras 3 fallos

let bdConexion = null;
try {
  const moduloBd = await import('../bd.js');
  bdConexion = moduloBd.bd || moduloBd.sequelize || moduloBd.default || null;
} catch {
  bdConexion = null;
}

function registrarEventoUsuario(usuario, evento) {
  const ahora = new Date();
  logsActividad.unshift({
    id: Date.now() + Math.random(),
    usuario: usuario || 'sistema',
    ip: '127.0.0.1',
    evento,
    fecha: ahora.toLocaleDateString('es-BO'),
    hora: ahora.toLocaleTimeString('es-BO')
  });
}

async function buscarUsuarioPorUsername(username) {
  const userLimpio = String(username || '').trim();
  if (bdConexion && typeof bdConexion.query === 'function') {
    const filas = await bdConexion.query(
      'SELECT id, username, correo, password, nombre_completo AS nombreCompleto, rol, activo FROM usuarios WHERE LOWER(username) = LOWER(:username) LIMIT 1',
      {
        replacements: { username: userLimpio },
        type: QueryTypes.SELECT
      }
    );
    return Array.isArray(filas) && filas.length > 0 ? filas[0] : null;
  }

  return (
    usuariosMemoria.find((u) => String(u.username || '').toLowerCase() === userLimpio.toLowerCase()) ||
    null
  );
}

export async function iniciarSesion(req, res) {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Complete usuario y contraseña.'
      });
    }

    const userKey = username.toLowerCase();
    const ahora = Date.now();
    const estadoIntento = intentosLogin.get(userKey) || { fallos: 0, bloqueadoHasta: 0 };

    if (estadoIntento.bloqueadoHasta > ahora) {
      const segundosRestantes = Math.ceil((estadoIntento.bloqueadoHasta - ahora) / 1000);
      return res.status(429).json({
        ok: false,
        bloqueado: true,
        segundosRestantes,
        mensaje: `Acceso bloqueado temporalmente por ${MAX_INTENTOS} intentos fallidos. Espere ${segundosRestantes}s.`
      });
    }

    const usuarioEncontrado = await buscarUsuarioPorUsername(username);
    const estaActivo =
      usuarioEncontrado &&
      usuarioEncontrado.activo !== false &&
      usuarioEncontrado.activo !== 0;

    const claveValida =
      Boolean(usuarioEncontrado) &&
      estaActivo &&
      String(usuarioEncontrado.password || '') === password;

    if (!claveValida) {
      const nuevosFallos = estadoIntento.fallos + 1;
      registrarEventoUsuario(username, `intento fallido de login (${nuevosFallos}/${MAX_INTENTOS})`);

      if (nuevosFallos >= MAX_INTENTOS) {
        const bloqueadoHasta = ahora + TIEMPO_BLOQUEO_SEG * 1000;
        intentosLogin.set(userKey, { fallos: 0, bloqueadoHasta });
        registrarEventoUsuario(
          username,
          `bloqueo temporal por ${MAX_INTENTOS} fallos (${TIEMPO_BLOQUEO_SEG}s)`
        );

        return res.status(429).json({
          ok: false,
          bloqueado: true,
          segundosRestantes: TIEMPO_BLOQUEO_SEG,
          mensaje: `Acceso bloqueado temporalmente por ${MAX_INTENTOS} intentos fallidos.`
        });
      }

      intentosLogin.set(userKey, { fallos: nuevosFallos, bloqueadoHasta: 0 });
      const restantesAntesBloqueo = MAX_INTENTOS - nuevosFallos;

      return res.status(401).json({
        ok: false,
        bloqueado: false,
        mensaje:
          usuarioEncontrado && !estaActivo
            ? 'El usuario está dado de baja.'
            : `Usuario o contraseña incorrectos. Le quedan ${restantesAntesBloqueo} intento(s).`
      });
    }

    intentosLogin.delete(userKey);
    registrarEventoUsuario(usuarioEncontrado.username, 'ingreso al sistema');

    return res.json({
      ok: true,
      mensaje: 'Inicio de sesión exitoso.',
      usuario: {
        id: usuarioEncontrado.id,
        username: usuarioEncontrado.username,
        correo: usuarioEncontrado.correo,
        nombreCompleto: usuarioEncontrado.nombreCompleto || usuarioEncontrado.username,
        rol: usuarioEncontrado.rol || 'ADMIN',
        activo: true
      }
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al verificar credenciales.'
    });
  }
}

export async function listarUsuarios(req, res) {
  try {
    if (bdConexion && typeof bdConexion.query === 'function') {
      const filas = await bdConexion.query(
        'SELECT id, username, correo, nombre_completo AS nombreCompleto, rol, activo, createdAt FROM usuarios ORDER BY id DESC',
        { type: QueryTypes.SELECT }
      );
      return res.json({ ok: true, usuarios: filas, logs: logsActividad });
    }
    return res.json({
      ok: true,
      usuarios: usuariosMemoria.map(({ password, ...rest }) => rest),
      logs: logsActividad
    });
  } catch (error) {
    console.error('Error al listar usuarios:', error);
    return res.status(500).json({ ok: false, mensaje: 'Error al obtener usuarios.' });
  }
}

export async function crearUsuario(req, res) {
  try {
    const username = String(req.body.username || '').trim();
    const correo = String(req.body.correo || '').trim().toLowerCase();
    const nombreCompleto = String(
      req.body.nombreCompleto || req.body.nombre_completo || username
    ).trim();
    const password = String(req.body.password || '');
    const rol = String(req.body.rol || 'ADMIN').trim().toUpperCase();

    if (username.length < 3) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El nombre de usuario es obligatorio y debe tener al menos 3 caracteres.'
      });
    }

    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El correo electrónico es obligatorio y debe ser válido.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La contraseña es obligatoria y debe tener al menos 6 caracteres.'
      });
    }

    if (bdConexion && typeof bdConexion.query === 'function') {
      const existentes = await bdConexion.query(
        'SELECT id, username, correo FROM usuarios WHERE LOWER(username) = LOWER(:username) OR LOWER(correo) = :correo',
        {
          replacements: { username, correo },
          type: QueryTypes.SELECT
        }
      );

      if (existentes.length > 0) {
        const mismoCorreo = existentes.some((u) => String(u.correo || '').toLowerCase() === correo);
        return res.status(409).json({
          ok: false,
          mensaje: mismoCorreo
            ? 'Ese correo electrónico ya está registrado. Use otro.'
            : 'Ese nombre de usuario ya está registrado. Elija otro.'
        });
      }

      const [insertId] = await bdConexion.query(
        'INSERT INTO usuarios (username, correo, password, nombre_completo, rol, activo) VALUES (:username, :correo, :password, :nombreCompleto, :rol, 1)',
        {
          replacements: { username, correo, password, nombreCompleto, rol },
          type: QueryTypes.INSERT
        }
      );

      registrarEventoUsuario(username, `registro de usuario (${correo})`);

      return res.status(201).json({
        ok: true,
        mensaje: 'Usuario registrado correctamente.',
        usuario: {
          id: insertId,
          username,
          correo,
          nombreCompleto,
          rol,
          activo: true
        }
      });
    }

    const duplicado = usuariosMemoria.some(
      (u) => u.username.toLowerCase() === username.toLowerCase() || u.correo.toLowerCase() === correo
    );
    if (duplicado) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El nombre de usuario o correo ya está registrado.'
      });
    }

    const nuevoUsuario = {
      id: String(Date.now()),
      username,
      correo,
      nombreCompleto,
      rol,
      password,
      activo: true
    };
    usuariosMemoria.push(nuevoUsuario);
    registrarEventoUsuario(username, `registro de usuario (${correo})`);

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente.',
      usuario: {
        id: nuevoUsuario.id,
        username: nuevoUsuario.username,
        correo: nuevoUsuario.correo,
        nombreCompleto: nuevoUsuario.nombreCompleto,
        rol: nuevoUsuario.rol,
        activo: nuevoUsuario.activo
      }
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    return res.status(500).json({
      ok: false,
      mensaje: `Error al registrar el usuario: ${error.message}`
    });
  }
}

export async function cambiarEstadoUsuario(req, res) {
  try {
    const id = String(req.params.id || '').trim();
    const activoBool = Boolean(req.body.activo);

    if (bdConexion && typeof bdConexion.query === 'function') {
      await bdConexion.query('UPDATE usuarios SET activo = :activo WHERE id = :id', {
        replacements: { activo: activoBool ? 1 : 0, id },
        type: QueryTypes.UPDATE
      });
      return res.json({
        ok: true,
        mensaje: `Estado de usuario actualizado (${activoBool ? 'ACTIVO' : 'BAJA'}).`
      });
    }

    const usuario = usuariosMemoria.find((u) => u.id === id);
    if (!usuario) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
    }
    usuario.activo = activoBool;
    return res.json({
      ok: true,
      mensaje: `Usuario "${usuario.username}" ${activoBool ? 'activado' : 'dado de baja'}.`,
      usuario
    });
  } catch (error) {
    console.error('Error al cambiar estado de usuario:', error);
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar estado.' });
  }
}