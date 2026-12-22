// Does the week list reach all seven days, at a normal and a small window?
const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const fs = require('fs');
const ASAR = '/tmp/pathline/dist/win-unpacked/resources/app.asar';
const UD = '/tmp/pathline-scroll';
const OUT = '/tmp/shots-scroll';
fs.rmSync(UD, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const app = await electron.launch({ args: [ASAR, '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await signIn(win);
  await win.waitForTimeout(1800);
  // seed a full week
  await win.evaluate(async () => {
    const ch = await window.pathline.addChannel({ platformId: 'youtube', name: 'طريق الإسلام' });
    const wk = '2026-12-19';
    const topics = ['أصحاب الغار', 'تأخير الدعاء', 'إبراهيم والنار', 'أصحاب الكهف', 'الرزق بين السعي والتوكل', 'سورة الكهف وقفة', 'الخميس: وقفة قصيرة'];
    for (let i = 0; i < 7; i++) {
      await window.pathline.setDay({ channelId: ch.channel.id, typeId: 'shorts', week: wk, day: i, patch: { topic: topics[i], time: '20:30', montage: i < 2 ? 'done' : 'none', progress: i < 2 ? 100 : 0, duration: '55 ثانية' } });
    }
    await window.pathline.setSettings({ activePlatform: 'youtube', activeChannelId: ch.channel.id, activeTypeId: 'shorts' });
  });
  await win.reload(); await win.waitForTimeout(1600);

  const measure = () => win.evaluate(() => {
    const list = document.querySelector('.week-list');
    const rows = Array.from(document.querySelectorAll('.wrow'));
    const names = rows.map((r) => (r.querySelector('.wday') || {}).innerText || '');
    const last = rows[rows.length - 1];
    const lb = list.getBoundingClientRect();
    const lastb = last ? last.getBoundingClientRect() : null;
    const cs = getComputedStyle(list);
    return {
      rows: rows.length,
      names,
      listH: Math.round(lb.height),
      scrollH: list.scrollHeight,
      clientH: list.clientHeight,
      maxScroll: list.scrollHeight - list.clientHeight,
      scrollTop: list.scrollTop,
      overflowY: cs.overflowY,
      scrollbarWidthCSS: cs.scrollbarWidth,
      lastRowBottomVsListBottom: lastb ? Math.round(lastb.bottom - lb.bottom) : null,
      lastRowFullyVisible: lastb ? lastb.bottom <= lb.bottom + 1 : null
    };
  });

  const sizes = [[1400, 880, 'normal'], [1120, 700, 'small']];
  for (const [w, h, tag] of sizes) {
    await win.setViewportSize({ width: w, height: h }).catch(() => {});
    await app.evaluate(async ({ BrowserWindow }, [ww, hh]) => {
      const bw = BrowserWindow.getAllWindows()[0];
      bw.setSize(ww, hh);
    }, [w, h]).catch(() => {});
    await win.waitForTimeout(600);
    const before = await measure();
    console.log(tag + ' before scroll:', JSON.stringify(before));
    await win.screenshot({ path: OUT + '/' + tag + '-top.png' });
    await (await win.$('#week-panel')).screenshot({ path: OUT + '/' + tag + '-panel-top.png' });
    // scroll the list to the bottom and re-measure
    await win.evaluate(() => { const l = document.querySelector('.week-list'); l.scrollTop = l.scrollHeight; });
    await win.waitForTimeout(500);
    const after = await measure();
    console.log(tag + ' at bottom:', JSON.stringify(after));
    await win.screenshot({ path: OUT + '/' + tag + '-bottom.png' });
    await (await win.$('#week-panel')).screenshot({ path: OUT + '/' + tag + '-panel-bottom.png' });
    // wheel test
    await win.evaluate(() => { const l = document.querySelector('.week-list'); l.scrollTop = 0; });
    await win.waitForTimeout(300);
    const box = await win.evaluate(() => { const r = document.querySelector('.week-list').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await win.mouse.move(box.x, box.y);
    await win.mouse.wheel(0, 600);
    await win.waitForTimeout(500);
    const wheel = await measure();
    console.log(tag + ' after wheel:', JSON.stringify({ scrollTop: wheel.scrollTop, lastRowFullyVisible: wheel.lastRowFullyVisible, lastRowBottomVsListBottom: wheel.lastRowBottomVsListBottom }));
    // scrollbar presence in the DOM box: list clientWidth vs offsetWidth
    const sb = await win.evaluate(() => { const l = document.querySelector('.week-list'); return { offsetW: l.offsetWidth, clientW: l.clientWidth, gutter: l.offsetWidth - l.clientWidth }; });
    console.log(tag + ' scrollbar gutter px:', JSON.stringify(sb));
  }
  // picking a day must not throw the list back to the top
  await win.setViewportSize({ width: 1400, height: 880 }).catch(() => {});
  await win.waitForTimeout(400);
  await win.evaluate(() => { const l = document.querySelector('.week-list'); l.scrollTop = l.scrollHeight; });
  await win.waitForTimeout(400);
  const beforeClick = await win.evaluate(() => document.querySelector('.week-list').scrollTop);
  await win.click('[data-act="day"][data-num="5"]');
  await win.waitForTimeout(600);
  const afterClick = await win.evaluate(() => document.querySelector('.week-list').scrollTop);
  const thursday = await win.evaluate(() => document.body.innerText.includes('الخميس'));
  console.log('scroll kept after selecting a day:', JSON.stringify({ beforeClick, afterClick, kept: Math.abs(beforeClick - afterClick) <= 2, thursdayShown: thursday }));
  await (await win.$('#week-panel')).screenshot({ path: OUT + '/after-select.png' });
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
