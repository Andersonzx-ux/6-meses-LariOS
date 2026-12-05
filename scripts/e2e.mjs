/**
 * Teste de ponta a ponta no navegador real (Chrome instalado).
 * Uso: npm run build && npm run e2e
 * Gera capturas de tela em ./e2e-output.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4173;
const APP_URL = `http://localhost:${PORT}/`;
const OUT = new URL('../e2e-output/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, condition, detail = '') => {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'OK  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
};

const server = spawn(`npx vite preview --port ${PORT} --strictPort`, {
  shell: true,
  stdio: 'ignore',
});
const waitForServer = async () => {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(APP_URL)).ok) return;
    } catch {
      /* aguardando */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('servidor de preview não iniciou');
};

const browser = await (async () => {
  await waitForServer();
  return chromium.launch({ channel: 'chrome' });
})();

const errors = [];
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
};

const waitBoot = (page) => page.waitForSelector('.boot', { state: 'detached', timeout: 10000 });

try {
  /* ------------------------------ Desktop ------------------------------ */
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  watch(page);
  await page.goto(APP_URL);
  await page.waitForSelector('.boot__title');
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${OUT}01-boot.png` });
  check('boot exibe a frase', (await page.textContent('.boot__phrase')).includes('momentos, memórias e amor'));
  await waitBoot(page);
  check('boot termina e o desktop fica ativo', (await page.locator('.os[inert]').count()) === 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}02-desktop.png` });
  check('8 ícones na área de trabalho', (await page.locator('.desk-icon').count()) === 8);
  check('relógio e data na barra', /\d{2}:\d{2}/.test(await page.textContent('.tray__time')));
  check('notificação de boas-vindas', (await page.locator('.toast').count()) === 1);

  // Janelas
  await page.dblclick('.desk-icon[data-app-id="about"]');
  await page.dblclick('.desk-icon[data-app-id="settings"]');
  check('2 janelas abertas', (await page.locator('.window').count()) === 2);
  check('2 botões na barra de tarefas', (await page.locator('.task').count()) === 2);
  check('apenas uma janela ativa', (await page.locator('.window.is-active').count()) === 1);
  await page.click('.window[data-app="about"] .window__titlebar', { position: { x: 120, y: 12 } });
  check('clique foca a janela', (await page.getAttribute('.task:nth-child(1)', 'data-state')) === 'active');

  const aboutBox = await page.locator('.window[data-app="about"]').boundingBox();
  await page.mouse.move(aboutBox.x + 150, aboutBox.y + 14);
  await page.mouse.down();
  await page.mouse.move(aboutBox.x + 350, aboutBox.y + 114, { steps: 6 });
  await page.mouse.up();
  const moved = await page.locator('.window[data-app="about"]').boundingBox();
  check('arrastar move a janela', Math.abs(moved.x - aboutBox.x - 200) <= 2 && Math.abs(moved.y - aboutBox.y - 100) <= 2);

  await page.click('.window[data-app="about"] .win-btn--maximize');
  const max = await page.locator('.window[data-app="about"]').boundingBox();
  check('maximizar preenche a área de trabalho', max.width >= 1270 && max.height >= 740, `${max.width}x${max.height}`);
  await page.screenshot({ path: `${OUT}03-maximized.png` });
  await page.click('.window[data-app="about"] .win-btn--maximize');
  check('restaurar volta ao tamanho', (await page.locator('.window[data-app="about"]').boundingBox()).width < 600);

  await page.click('.window[data-app="about"] .win-btn--minimize');
  check('minimizar esconde a janela', !(await page.locator('.window[data-app="about"]').isVisible()));
  check('janela minimizada marcada na barra', (await page.getAttribute('.task:nth-child(1)', 'data-state')) === 'minimized');
  await page.click('.task:nth-child(1)');
  check('barra de tarefas restaura', await page.locator('.window[data-app="about"]').isVisible());
  await page.click('.task:nth-child(1)');
  check('clicar na ativa minimiza', !(await page.locator('.window[data-app="about"]').isVisible()));
  await page.click('.task:nth-child(1)');

  // Janela de teste múltipla e z-index
  await page.click('.window[data-app="about"] >> text=Abrir janela de teste');
  await page.click('.window[data-app="about"] >> text=Abrir janela de teste');
  check('várias instâncias do teste', (await page.locator('.window[data-app="window-lab"]').count()) === 2);
  await page.screenshot({ path: `${OUT}04-windows.png` });

  // Menu iniciar
  await page.click('.start-button');
  check('menu iniciar abre', await page.locator('.start-menu').isVisible());
  check('menu lista 6 planejados + sistema', (await page.locator('.menu-item').count()) === 10);
  await page.screenshot({ path: `${OUT}05-start-menu.png` });
  await page.click('.menu-item[data-app-id="correio"]');
  check('menu fecha ao escolher', !(await page.locator('.start-menu').isVisible()));
  check('app planejado só avisa', (await page.locator('.window[data-app="correio"]').count()) === 0 && (await page.locator('.toast').count()) >= 1);
  await page.click('.start-button');
  await page.keyboard.press('Escape');
  check('Esc fecha o menu', !(await page.locator('.start-menu').isVisible()));

  // Notificações
  await page.click('.tray__button');
  check('central de notificações abre', await page.locator('.notif-center').isVisible());
  await page.screenshot({ path: `${OUT}06-notifications.png` });
  await page.click('.tray__button');

  // Configurações + persistência
  await page.click('.task[title="Configurações"]');
  await page.click('.wallpaper-thumb:has-text("Noite")');
  check('papel de parede muda', (await page.getAttribute('#desktop', 'data-wallpaper')) === 'noite');
  await page.screenshot({ path: `${OUT}07-settings-dark.png` });
  await page.reload();
  await waitBoot(page);
  check('papel de parede persiste após recarregar', (await page.getAttribute('#desktop', 'data-wallpaper')) === 'noite');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('larios:settings')));
  check('LocalStorage guarda só preferências', stored.wallpaper === 'noite' && Object.keys(stored).length === 6);

  // Desligar
  await page.click('.start-button');
  await page.click('.menu-item--power');
  check('desligar mostra a tela final', await page.locator('.shutdown').isVisible());
  await page.screenshot({ path: `${OUT}08-shutdown.png` });
  await page.click('.shutdown .btn');
  await waitBoot(page);
  check('ligar de novo volta ao desktop', await page.locator('.desk-icon').first().isVisible());

  // Teclado
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => `${document.activeElement?.tagName}.${document.activeElement?.className ?? ''}`);
  check('Tab alcança controles', focused !== 'BODY.' && focused !== 'undefined.', focused);
  await ctx.close();

  /* ------------------------ Movimento reduzido ------------------------- */
  const calm = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const calmPage = await calm.newPage();
  const t0 = Date.now();
  await calmPage.goto(APP_URL);
  await calmPage.waitForSelector('.boot', { state: 'detached', timeout: 10000 });
  check('boot respeita movimento reduzido', (await calmPage.getAttribute('html', 'data-motion')) === 'reduce', `${Date.now() - t0}ms`);
  await calm.close();

  /* ------------------------------ Celular ------------------------------ */
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const mobile = await phone.newPage();
  watch(mobile);
  await mobile.goto(APP_URL);
  await waitBoot(mobile);
  await mobile.waitForTimeout(300);
  await mobile.screenshot({ path: `${OUT}09-mobile-home.png` });
  check('celular: widget de relógio visível', await mobile.locator('.home-widget').isVisible());
  const cols = await mobile.evaluate(() => getComputedStyle(document.querySelector('.desktop__icons')).gridTemplateColumns.split(' ').length);
  check('celular: grade de 3 colunas', cols === 3, String(cols));
  await mobile.tap('.desk-icon[data-app-id="about"]');
  const win = await mobile.locator('.window[data-app="about"]').boundingBox();
  check('celular: janela ocupa a tela', win.width >= 388 && win.height >= 770, `${win.width}x${win.height}`);
  check('celular: sem botão de maximizar', !(await mobile.locator('.win-btn--maximize').isVisible()));
  const closeBox = await mobile.locator('.win-btn--close').boundingBox();
  check('celular: botão fechar com alvo grande', closeBox.width >= 40 && closeBox.height >= 34, `${closeBox.width}x${closeBox.height}`);
  await mobile.screenshot({ path: `${OUT}10-mobile-window.png` });
  await mobile.tap('.win-btn--minimize');
  await mobile.tap('.start-button');
  await mobile.screenshot({ path: `${OUT}11-mobile-start.png` });
  const menu = await mobile.locator('.start-menu').boundingBox();
  check('celular: menu cabe na tela', menu.x >= 0 && menu.x + menu.width <= 390 && menu.y >= 0, JSON.stringify(menu));
  const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check('celular: sem rolagem horizontal', !overflow);
  await phone.close();

  /* ------------------------------ Tablet ------------------------------- */
  const tab = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true });
  const tablet = await tab.newPage();
  watch(tablet);
  await tablet.goto(APP_URL);
  await waitBoot(tablet);
  await tablet.tap('.desk-icon[data-app-id="settings"]');
  await tablet.screenshot({ path: `${OUT}12-tablet.png` });
  check('tablet: toque abre aplicativo', (await tablet.locator('.window[data-app="settings"]').count()) === 1);
  await tab.close();

  check('sem erros no console', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  server.kill();
  spawn('taskkill', ['/pid', String(server.pid), '/t', '/f'], { shell: true, stdio: 'ignore' });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram.`);
process.exit(failed.length ? 1 : 0);
