
import { SignJWT, jwtVerify } from 'jose';

if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD_HASH) {
  throw new Error('Faltan las variables de seguridad en .env');
}

const clave = new TextEncoder().encode(process.env.SESSION_SECRET);

if (clave.length < 32) {
  throw new Error('SESSION_SECRET debe tener al menos 32 bytes');
}

export const opcionesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1',
  sameSite: 'strict',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000
};

export async function crearSesion() {
  return await new SignJWT({ rol: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .setIssuer('fotos-boda')
    .setAudience('admin-panel')
    .sign(clave);
}

export async function verificarSesion(token) {
  const { payload } = await jwtVerify(token, clave, {
    issuer: 'fotos-boda',
    audience: 'admin-panel',
    algorithms: ['HS256']
  });

  return payload.rol === 'admin';
}

export async function protegerAdmin(req, res, next) {
  try {
    const cookies = req.headers.cookie || '';

    const coincidencia = cookies.match(/(?:^|;\s*)admin_session=([^;]+)/);

    if (!coincidencia) {
      return res.status(401).json({
        ok: false,
        mensaje: 'No autorizado'
      });
    }

    const token = decodeURIComponent(coincidencia[1]);
    const autorizado = await verificarSesion(token);

    if (!autorizado) {
      return res.status(401).json({
        ok: false,
        mensaje: 'No autorizado'
      });
    }

    next();

  } catch {
    res.status(401).json({
      ok: false,
      mensaje: 'Sesión inválida o vencida'
    });
  }
}
