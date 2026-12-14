// [ETIQUETA: IMPORTACIONES CONTROLADOR | Carga crypto, express-validator y modelos Sequelize de inventario y tablas]
import crypto from 'crypto';
import { validationResult } from 'express-validator';
import { Usuario, Inventario, LogAcceso } from '../modelos/inventarioModelo.js';

// [ETIQUETA: MODELOS TABLAS RELACIONALES | Carga tablas separadas si existen para guardar filas individuales en MySQL]
let modelosTablas = null;
try {
  modelosTablas = await import('../modelos/inventarioTablasModelo.js');
} catch {
  modelosTablas = null;
}

// [ETIQUETA: ESTADO EN MEMORIA / RATE LIMIT | Controla intentos fallidos (3 máx) y bloqueo por segundos]
const intentosLogin = {};
const MAX_INTENTOS = 3;
const TIEMPO_BLOQUEO_SEG = 30; // Segundos que tarda en volver a habilitarse tras 3 intentos fallidos
const TIEMPO_BLOQUEO_MS = TIEMPO_BLOQUEO_SEG * 1000;

// [ETIQUETA: HELPER DE NORMALIZACIÓN Y VALIDACIÓN DE ESTRUCTURA | Garantiza estructura JSON válida para 'datos']
const parsearDatosSeguro = (valor) => {
  const base = {
    hojas: [],
    hojasInactivas: [],
    items: [],
    movimientos: [],
    proveedores: [],
    categorias: [],
    subcategorias: [],
    unidades: [],
    eliminadoLogico: false
  };

  if (!valor) return base;

  let obj = valor;
  if (typeof valor === 'string') {
    try {
      obj = JSON.parse(valor);
    } catch (e) {
      return base;
    }
  }

  if (!obj || typeof obj !== 'object') return base;

  return {
    ...base,
    ...obj,
    hojas: Array.isArray(obj.hojas) ? obj.hojas : [],
    hojasInactivas: Array.isArray(obj.hojasInactivas) ? obj.hojasInactivas : [],
    items: Array.isArray(obj.items) ? obj.items : [],
    movimientos: Array.isArray(obj.movimientos) ? obj.movimientos : [],
    proveedores: Array.isArray(obj.proveedores) ? obj.proveedores : [],
    categorias: Array.isArray(obj.categorias) ? obj.categorias : [],
    subcategorias: Array.isArray(obj.subcategorias) ? obj.subcategorias : [],
    unidades: Array.isArray(obj.unidades) ? obj.unidades : [],
    eliminadoLogico: Boolean(obj.eliminadoLogico)
  };
};

