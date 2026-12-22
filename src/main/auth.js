'use strict';
// Local sign-in gate. The password and the recovery code are stored only as
// salted scrypt hashes; the board data itself is never encrypted with them, so a
// forgotten password can never destroy or lock away a single day of his plan.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SCRYPT = { N: 16384, r: 8, p: 1 };
const KEYLEN = 32;
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;

function hashSecret(secret, saltBuf) {
  return crypto.scryptSync(String(secret), saltBuf, KEYLEN, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p }).toString('base64');
}
function same(a, b) {
  const x = Buffer.from(a, 'base64');
  const y = Buffer.from(b, 'base64');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newRecoveryCode() {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
  return [group(), group(), group(), group()].join('-');
}
function normalizeCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

class Auth {
  constructor(file) {
    this.file = file;
    this.record = this.read();
    this.fails = 0;
    this.blockedUntil = 0;
  }

  read() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (!raw || !raw.hash || !raw.salt) return null;
      return raw;
    } catch (e) {
      // missing or unreadable file means "not set up yet", never a lockout
      return null;
    }
  }

  write(record) {
    const dir = path.dirname(this.file);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(record, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
    this.record = record;
  }

  configured() { return !!(this.record && this.record.hash); }
  username() { return this.configured() ? this.record.username : ''; }
  hasRecovery() { return !!(this.configured() && this.record.recovery && this.record.recovery.hash); }

  setPassword(password) {
    const salt = crypto.randomBytes(16);
    return { salt: salt.toString('base64'), hash: hashSecret(password, salt), algo: 'scrypt', params: SCRYPT };
  }

  setup({ username, password }) {
    const name = String(username || '').trim();
    if (name.length < 2) throw new Error('اكتب اسم مستخدم من حرفين على الأقل.');
    if (String(password || '').length < 6) throw new Error('كلمة السر لازم تكون ٦ حروف أو أرقام على الأقل.');
    const recoveryCode = newRecoveryCode();
    const recSalt = crypto.randomBytes(16);
    const record = Object.assign(
      { version: 1, username: name, createdAt: new Date().toISOString() },
      this.setPassword(password),
      { recovery: { salt: recSalt.toString('base64'), hash: hashSecret(normalizeCode(recoveryCode), recSalt) } }
    );
    this.write(record);
    this.fails = 0;
    this.blockedUntil = 0;
    return { username: name, recoveryCode };
  }

  waitSeconds() {
    const left = this.blockedUntil - Date.now();
    return left > 0 ? Math.ceil(left / 1000) : 0;
  }

  unlock({ username, password }) {
    if (!this.configured()) throw new Error('البرنامج لسه مش متظبط.');
    const wait = this.waitSeconds();
    if (wait > 0) throw new Error('استنى ' + wait + ' ثانية وحاول تاني.');
    const name = String(username || '').trim();
    const okName = name.toLowerCase() === String(this.record.username).toLowerCase();
    const salt = Buffer.from(this.record.salt, 'base64');
    const okPass = same(hashSecret(String(password || ''), salt), this.record.hash);
    if (!okName || !okPass) {
      this.fails += 1;
      if (this.fails >= MAX_ATTEMPTS) {
        this.fails = 0;
        this.blockedUntil = Date.now() + COOLDOWN_MS;
        throw new Error('محاولات كتير. استنى ٣٠ ثانية وحاول تاني.');
      }
      throw new Error('اسم المستخدم أو كلمة السر مش صح.');
    }
    this.fails = 0;
    this.blockedUntil = 0;
    return { username: this.record.username };
  }

  // Recovery: the code he saved at setup. Data is untouched; only the password changes.
  recover({ code, password }) {
    if (!this.configured()) throw new Error('البرنامج لسه مش متظبط.');
    if (!this.hasRecovery()) throw new Error('مفيش كود استرجاع محفوظ.');
    const wait = this.waitSeconds();
    if (wait > 0) throw new Error('استنى ' + wait + ' ثانية وحاول تاني.');
    if (String(password || '').length < 6) throw new Error('كلمة السر الجديدة لازم تكون ٦ حروف أو أرقام على الأقل.');
    const salt = Buffer.from(this.record.recovery.salt, 'base64');
    const ok = same(hashSecret(normalizeCode(code), salt), this.record.recovery.hash);
    if (!ok) {
      this.fails += 1;
      if (this.fails >= MAX_ATTEMPTS) { this.fails = 0; this.blockedUntil = Date.now() + COOLDOWN_MS; }
      throw new Error('كود الاسترجاع مش صح.');
    }
    const next = Object.assign({}, this.record, this.setPassword(password), { updatedAt: new Date().toISOString() });
    this.write(next);
    this.fails = 0;
    this.blockedUntil = 0;
    return { username: this.record.username };
  }

  changePassword({ current, next }) {
    if (!this.configured()) throw new Error('البرنامج لسه مش متظبط.');
    const salt = Buffer.from(this.record.salt, 'base64');
    if (!same(hashSecret(String(current || ''), salt), this.record.hash)) throw new Error('كلمة السر الحالية مش صح.');
    if (String(next || '').length < 6) throw new Error('كلمة السر الجديدة لازم تكون ٦ حروف أو أرقام على الأقل.');
    this.write(Object.assign({}, this.record, this.setPassword(next), { updatedAt: new Date().toISOString() }));
    return { ok: true };
  }

  setUsername(name) {
    const v = String(name || '').trim();
    if (v.length < 2) throw new Error('اكتب اسم من حرفين على الأقل.');
    this.write(Object.assign({}, this.record, { username: v }));
    return { username: v };
  }

  // Escape hatch that keeps every day of the plan: forget the password and the
  // recovery code, delete auth.json in the app data folder, and the app asks for a
  // new password on the next start. pathline.json is never touched.
  resetFile() {
    try { fs.rmSync(this.file, { force: true }); } catch (e) { /* ignore */ }
    this.record = null;
    return { ok: true };
  }
}

module.exports = { Auth, newRecoveryCode, normalizeCode };
