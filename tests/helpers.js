// Every suite starts behind the sign-in gate now: set it up once, then get in.
async function signIn(win, opts) {
  const user = (opts && opts.user) || 'وليد';
  const pass = (opts && opts.pass) || 'pathline123';
  await win.waitForTimeout(900);
  if (await win.isVisible('#lk-user')) {
    await win.fill('#lk-user', user);
    await win.fill('#lk-pass', pass);
    if (await win.isVisible('#lk-pass2')) await win.fill('#lk-pass2', pass);
    await win.click('#lk-go');
    await win.waitForTimeout(700);
    if (await win.isVisible('#rc-done')) { await win.click('#rc-done'); await win.waitForTimeout(900); }
    return true;
  }
  if (await win.isVisible('#lk-go')) {
    await win.fill('#lk-pass', pass);
    await win.click('#lk-go');
    await win.waitForTimeout(900);
    return true;
  }
  return false;
}
module.exports = { signIn };