// [ETIQUETA: SINCRONIZACIÓN A TABLAS SEPARADAS | Guarda filas de hojas, ítems, movimientos y catálogos en sus tablas]
const sincronizarTablasInventario = async (inventarioId, datosObj) => {
  if (!modelosTablas || !inventarioId) return;

  const {
    HojaInventario,
    ItemInventario,
    MovimientoInventario,
    CategoriaInventario,
    SubcategoriaInventario,
    UnidadInventario,
    ProveedorInventario
  } = modelosTablas;

  try {
    if (HojaInventario) {
      await HojaInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const hojasRows = (datosObj.hojas || []).map((nombreHoja) => ({
        inventarioId: String(inventarioId),
        nombre: String(nombreHoja),
        activo: true
      }));
      if (hojasRows.length > 0) await HojaInventario.bulkCreate(hojasRows);
    }

    if (ItemInventario) {
      await ItemInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const itemsRows = (datosObj.items || []).map((it) => ({
        inventarioId: String(inventarioId),
        hoja: it.hoja ? String(it.hoja) : null,
        codigo: it.codigo ? String(it.codigo) : null,
        nombre: String(it.nombre || it.detalle || 'Sin nombre'),
        stock: Number(it.stock) || 0,
        stockInicial: Number(it.stockInicial) || 0,
        precioCompra: Number(it.precioCompra) || 0,
        unidad: it.unidad ? String(it.unidad) : null,
        categoria: it.categoria ? String(it.categoria) : null,
        subcategoria: it.subcategoria ? String(it.subcategoria) : null,
        activo: it.activo !== false && String(it.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (itemsRows.length > 0) await ItemInventario.bulkCreate(itemsRows);
    }

    if (MovimientoInventario) {
      await MovimientoInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const movsRows = (datosObj.movimientos || []).map((m) => ({
        inventarioId: String(inventarioId),
        hoja: m.hoja ? String(m.hoja) : null,
        fecha: m.fecha ? String(m.fecha) : null,
        tipo: String(m.tipo || 'ENTRADA').toUpperCase(),
        codigo: m.codigo ? String(m.codigo) : null,
        itemNombre: String(m.itemNombre || m.detalle || m.nombre || 'Sin detalle'),
        cantidad: Number(m.cantidad) || 0,
        costoUnitario: Number(m.costoUnitario) || 0,
        costoTotal: Number(m.costoTotal) || 0,
        observacion: m.observacion ? String(m.observacion) : null,
        activo: m.activo !== false && String(m.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (movsRows.length > 0) await MovimientoInventario.bulkCreate(movsRows);
    }

    if (CategoriaInventario) {
      await CategoriaInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const catRows = (datosObj.categorias || []).map((c) => ({
        inventarioId: String(inventarioId),
        codigo: c.codigo ? String(c.codigo) : null,
        nombre: String(c.nombre || c.descripcion || 'Sin categoría'),
        activo: c.activo !== false && String(c.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (catRows.length > 0) await CategoriaInventario.bulkCreate(catRows);
    }

    if (SubcategoriaInventario) {
      await SubcategoriaInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const subRows = (datosObj.subcategorias || []).map((s) => ({
        inventarioId: String(inventarioId),
        codigo: s.codigo ? String(s.codigo) : null,
        nombre: String(s.nombre || s.descripcion || 'Sin subcategoría'),
        categoria: s.categoria ? String(s.categoria) : null,
        activo: s.activo !== false && String(s.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (subRows.length > 0) await SubcategoriaInventario.bulkCreate(subRows);
    }

    if (UnidadInventario) {
      await UnidadInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const uniRows = (datosObj.unidades || []).map((u) => ({
        inventarioId: String(inventarioId),
        codigo: u.codigo ? String(u.codigo) : null,
        nombre: String(u.nombre || u.descripcion || 'Sin unidad'),
        activo: u.activo !== false && String(u.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (uniRows.length > 0) await UnidadInventario.bulkCreate(uniRows);
    }

    if (ProveedorInventario) {
      await ProveedorInventario.destroy({ where: { inventarioId: String(inventarioId) } });
      const provRows = (datosObj.proveedores || []).map((p) => ({
        inventarioId: String(inventarioId),
        codigo: p.codigo ? String(p.codigo) : null,
        nombre: String(p.nombre || p.razonSocial || 'Sin nombre'),
        contacto: p.contacto ? String(p.contacto) : null,
        direccion: p.direccion ? String(p.direccion) : null,
        ciudad: p.ciudad ? String(p.ciudad) : null,
        activo: p.activo !== false && String(p.estado || '').toUpperCase() !== 'BAJA'
      }));
      if (provRows.length > 0) await ProveedorInventario.bulkCreate(provRows);
    }
  } catch (err) {
    console.warn('No se pudieron sincronizar tablas secundarias de inventario:', err.message);
  }
};

// [ETIQUETA: HELPER SEGURIDAD / HASHING | Genera salt aleatorio y deriva clave con scryptSync ('salt:hash')]
const encriptarPassword = (passwordPlano) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(passwordPlano), salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

// [ETIQUETA: HELPER SEGURIDAD / VERIFICACIÓN | Valida contraseña con comparación en tiempo constante (timingSafeEqual)]
const verificarPassword = (passwordPlano, passwordGuardado) => {
  const textoGuardado = String(passwordGuardado || '');
  const partes = textoGuardado.split(':');
  if (partes.length === 2) {
    const salt = partes[0];
    const hashOriginal = partes[1];
    const hashIntento = crypto.scryptSync(String(passwordPlano), salt, 64).toString('hex');
    const bufOriginal = Buffer.from(hashOriginal, 'hex');
    const bufIntento = Buffer.from(hashIntento, 'hex');
    if (bufOriginal.length !== bufIntento.length) return false;
    return crypto.timingSafeEqual(bufOriginal, bufIntento);
  }
  return textoGuardado === String(passwordPlano);
};

// [ETIQUETA: HELPER AUDITORÍA / RED | Extrae y normaliza la IP del cliente desde cabeceras o socket]
const obtenerIpCliente = (req) => {
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    const partes = String(xff).split(',');
    return partes[0].trim();
  }
  const ipRaw = req.socket?.remoteAddress || req.ip || '127.0.0.1';
  if (ipRaw === '::1') return '127.0.0.1';
  if (ipRaw.startsWith('::ffff:')) return ipRaw.replace('::ffff:', '');
  return ipRaw;
};

// [ETIQUETA: HELPER AUDITORÍA / CLIENTE | Identifica el navegador a partir del User-Agent HTTP]
const detectarNavegador = (userAgentRaw) => {
  const ua = String(userAgentRaw || '');
  if (ua.includes('Edg/')) return 'Microsoft Edge';
  if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Google Chrome';
  if (ua.includes('Firefox/')) return 'Mozilla Firefox';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.trim() !== '') return ua.slice(0, 60);
  return 'Navegador Desconocido';
};

// [ETIQUETA: CRUD CREATE LOG_ACCESO | Inserta un registro de auditoría ('ingreso' o 'salida') en BD]
const guardarLogAcceso = async (req, username, evento) => {
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-BO');
  const hora = ahora.toLocaleTimeString('es-BO');
  const ip = obtenerIpCliente(req);
  const browser = detectarNavegador(req.headers['user-agent']);

  await LogAcceso.create({
    usuario: username.trim(),
    ip,
    evento,
    browser,
    fecha,
    hora
  });
};

// [ETIQUETA: VALIDACIÓN DE AUTORIZACIÓN / ROL | Verifica si el usuario/petición tiene rol ADMIN]
const tienePermisoAdmin = async (req) => {
  const rolHeader = String(req.headers['x-user-rol'] || req.body?.rol || '').toUpperCase();
  const userHeader = String(req.headers['x-username'] || req.body?.usuario || '').trim();

  if (userHeader) {
    const user = await Usuario.findOne({ where: { username: userHeader } });
    if (user) {
      return String(user.rol || '').toUpperCase() === 'ADMIN';
    }
  }
  return rolHeader === 'ADMIN';
};

// [ETIQUETA: CRUD CREATE USUARIO + VALIDACIÓN | Valida campos, verifica duplicado (409), encripta clave y crea usuario]
export const registrarUsuario = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ ok: false, errores: errores.array() });
  }

  try {
    const { username, password, nombreCompleto, rol } = req.body;
    const existe = await Usuario.findOne({ where: { username: username.trim() } });

    if (existe) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El nombre de usuario ya existe. Elija otro único.'
      });
    }

    const rolNormalizado = String(rol || 'ADMIN').toUpperCase() === 'OPERADOR' ? 'OPERADOR' : 'ADMIN';
    const passwordEncriptada = encriptarPassword(password.trim());

    const nuevo = await Usuario.create({
      username: username.trim(),
      password: passwordEncriptada,
      nombreCompleto: nombreCompleto.trim(),
      rol: rolNormalizado
    });

    return res.status(201).json({
      ok: true,
      usuario: {
        id: nuevo.id,
        username: nuevo.username,
        nombreCompleto: nuevo.nombreCompleto,
        rol: nuevo.rol
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: AUTH LOGIN + CRUD READ USUARIO + CREATE LOG | Valida campos, 3 intentos, bloqueo en segundos, CAPTCHA y clave]
export const loginUsuario = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ ok: false, errores: errores.array() });
  }

  try {
    const { username, password, captchaRespuesta, captchaEsperado } = req.body;
    const claveUser = username.trim().toLowerCase();
    const ahora = Date.now();

    if (intentosLogin[claveUser] && intentosLogin[claveUser].bloqueadoHasta > ahora) {
      const segundosRestantes = Math.ceil(
        (intentosLogin[claveUser].bloqueadoHasta - ahora) / 1000
      );
      return res.status(429).json({
        ok: false,
        bloqueado: true,
        segundosRestantes,
        mensaje: `Demasiados intentos fallidos. Acceso bloqueado por ${segundosRestantes} segundos.`
      });
    }

    if (intentosLogin[claveUser] && intentosLogin[claveUser].bloqueadoHasta <= ahora) {
      delete intentosLogin[claveUser];
    }

    if (
      captchaEsperado !== undefined &&
      String(captchaRespuesta || '').trim() !== String(captchaEsperado).trim()
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El resultado del CAPTCHA es incorrecto.'
      });
    }

    const user = await Usuario.findOne({
      where: { username: username.trim() }
    });

    const claveRestablecida = user?.correo
  ? obtenerClaveRestablecidaPorCorreo(user.correo)
  : null;

const claveValida = user
  ? verificarPassword(password.trim(), user.password) ||
    (claveRestablecida ? verificarPassword(password.trim(), claveRestablecida) : false)
  : false;

    if (!user || !claveValida) {
      const actual = intentosLogin[claveUser] || { intentos: 0, bloqueadoHasta: 0 };
      actual.intentos = actual.intentos + 1;

      if (actual.intentos >= MAX_INTENTOS) {
        actual.bloqueadoHasta = ahora + TIEMPO_BLOQUEO_MS;
        intentosLogin[claveUser] = actual;
        return res.status(429).json({
          ok: false,
          bloqueado: true,
          segundosRestantes: TIEMPO_BLOQUEO_SEG,
          mensaje: `Superó los ${MAX_INTENTOS} intentos permitidos. Bloqueado por ${TIEMPO_BLOQUEO_SEG} segundos.`
        });
      }

      intentosLogin[claveUser] = actual;
      const restantes = MAX_INTENTOS - actual.intentos;
      return res.status(401).json({
        ok: false,
        intentosRestantes: restantes,
        mensaje: `Usuario o contraseña incorrectos. Le quedan ${restantes} intento(s).`
      });
    }

    delete intentosLogin[claveUser];
    await guardarLogAcceso(req, user.username, 'ingreso');

    return res.json({
      ok: true,
      usuario: {
        id: user.id,
        username: user.username,
        nombreCompleto: user.nombreCompleto,
        rol: user.rol || 'ADMIN'
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: AUTH LOGOUT + CRUD CREATE LOG | Registra evento 'salida' si se envía username]
export const logoutUsuario = async (req, res) => {
  try {
    const { username } = req.body;
    if (username && username.trim()) {
      await guardarLogAcceso(req, username.trim(), 'salida');
    }
    return res.json({ ok: true, mensaje: 'Salida registrada en el log de acceso.' });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD UPDATE PASSWORD + VALIDACIÓN MANUAL | Verifica existencia y nombreCompleto, encripta y actualiza clave]
export const recuperarPassword = async (req, res) => {
  try {
    const { username, nombreCompleto, nuevaPassword } = req.body;

    if (!username || !nombreCompleto || !nuevaPassword) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Complete usuario, nombre completo registrado y nueva contraseña.'
      });
    }

    const user = await Usuario.findOne({
      where: { username: username.trim() }
    });

    if (!user) {
      return res.status(404).json({
        ok: false,
        mensaje: 'No existe un usuario registrado con ese nombre de usuario.'
      });
    }

    if (
      user.nombreCompleto.trim().toLowerCase() !== nombreCompleto.trim().toLowerCase()
    ) {
      return res.status(401).json({
        ok: false,
        mensaje: 'El nombre completo no coincide con el registrado en la cuenta.'
      });
    }

    await user.update({ password: encriptarPassword(nuevaPassword.trim()) });

    const claveUser = username.trim().toLowerCase();
    if (intentosLogin[claveUser]) {
      delete intentosLogin[claveUser];
    }

    return res.json({
      ok: true,
      mensaje: 'Contraseña restablecida y encriptada correctamente. Ya puede iniciar sesión.'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD READ LOG_ACCESO | Consulta hasta 100 registros de acceso ordenados del más reciente al más antiguo]
export const obtenerLogsAcceso = async (req, res) => {
  try {
    const { usuario } = req.params;
    const condicion = usuario ? { where: { usuario } } : {};
    const logs = await LogAcceso.findAll({
      ...condicion,
      order: [['id', 'DESC']],
      limit: 100
    });

    return res.json({ ok: true, logs });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD READ INVENTARIO | Obtiene inventarios del usuario excluyendo los marcados con eliminadoLogico]
export const obtenerInventariosPorUsuario = async (req, res) => {
  try {
    const { usuario } = req.params;
    const lista = await Inventario.findAll({
      where: { usuario },
      order: [['createdAt', 'DESC']]
    });

    const formateados = [];
    for (let i = 0; i < lista.length; i++) {
      const item = lista[i];
      const datosObj = parsearDatosSeguro(item.datos);
      if (datosObj.eliminadoLogico === true) {
        continue;
      }
      formateados.push({
        id: item.id,
        usuario: item.usuario,
        nombre: item.nombre,
        nit: item.nit,
        tipoCambio: Number(item.tipoCambio),
        anio: item.anio,
        periodo: item.periodo,
        fechaCreacion: item.fechaCreacion,
        datos: datosObj
      });
    }

    return res.json({ ok: true, inventarios: formateados });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD CREATE INVENTARIO + VALIDACIÓN | Guarda inventario y sincroniza filas en tablas separadas]
export const crearInventario = async (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ ok: false, errores: errores.array() });
  }

  try {
    const inv = req.body;
    const datosIniciales = parsearDatosSeguro(inv.datos);

    const creado = await Inventario.create({
      id: inv.id,
      usuario: inv.usuario,
      nombre: inv.nombre.trim(),
      nit: inv.nit.trim(),
      tipoCambio: inv.tipoCambio || 6.96,
      anio: inv.anio,
      periodo: inv.periodo,
      fechaCreacion: inv.fechaCreacion,
      datos: datosIniciales
    });

    await sincronizarTablasInventario(creado.id, datosIniciales);

    return res.status(201).json({
      ok: true,
      inventario: {
        id: creado.id,
        usuario: creado.usuario,
        nombre: creado.nombre,
        nit: creado.nit,
        tipoCambio: Number(creado.tipoCambio),
        anio: creado.anio,
        periodo: creado.periodo,
        fechaCreacion: creado.fechaCreacion,
        datos: parsearDatosSeguro(creado.datos)
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD UPDATE INVENTARIO | Actualiza inventario y sincroniza filas en tablas separadas]
export const actualizarInventario = async (req, res) => {
  try {
    const { id } = req.params;
    const inv = req.body;

    const existente = await Inventario.findByPk(id);
    if (!existente) {
      return res.status(404).json({ ok: false, mensaje: 'Inventario no encontrado.' });
    }

    const datosActuales = parsearDatosSeguro(existente.datos);
    const datosEntrantes =
      inv.datos !== undefined ? parsearDatosSeguro(inv.datos) : datosActuales;

    const datosFinales = {
      ...datosEntrantes,
      eliminadoLogico: Boolean(datosActuales.eliminadoLogico || datosEntrantes.eliminadoLogico)
    };

    existente.set({
      nombre: inv.nombre !== undefined ? String(inv.nombre).trim() : existente.nombre,
      nit: inv.nit !== undefined ? String(inv.nit).trim() : existente.nit,
      tipoCambio: inv.tipoCambio !== undefined ? Number(inv.tipoCambio) || 6.96 : existente.tipoCambio,
      anio: inv.anio !== undefined ? Number(inv.anio) || existente.anio : existente.anio,
      periodo: inv.periodo !== undefined ? inv.periodo : existente.periodo,
      datos: datosFinales
    });
    existente.changed('datos', true);
    await existente.save();

    await sincronizarTablasInventario(id, datosFinales);

    const actualizado = await Inventario.findByPk(id);

    return res.json({
      ok: true,
      mensaje: 'Inventario actualizado en la base de datos.',
      inventario: {
        id: actualizado.id,
        usuario: actualizado.usuario,
        nombre: actualizado.nombre,
        nit: actualizado.nit,
        tipoCambio: Number(actualizado.tipoCambio),
        anio: actualizado.anio,
        periodo: actualizado.periodo,
        fechaCreacion: actualizado.fechaCreacion,
        datos: parsearDatosSeguro(actualizado.datos)
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD UPDATE PARCIAL INVENTARIO + VALIDACIÓN MANUAL | Valida 'nombre' no vacío y actualiza solo ese campo]
export const renombrarInventario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre } = req.body;

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, mensaje: 'El nuevo nombre es obligatorio.' });
    }

    const existente = await Inventario.findByPk(id);
    if (!existente) {
      return res.status(404).json({ ok: false, mensaje: 'Inventario no encontrado.' });
    }

    await existente.update({ nombre: nombre.trim() });
    return res.json({ ok: true, mensaje: 'Nombre del inventario actualizado.' });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};

// [ETIQUETA: CRUD DELETE LÓGICO INVENTARIO + VALIDACIÓN DE ROL | Exige ADMIN (403) y marca eliminadoLogico=true]
export const eliminarInventario = async (req, res) => {
  try {
    const autorizado = await tienePermisoAdmin(req);
    if (!autorizado) {
      return res.status(403).json({
        ok: false,
        mensaje: 'Permiso denegado: solo el rol ADMIN puede eliminar inventarios.'
      });
    }

    const { id } = req.params;
    const existente = await Inventario.findByPk(id);

    if (!existente) {
      return res.status(404).json({ ok: false, mensaje: 'Inventario no encontrado.' });
    }

    const datosActuales = parsearDatosSeguro(existente.datos);
    existente.set({
      datos: {
        ...datosActuales,
        eliminadoLogico: true,
        fechaEliminacion: new Date().toISOString()
      }
    });
    existente.changed('datos', true);
    await existente.save();

    return res.json({
      ok: true,
      mensaje: 'Inventario dado de baja correctamente (eliminación lógica).'
    });
  } catch (error) {
    return res.status(500).json({ ok: false, mensaje: error.message });
  }
};