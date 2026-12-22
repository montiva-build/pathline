// The sign-in gate: setup, hash-only storage, the lock at launch, wrong passwords,
// recovery with the code, and the escape hatch that keeps the plan intact.
const { _electron: electron } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const UD = '/tmp/pathline-lock';
const OUT = '/tmp/shots-lock';
fs.rmSync(UD, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (n, c, e) => { results.push({ n, ok: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 160) : '')); };
const authFile = path.join(UD, 'auth.json');
const dataFile = path.join(UD, 'pathline.json');

async function launch() {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await win.waitForTimeout(1400);
  return { app, win };
}

(async () => {
  // ---------- first run ----------
  let { app, win } = await launch();
  check('first run shows the setup screen', await win.isVisible('#lk-pass2'));
  check('the board is not reachable before setup', !(await win.isVisible('.week-list')));
  await win.screenshot({ path: OUT + '/01-setup.png' });

  // too short
  await win.fill('#lk-user', 'وليد');
  await win.fill('#lk-pass', '123');
  await win.fill('#lk-pass2', '123');
  await win.click('#lk-go');
  await win.waitForTimeout(500);
  check('short password is refused', (await win.textContent('#lk-err')).includes('٦'));

  // mismatch
  await win.fill('#lk-pass', 'pathline123');
  await win.fill('#lk-pass2', 'pathline124');
  await win.click('#lk-go');
  await win.waitForTimeout(400);
  check('mismatched confirmation is refused', (await win.textContent('#lk-err')).includes('مش زي بعض'));

  // real setup
  await win.fill('#lk-pass2', 'pathline123');
  await win.click('#lk-go');
  await win.waitForTimeout(900);
  const code = (await win.textContent('#rc-code')).trim();
  check('setup hands him a recovery code', /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(code), code);
  await win.screenshot({ path: OUT + '/02-recovery-code.png' });
  await win.click('#rc-done');
  await win.waitForTimeout(1200);
  check('board opens after setup', await win.isVisible('#week-panel'));

  // stored hashed, never plain
  const raw = fs.readFileSync(authFile, 'utf8');
  const rec = JSON.parse(raw);
  check('auth.json has no plaintext password', !raw.includes('pathline123'));
  check('auth.json keeps salt + hash + recovery hash', !!rec.salt && !!rec.hash && !!(rec.recovery && rec.recovery.hash) && rec.username === 'وليد');

  // seed one day so we can prove the plan survives a reset
  await win.evaluate(async () => {
    const ch = await window.pathline.addChannel({ platformId: 'youtube', name: 'قناة القفل' });
    const wk = '2026-12-19';
    await window.pathline.setDay({ channelId: ch.channel.id, typeId: 'videos', week: wk, day: 0, patch: { topic: 'يوم محفوظ', time: '20:30' } });
    await window.pathline.setSettings({ activePlatform: 'youtube', activeChannelId: ch.channel.id, activeTypeId: 'shorts' });
  });
  await app.close();

  // ---------- second start: locked ----------
  ({ app, win } = await launch());
  check('relaunch shows the lock screen', await win.isVisible('#lk-pass') && !(await win.isVisible('.week-list')));
  const refused = await win.evaluate(async () => {
    try { await window.pathline.getState(); return 'allowed'; } catch (e) { return String(e.message || e); }
  });
  check('the board refuses to load before sign-in', /LOCKED/.test(refused), refused);
  await win.screenshot({ path: OUT + '/03-locked.png' });

  // wrong password
  await win.fill('#lk-user', 'وليد');
  await win.fill('#lk-pass', 'wrongpass');
  await win.click('#lk-go');
  await win.waitForTimeout(500);
  check('wrong password is refused', (await win.textContent('#lk-err')).includes('مش صح'));

  // right password
  await win.fill('#lk-pass', 'pathline123');
  await win.click('#lk-go');
  await win.waitForTimeout(1200);
  check('right password opens the board', await win.isVisible('#week-panel'));
  check('the saved day is there', (await win.evaluate(() => document.body.innerText)).includes('يوم محفوظ'));

  // lock from settings
  await win.click('#btn-settings');
  await win.waitForSelector('[data-act="lock-now"]');
  await win.click('[data-act="lock-now"]');
  await win.waitForTimeout(800);
  check('lock now from settings shows the lock screen', await win.isVisible('#lk-pass') && !(await win.isVisible('.week-list')));

  // ---------- recovery ----------
  await win.click('#lk-forgot');
  await win.waitForTimeout(400);
  check('recovery screen asks for the code', await win.isVisible('#lk-code'));
  await win.fill('#lk-code', 'AAAA-BBBB-CCCC-DDDD');
  await win.fill('#lk-pass', 'newpass456');
  await win.fill('#lk-pass2', 'newpass456');
  await win.click('#lk-go');
  await win.waitForTimeout(600);
  check('a wrong recovery code is refused', (await win.textContent('#lk-err')).includes('مش صح'));
  await win.screenshot({ path: OUT + '/04-recovery.png' });
  await win.fill('#lk-code', code);
  await win.click('#lk-go');
  await win.waitForTimeout(1200);
  check('the right code gets him back in', await win.isVisible('#week-panel'));
  await app.close();

  // ---------- new password works, old one does not ----------
  ({ app, win } = await launch());
  await win.fill('#lk-user', 'وليد');
  await win.fill('#lk-pass', 'pathline123');
  await win.click('#lk-go');
  await win.waitForTimeout(600);
  check('the old password stopped working', (await win.textContent('#lk-err')).includes('مش صح'));
  await win.fill('#lk-pass', 'newpass456');
  await win.click('#lk-go');
  await win.waitForTimeout(1200);
  check('the recovered password opens the board', await win.isVisible('#week-panel'));
  await app.close();

  // ---------- escape hatch: delete auth.json ----------
  fs.rmSync(authFile, { force: true });
  const planBefore = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  ({ app, win } = await launch());
  check('deleting auth.json returns to setup, not a dead end', await win.isVisible('#lk-pass2'));
  check('the plan file is untouched', JSON.stringify(JSON.parse(fs.readFileSync(dataFile, 'utf8')).channels) === JSON.stringify(planBefore.channels));
  await win.fill('#lk-user', 'وليد');
  await win.fill('#lk-pass', 'again12345');
  await win.fill('#lk-pass2', 'again12345');
  await win.click('#lk-go');
  await win.waitForTimeout(800);
  await win.click('#rc-done');
  await win.waitForTimeout(1200);
  const text = await win.evaluate(() => document.body.innerText);
  check('the plan is all there after the reset', text.includes('يوم محفوظ') && text.includes('قناة القفل'));
  await win.screenshot({ path: OUT + '/05-after-reset.png' });
  await app.close();

  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
