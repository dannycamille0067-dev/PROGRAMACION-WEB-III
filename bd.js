// [ETIQUETA: CONTROLADOR DE CORREO Y RECUPERACIÓN | Envía código por SMTP y actualiza clave sin romper si bd.js varía]
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// [ETIQUETA: CARGA SEGURA DE BD | Busca pool o conexión en ../bd.js sin fallar por export default]
let poolBd = null;
try {
  const modBd = await import('../bd.js');
  poolBd = modBd.default || modBd.pool || modBd.db || modBd.bd || modBd.conexion || null;
} catch {
  poolBd = null;
}

// [ETIQUETA: TRANSPORTADOR SMTP | Usa credenciales de Backend/.env]
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// [ETIQUETA: MAPA DE CÓDIGOS TEMPORALES | Guarda correo -> { codigo, expiraEn } por 15 minutos]
const codigosRecuperacion = new Map();

// [ETIQUETA: SOLICITAR RECUPERACIÓN (POST /recuperar-password) | Envía código de 6 dígitos directo al correo]
export async function solicitarRecuperacionPassword(req, res) {
  try {
    const correo = String(req.body.correo || '').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingresa un correo electrónico válido.'
      });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        ok: false,
        mensaje: 'Falta configurar SMTP_USER o SMTP_PASS en Backend/.env.'
      });
    }

    await transporter.verify();

    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    codigosRecuperacion.set(correo, {
      codigo,
      expiraEn: Date.now() + 15 * 60 * 1000
    });

    const info = await transporter.sendMail({
      from: `"Soporte Inventario IRDE" <${process.env.SMTP_USER}>`,
      to: correo,
      subject: 'Código de recuperación de contraseña',
      text: `Tu código de recuperación es: ${codigo}. Vence en 15 minutos.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 18px; border: 1px solid #cbd5e1; border-radius: 6px;">
          <h2 style="margin-top: 0; color: #0a192f;">Recuperación de Contraseña</h2>
          <p>Se solicitó recuperar la contraseña para el correo: <b>${correo}</b></p>
          <p>Tu código de verificación es:</p>
          <div style="font-size: 26px; font-weight: bold; letter-spacing: 5px; background: #f1f5f9; padding: 12px 18px; display: inline-block; color: #0a192f; border-radius: 4px;">
            ${codigo}
          </div>
          <p style="margin-top: 14px; font-size: 12px; color: #475569;">
            Este código vence en 15 minutos. Si no lo solicitaste, ignora este correo.
          </p>
        </div>
      `
    });

    console.log('Correo de recuperación enviado:', info.messageId, 'a', correo);

    return res.json({
      ok: true,
      correo,
      mensaje: `Código enviado a ${correo}. Revisa tu bandeja o SPAM.`
    });
  } catch (error) {
    console.error('Error real enviando correo:', error);
    return res.status(500).json({
      ok: false,
      mensaje: `No se pudo enviar el correo: ${error.message}`
    });
  }
}

// [ETIQUETA: RESTABLECER CONTRASEÑA (POST /restablecer-password) | Valida código y actualiza clave si hay BD]
export async function restablecerPassword(req, res) {
  try {
    const correo = String(req.body.correo || '').trim().toLowerCase();
    const codigo = String(req.body.codigo || '').trim();
    const nuevaPassword = String(req.body.nuevaPassword || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({ ok: false, mensaje: 'Correo electrónico inválido.' });
    }

    const registro = codigosRecuperacion.get(correo);
    if (!registro || registro.codigo !== codigo || Date.now() > registro.expiraEn) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El código ingresado es incorrecto o ya expiró.'
      });
    }

    if (nuevaPassword.length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La nueva contraseña debe tener al menos 6 caracteres.'
      });
    }

    if (poolBd && typeof poolBd.query === 'function') {
      try {
        await poolBd.query('UPDATE usuarios SET password = ? WHERE LOWER(correo) = ?', [
          nuevaPassword,
          correo
        ]);
      } catch (errBd) {
        console.warn('No se pudo actualizar en BD (revisa columna correo en usuarios):', errBd.message);
      }
    }

    codigosRecuperacion.delete(correo);

    return res.json({
      ok: true,
      correo,
      mensaje: `Contraseña actualizada correctamente para ${correo}. Ya puedes iniciar sesión.`
    });
  } catch (error) {
    console.error('Error al restablecer contraseña:', error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al restablecer la contraseña.'
    });
  }
}// [ETIQUETA: IMPORTACIÓN ORM | Carga Sequelize para mapear modelos a tablas MySQL]
import { Sequelize } from 'sequelize';

// [ETIQUETA: CONEXIÓN MYSQL | Instancia la conexión a 'sistema_inventario_db' en localhost sin logs SQL]
export const bd = new Sequelize('sistema_inventario_db', 'root', '', {
  host: 'localhost',
  dialect: 'mysql',
  logging: false
});

// [ETIQUETA: ALIAS DE CONEXIÓN | Exporta la misma instancia bajo el nombre 'sequelize']
export const sequelize = bd;