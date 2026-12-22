'use strict';
const { safeStorage } = require('electron');

const PREFIX_ENC = 'enc:';
const PREFIX_RAW = 'raw:';

function encrypt(plain) {
  if (!plain) return null;
  try {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return PREFIX_ENC + safeStorage.encryptString(plain).toString('base64');
    }
  } catch (e) { /* fall through */ }
  return PREFIX_RAW + Buffer.from(plain, 'utf8').toString('base64');
}

function decrypt(stored) {
  if (!stored) return '';
  try {
    if (stored.startsWith(PREFIX_ENC)) {
      return safeStorage.decryptString(Buffer.from(stored.slice(PREFIX_ENC.length), 'base64'));
    }
    if (stored.startsWith(PREFIX_RAW)) return Buffer.from(stored.slice(PREFIX_RAW.length), 'base64').toString('utf8');
  } catch (e) { return ''; }
  return '';
}

function mask(key) {
  const k = String(key || '');
  if (k.length <= 8) return k ? '••••' : '';
  return k.slice(0, 4) + '••••' + k.slice(-4);
}

module.exports = { encrypt, decrypt, mask };
