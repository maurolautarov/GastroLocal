const crypto = require('crypto');

function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(secret), salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function verifySecret(secret, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }

  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) {
    return false;
  }

  const derivedBuffer = crypto.scryptSync(String(secret), salt, 64);
  const expectedBuffer = Buffer.from(expectedHex, 'hex');

  if (derivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(derivedBuffer, expectedBuffer);
}

function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

module.exports = {
  hashSecret,
  verifySecret,
  generateSessionToken,
  hashToken
};
