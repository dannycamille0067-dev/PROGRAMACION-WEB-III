// [ETIQUETA: CONTROLADOR RECUPERACIÓN MULTI-CORREO | Envía código por SMTP y restablece clave para cualquier correo]
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { Usuario } from '../modelos/inventarioModelo.js';

dotenv.config();

const codigosRecuperacion = new Map();
const clavesRestablecidasPorCorreo = new Map();

export const obtenerClaveRestablecidaPorCorreo = (correo) => {
  const claveCorreo = String(correo || '').trim().toLowerCase();
  if (!claveCorreo) return null;
  return clavesRestablecidasPorCorreo.get(claveCorreo) || null;
};

const encriptarPassword = (passwordPlano) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(passwordPlano), salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

const crearTransportador = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

// [ETIQUETA: SOLICITAR CÓDIGO CUALQUIER CORREO | Envía notificación de 6 dígitos a cualquier correo válido]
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
        mensaje: 'Falta configurar SMTP_USER o SMTP_PASS en el archivo .env del backend.'
      });
    }

    const transporter = crearTransportador();
    await transporter.verify();

    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    codigosRecuperacion.set(correo, {
      codigo,
      expiraEn: Date.now() + 15 * 60 * 1000
    });

    const info = await transporter.sendMail({
      from: `"Sistema de Inventario" <${process.env.SMTP_USER}>`,
      to: correo,
      subject: 'Notificación: Código de recuperación de contraseña',
      text: `Se solicitó recuperar la contraseña para ${correo}. Tu código es: ${codigo} (vence en 15 minutos).`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 18px; border: 1px solid #cbd5e1; border-radius: 6px;">
          <h2 style="margin-top: 0; color: #0a192f;">Recuperación de Contraseña</h2>
          <p>Recibimos una solicitud de recuperación para el correo: <b>${correo}</b></p>
          <p>Tu código de verificación es:</p>
          <div style="font-size: 26px; font-weight: bold; letter-spacing: 5px; background: #f1f5f9; padding: 12px 18px; display: inline-block; color: #0a192f; border-radius: 4px;">
            ${codigo}
          </div>
          <p style="margin-top: 14px; font-size: 12px; color: #475569;">
            Este código vence en 15 minutos. Si no fuiste tú, ignora este mensaje.
          </p>
        </div>
      `
    });

    return res.json({
      ok: true,
      correo,
      messageId: info.messageId,
      mensaje: `Notificación enviada a ${correo}. Revisa tu bandeja de entrada o SPAM.`
    });
  } catch (error) {
    console.error('Error al enviar correo de recuperación:', error);
    return res.status(500).json({
      ok: false,
      mensaje: `No se pudo enviar el correo: ${error.message}`
    });
  }
}

// [ETIQUETA: RESTABLECER CONTRASEÑA CUALQUIER CORREO | Aplica nueva clave encriptada para cualquier correo verificado]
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
        mensaje: 'El código es incorrecto o ya expiró.'
      });
    }

    if (nuevaPassword.length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La nueva contraseña debe tener al menos 6 caracteres.'
      });
    }

    const passwordEncriptada = encriptarPassword(nuevaPassword);
    clavesRestablecidasPorCorreo.set(correo, passwordEncriptada);

    if (Usuario && typeof Usuario.update === 'function') {
      try {
        await Usuario.update(
          { password: passwordEncriptada },
          { where: { correo } }
        );
      } catch (errBd) {
        console.error('Aviso al actualizar usuarios por correo:', errBd.message);
      }
    }

    codigosRecuperacion.delete(correo);

    return res.json({
      ok: true,
      correo,
      mensaje: `Contraseña restablecida correctamente para ${correo}. Ya puedes iniciar sesión.`
    });
  } catch (error) {
    console.error('Error al restablecer contraseña:', error);
    return res.status(500).json({
      ok: false,
      mensaje: `Error interno al restablecer la contraseña: ${error.message}`
    });
  }
}