import { createHmac, timingSafeEqual } from 'crypto';
import { Request, Response, NextFunction } from 'express';

/**
 * Clave secreta del newsletter. Protege los endpoints de envío y firma los
 * enlaces de baja. Se configura con la variable de entorno NEWSLETTER_ADMIN_KEY.
 */
function getAdminKey(): string | null {
  const key = (process.env.NEWSLETTER_ADMIN_KEY || '').trim();
  return key.length > 0 ? key : null;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractProvidedKey(req: Request): string | null {
  const headerKey = req.headers['x-admin-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) {
    return headerKey.trim();
  }

  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const token = auth.slice('Bearer '.length).trim();
    return token || null;
  }

  return null;
}

/**
 * Middleware que exige la clave de administrador (header `x-admin-key` o
 * `Authorization: Bearer <clave>`). Si la variable no está configurada,
 * el endpoint queda cerrado.
 */
export function requireAdminKey(req: Request, res: Response, next: NextFunction): void {
  const adminKey = getAdminKey();

  if (!adminKey) {
    res.status(503).json({
      success: false,
      message: 'Envío deshabilitado: falta configurar NEWSLETTER_ADMIN_KEY en el servidor.',
    });
    return;
  }

  const provided = extractProvidedKey(req);
  if (!provided || !safeEqual(provided, adminKey)) {
    res.status(401).json({
      success: false,
      message: 'Este envío requiere la clave de administrador.',
    });
    return;
  }

  next();
}

/**
 * Genera el token de baja para un email (HMAC-SHA256 firmado con la clave).
 * Devuelve null si la clave no está configurada.
 */
export function createUnsubscribeToken(email: string): string | null {
  const adminKey = getAdminKey();
  if (!adminKey) return null;
  const normalized = email.trim().toLowerCase();
  return createHmac('sha256', adminKey).update(`unsubscribe:${normalized}`).digest('hex');
}

/**
 * Verifica que el token de baja corresponda al email.
 */
export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token) return false;
  const expected = createUnsubscribeToken(email);
  if (!expected) return false;
  return safeEqual(token.trim().toLowerCase(), expected);
}

/**
 * Escapa texto para insertarlo de forma segura dentro de HTML.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
