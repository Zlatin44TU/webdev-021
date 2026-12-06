import crypto from 'node:crypto';

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

export function createSessionCookie(user, secret) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, email: user.email, name: user.name })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function readSessionCookie(cookie, secret) {
  if (!cookie) return null;
  const parts = cookie.split('.');
  if (parts.length !== 2) return null;
  if (sign(parts[0], secret) !== parts[1]) return null;
  try {
    return JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function createState(secret) {
  const value = crypto.randomBytes(24).toString('base64url');
  return { value, signature: sign(value, secret) };
}

export function verifyState(value, signature, secret) {
  if (!value || !signature) return false;
  const expected = sign(value, secret);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return signatureBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
}

export function sha256Challenge(value) {
  return crypto.createHash('sha256').update(value).digest('base64url');
}
