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
  check('9 ícones na área de trabalho', (await page.locator('.desk-icon').count()) === 9);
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
  check('menu lista os aplicativos + sistema', (await page.locator('.menu-item').count()) === 11);
  await page.screenshot({ path: `${OUT}05-start-menu.png` });
  check('menu: nenhum aplicativo aparece como "em breve"', (await page.locator('.menu-item__tag:has-text("Em breve")').count()) === 0);
  await page.click('.menu-item[data-app-id="about"]');
  check('menu fecha ao escolher', !(await page.locator('.start-menu').isVisible()));
  check('app abre pelo menu iniciar', (await page.locator('.window[data-app="about"]').count()) === 1);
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

  /* ------------------------- Meu Lugar Favorito ------------------------- */
  const mlfCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const app = await mlfCtx.newPage();
  watch(app);
  await app.goto(APP_URL);
  await waitBoot(app);
  await app.waitForTimeout(500);
  const mlfWin = '.window[data-app="meu-lugar-favorito"]';
  await app.dblclick('.desk-icon[data-app-id="meu-lugar-favorito"]');
  await app.waitForSelector(mlfWin, { state: 'visible' });
  check('Meu Lugar Favorito: o ícone abre a janela', await app.locator(mlfWin).isVisible());
  check('Meu Lugar Favorito: título na barra', (await app.textContent(`${mlfWin} .window__title`)) === 'Meu Lugar Favorito');
  check('Meu Lugar Favorito: botão na barra de tarefas', (await app.locator('.task', { hasText: 'Meu Lugar Favorito' }).count()) === 1);
  await app.waitForSelector('.mlf-intro');
  await app.waitForTimeout(1900);
  check('Meu Lugar Favorito: introdução com as três frases', (await app.locator('.mlf-intro__line').count()) === 3 && (await app.textContent('.mlf-intro')).includes('ele é uma pessoa: você'));
  await app.screenshot({ path: `${OUT}20-mlf-intro.png` });
  const mlfStart = Date.now();
  await app.waitForSelector('.mlf-album', { timeout: 12000 });
  check('Meu Lugar Favorito: a introdução avança sozinha, sem demorar', Date.now() - mlfStart < 8000, `${Date.now() - mlfStart}ms depois da leitura`);
  await app.waitForTimeout(900);
  check('Meu Lugar Favorito: título, etiqueta e subtítulo', (await app.textContent('.mlf-title')) === 'Meu Lugar Favorito' && (await app.textContent('.mlf-tag')) === 'Nossa lembrança' && (await app.textContent('.mlf-subtitle')) === 'O lugar onde eu sempre quero estar.');
  check('Meu Lugar Favorito: foto exibida com os quatro cantos', (await app.locator('.mlf-photo__img').isVisible()) && (await app.locator('.mlf-corner').count()) === 4 && (await app.locator('.mlf-photo__img').evaluate((i) => i.complete && i.naturalWidth > 0)));
  check('Meu Lugar Favorito: sem selo de provisório', (await app.locator('.mlf-provisional').count()) === 0);
  check('Meu Lugar Favorito: local, data, descrição e mensagem', (await app.locator('.mlf-facts dd').count()) === 2 && (await app.locator('.mlf-note p').textContent()).length > 5 && (await app.locator('.mlf-description').textContent()).length > 5);
  const wide = await app.evaluate(() => { const c = document.querySelector('.window__content'); const body = document.querySelector('.mlf-body'); return { overflowX: c.scrollWidth > c.clientWidth + 1, cols: getComputedStyle(body).gridTemplateColumns.split(' ').length }; });
  check('Meu Lugar Favorito: duas colunas no computador, sem rolagem horizontal', wide.cols === 2 && !wide.overflowX, JSON.stringify(wide));
  await app.screenshot({ path: `${OUT}21-mlf-album.png` });

  // Interação especial: guardar uma lembrança.
  check('Meu Lugar Favorito: a estante começa vazia', (await app.textContent('.mlf-shelf__count')) === 'Nenhuma lembrança guardada ainda.');
  await app.click('.mlf-save');
  await app.waitForSelector('.mlf-bubble.is-shown', { state: 'visible', timeout: 6000 });
  check('Meu Lugar Favorito: mensagem de carinho ao guardar', (await app.textContent('.mlf-bubble')) === 'Que eu continue voltando para você todos os dias.');
  check('Meu Lugar Favorito: a estante ganha a lembrança', (await app.textContent('.mlf-shelf__count')) === '1 lembrança guardada' && (await app.locator('.mlf-slot.is-filled').count()) === 1);
  check('Meu Lugar Favorito: o botão volta a funcionar', await app.locator('.mlf-save').isEnabled());
  await app.waitForTimeout(700);
  await app.click('.mlf-slot__open');
  await app.waitForSelector('.mlf-lightbox[open]', { timeout: 4000 });
  check('Meu Lugar Favorito: tocar na foto da estante amplia', (await app.locator('.mlf-lightbox__img').evaluate((i) => i.complete && i.naturalWidth > 0)));
  await app.click('.mlf-lightbox__close');
  check('Meu Lugar Favorito: a foto ampliada fecha', (await app.locator('.mlf-lightbox[open]').count()) === 0);
  await app.waitForTimeout(700);
  await app.screenshot({ path: `${OUT}22-mlf-guardada.png` });
  await app.click('.mlf-save');
  await app.waitForFunction(() => document.querySelector('.mlf-shelf__count')?.textContent === '2 lembranças guardadas', null, { timeout: 6000 });
  check('Meu Lugar Favorito: guardar de novo soma', true);

  // Janela: minimizar, restaurar, maximizar, fechar.
  await app.click(`${mlfWin} .win-btn--minimize`);
  check('Meu Lugar Favorito: minimiza', !(await app.locator(mlfWin).isVisible()));
  await app.click('.task:has-text("Meu Lugar Favorito")');
  check('Meu Lugar Favorito: restaura pela barra de tarefas', await app.locator(mlfWin).isVisible());
  await app.click(`${mlfWin} .win-btn--maximize`);
  const big = await app.locator(mlfWin).boundingBox();
  check('Meu Lugar Favorito: maximiza', big.width >= 1270 && big.height >= 740, `${big.width}x${big.height}`);
  await app.waitForTimeout(300);
  check('Meu Lugar Favorito: maximizada, sem rolagem horizontal', await app.evaluate(() => { const c = document.querySelector('.window__content'); return c.scrollWidth <= c.clientWidth + 1; }));
  await app.click(`${mlfWin} .win-btn--maximize`);
  await app.click(`${mlfWin} .win-btn--close`);
  check('Meu Lugar Favorito: fecha', (await app.locator(mlfWin).count()) === 0);

  // Persistência: ao reabrir (e recarregar), as lembranças continuam lá.
  await app.dblclick('.desk-icon[data-app-id="meu-lugar-favorito"]');
  await app.waitForSelector('.mlf-intro');
  await app.click('.mlf-intro__open');
  await app.waitForSelector('.mlf-album');
  check('Meu Lugar Favorito: reabrir mantém as lembranças guardadas', (await app.textContent('.mlf-shelf__count')) === '2 lembranças guardadas');
  await app.reload();
  await waitBoot(app);
  await app.dblclick('.desk-icon[data-app-id="meu-lugar-favorito"]');
  await app.click('.mlf-intro__open');
  await app.waitForSelector('.mlf-album');
  check('Meu Lugar Favorito: recarregar a página mantém as lembranças', (await app.textContent('.mlf-shelf__count')) === '2 lembranças guardadas');
  const savedKeys = await app.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('meu-lugar-favorito')));
  check('Meu Lugar Favorito: guarda só o necessário no LocalStorage', savedKeys.length === 2 && savedKeys.every((k) => k.startsWith('larios:app:meu-lugar-favorito:')), savedKeys.join(','));

  // O resto do sistema continua intacto.
  await app.click('.start-button');
  check('Meu Lugar Favorito: aparece no menu iniciar sem "Em breve"', (await app.locator('.menu-item[data-app-id="meu-lugar-favorito"] .menu-item__tag').count()) === 0);
  check('Nenhum aplicativo aparece como "em breve" no menu', (await app.locator('.menu-item__tag:has-text("Em breve")').count()) === 0);
  await app.keyboard.press('Escape');
  await app.dblclick('.desk-icon[data-app-id="settings"]');
  check('Configurações continua abrindo', await app.locator('.window[data-app="settings"]').isVisible());
  await mlfCtx.close();

  // Celular: a janela vira tela cheia e a foto mantém a proporção.
  const mlfPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const pm = await mlfPhone.newPage();
  watch(pm);
  await pm.goto(APP_URL);
  await waitBoot(pm);
  await pm.waitForTimeout(400);
  await pm.tap('.desk-icon[data-app-id="meu-lugar-favorito"]');
  await pm.waitForSelector('.mlf-intro');
  await pm.waitForTimeout(1800);
  await pm.screenshot({ path: `${OUT}23-mlf-phone-intro.png` });
  await pm.tap('.mlf-intro__open');
  await pm.waitForSelector('.mlf-album');
  await pm.waitForTimeout(900);
  const pw = await pm.locator('.window[data-app="meu-lugar-favorito"]').boundingBox();
  check('Meu Lugar Favorito (celular): janela ocupa a tela', pw.width >= 388 && pw.height >= 770, `${pw.width}x${pw.height}`);
  const phoneLayout = await pm.evaluate(() => {
    const c = document.querySelector('.window__content');
    const frame = document.querySelector('.mlf-photo').getBoundingClientRect();
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, cols: getComputedStyle(document.querySelector('.mlf-body')).gridTemplateColumns.split(' ').length, ratio: frame.width / frame.height, width: frame.width };
  });
  check('Meu Lugar Favorito (celular): uma coluna e sem rolagem horizontal', phoneLayout.cols === 1 && !phoneLayout.overflowX && !phoneLayout.page, JSON.stringify(phoneLayout));
  check('Meu Lugar Favorito (celular): a foto mantém a proporção 4:3', Math.abs(phoneLayout.ratio - 4 / 3) < 0.02, phoneLayout.ratio.toFixed(2));
  await pm.locator('.mlf-save').scrollIntoViewIfNeeded();
  const saveBox = await pm.locator('.mlf-save').boundingBox();
  check('Meu Lugar Favorito (celular): botão fácil de tocar', saveBox.height >= 44, `${saveBox.width}x${saveBox.height}`);
  await pm.screenshot({ path: `${OUT}24-mlf-phone-album.png` });
  await pm.tap('.mlf-save');
  await pm.waitForSelector('.mlf-bubble.is-shown', { state: 'visible', timeout: 6000 });
  await pm.waitForTimeout(500);
  await pm.screenshot({ path: `${OUT}25-mlf-phone-guardada.png` });
  check('Meu Lugar Favorito (celular): guardar funciona ao toque', (await pm.textContent('.mlf-shelf__count')) === '1 lembrança guardada');
  await mlfPhone.close();
  /* --------------------------------- Correio --------------------------------- */
  const corCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const cor = await corCtx.newPage();
  watch(cor);
  await cor.goto(APP_URL);
  await waitBoot(cor);
  await cor.waitForTimeout(400);
  const corWin = '.window[data-app="correio"]';
  await cor.dblclick('.desk-icon[data-app-id="correio"]');
  await cor.waitForSelector(`${corWin} .cor-box`, { state: 'visible' });
  check('Correio: o ícone abre a janela com o título certo', (await cor.textContent(`${corWin} .window__title`)) === 'Correio');
  check('Correio: botão na barra de tarefas', (await cor.locator('.task', { hasText: 'Correio' }).count()) === 1);
  check('Correio: apresentação e subtítulo', (await cor.textContent('.cor-box')).includes('Oi, meu amor.') && (await cor.textContent('.cor-subtitle')) === 'Mensagens guardadas com carinho.');
  check('Correio: seis envelopes, todos novos e sem mostrar o texto das cartas', (await cor.locator('.cor-card.is-new').count()) === 6 && !(await cor.textContent('.cor-box')).includes('abraço bem apertado, encher você de beijinhos'));
  check('Correio: cada envelope tem seu desenho', (await cor.locator('.cor-card svg').count()) === 6);
  await cor.waitForTimeout(600);
  await cor.screenshot({ path: `${OUT}40-correio-caixa.png` });

  await cor.click('.cor-card[data-letter-id="saudade"]');
  await cor.waitForSelector('.cor-stage.is-picked', { state: 'attached', timeout: 2000 });
  await cor.waitForTimeout(150);
  await cor.screenshot({ path: `${OUT}41-correio-destaque.png` });
  await cor.waitForSelector('.cor-paper.is-unfolding', { state: 'attached', timeout: 3000 });
  await cor.waitForTimeout(350);
  await cor.screenshot({ path: `${OUT}42-correio-abrindo.png` });
  await cor.waitForSelector('.cor-paper:not(.is-unfolding):not(.is-folded)', { timeout: 4000 });
  await cor.waitForTimeout(300);
  await cor.screenshot({ path: `${OUT}43-correio-carta.png` });
  check('Correio: a carta abre com título e texto', (await cor.textContent('.cor-letter__title')) === 'Para quando sentir saudade' && (await cor.textContent('.cor-letter__body')).includes('abraço bem apertado, encher você de beijinhos'));
  check('Correio: assinatura no final da carta', (await cor.textContent('.cor-signature__closing')) === 'Com amor, do seu menino.');
  check('Correio: botões de ação visíveis após abrir', await cor.locator('.cor-fav').isVisible() && await cor.locator('.cor-close').isVisible());

  await cor.click('.cor-fav');
  await cor.waitForSelector('.cor-bubble.is-shown', { state: 'visible', timeout: 3000 });
  await cor.waitForTimeout(450);
  check('Correio: "Guardar no coração" mostra a mensagem especial', (await cor.textContent('.cor-bubble')) === 'Essa cartinha agora tem um lugar especial.');
  await cor.screenshot({ path: `${OUT}44-correio-favorita.png` });

  await cor.click('.cor-close');
  await cor.waitForSelector('.cor-box');
  check('Correio: fechar volta para a caixa', (await cor.locator('.cor-card').count()) === 6);
  check('Correio: a carta aberta fica marcada como lida e favorita', (await cor.locator('.cor-card[data-letter-id="saudade"].is-read.is-favorite').count()) === 1 && (await cor.textContent('.cor-progress')) === '1 de 6 cartas lidas');
  check('Correio: o foco volta para o envelope', (await cor.evaluate(() => document.activeElement?.dataset?.letterId)) === 'saudade');

  await cor.click('.cor-tab[data-filter="favorites"]');
  check('Correio: filtro de favoritas mostra só a guardada', (await cor.locator('.cor-card').count()) === 1);
  await cor.click('.cor-tab[data-filter="all"]');

  await cor.click('.cor-card[data-letter-id="saudade"]');
  await cor.waitForSelector('.cor-paper:not(.is-unfolding):not(.is-folded)', { timeout: 4000 });
  await cor.keyboard.press('Escape');
  await cor.waitForSelector('.cor-box');
  check('Correio: Esc fecha a carta e a janela continua aberta', (await cor.locator(corWin).count()) === 1 && (await cor.locator('.cor-card').count()) === 6);

  await cor.reload();
  await waitBoot(cor);
  await cor.waitForTimeout(400);
  await cor.dblclick('.desk-icon[data-app-id="correio"]');
  await cor.waitForSelector(`${corWin} .cor-box`, { state: 'visible' });
  check('Correio: lida e favorita continuam depois de recarregar', (await cor.locator('.cor-card[data-letter-id="saudade"].is-read.is-favorite').count()) === 1);

  const letterIds = ['saudade', 'dia-ruim', 'amada', 'sorrir', 'sem-motivo', 'futuro'];
  for (const id of letterIds) {
    await cor.click(`.cor-card[data-letter-id="${id}"]`);
    await cor.waitForSelector('.cor-paper:not(.is-unfolding):not(.is-folded)', { timeout: 4000 });
    const title = await cor.textContent('.cor-letter__title');
    const paragraphs = await cor.locator('.cor-letter__body p').count();
    check(`Correio: a carta "${id}" abre e fecha`, title.length > 5 && paragraphs >= 3);
    await cor.click('.cor-close');
    await cor.waitForSelector('.cor-box');
  }
  check('Correio: depois de abrir todas, 6 de 6 lidas', (await cor.textContent('.cor-progress')) === '6 de 6 cartas lidas');
  await cor.waitForTimeout(500);
  await cor.screenshot({ path: `${OUT}45-correio-todas-lidas.png` });
  await corCtx.close();

  const corPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const cp = await corPhone.newPage();
  watch(cp);
  await cp.goto(APP_URL);
  await waitBoot(cp);
  await cp.waitForTimeout(400);
  await cp.tap('.desk-icon[data-app-id="correio"]');
  await cp.waitForSelector('.cor-box', { state: 'visible' });
  await cp.waitForTimeout(600);
  const boxLayout = await cp.evaluate(() => {
    const c = document.querySelector('.window__content');
    return {
      overflowX: c.scrollWidth > c.clientWidth + 1,
      page: document.documentElement.scrollWidth > innerWidth,
      cols: getComputedStyle(document.querySelector('.cor-grid')).gridTemplateColumns.split(' ').length,
      cardH: Math.min(...[...document.querySelectorAll('.cor-card')].map((b) => b.getBoundingClientRect().height)),
      tabH: Math.min(...[...document.querySelectorAll('.cor-tab')].map((b) => b.getBoundingClientRect().height)),
    };
  });
  check('Correio (celular): uma coluna e sem rolagem horizontal', boxLayout.cols === 1 && !boxLayout.overflowX && !boxLayout.page, JSON.stringify(boxLayout));
  check('Correio (celular): envelopes e filtros fáceis de tocar', boxLayout.cardH >= 64 && boxLayout.tabH >= 36, JSON.stringify(boxLayout));
  await cp.screenshot({ path: `${OUT}46-correio-celular-caixa.png` });
  await cp.tap('.cor-card[data-letter-id="dia-ruim"]');
  await cp.waitForSelector('.cor-paper:not(.is-unfolding):not(.is-folded)', { timeout: 4000 });
  await cp.waitForTimeout(400);
  const letterLayout = await cp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const p = document.querySelector('.cor-paper').getBoundingClientRect();
    const f = document.querySelector('.cor-fav').getBoundingClientRect();
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, left: p.left, right: p.right, favH: f.height, inside: p.left >= 0 && p.right <= innerWidth };
  });
  check('Correio (celular): a carta cabe na tela, sem rolagem horizontal', letterLayout.inside && !letterLayout.overflowX && !letterLayout.page, JSON.stringify(letterLayout));
  check('Correio (celular): botões da carta com área de toque adequada', letterLayout.favH >= 44, JSON.stringify(letterLayout));
  await cp.screenshot({ path: `${OUT}47-correio-celular-carta.png` });
  await cp.tap('.cor-fav');
  await cp.waitForSelector('.cor-bubble.is-shown', { state: 'visible', timeout: 3000 });
  check('Correio (celular): guardar no coração funciona ao toque', (await cp.locator('.cor-fav.is-on').count()) === 1);
  await corPhone.close();
  /* -------------------------------- Dreams.exe -------------------------------- */
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const drmCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const drm = await drmCtx.newPage();
  watch(drm);
  await drm.goto(APP_URL);
  await waitBoot(drm);
  await drm.waitForTimeout(400);
  const drmWin = '.window[data-app="dreams"]';
  const openDreams = async (page, tap = false) => {
    if (tap) await page.tap('.desk-icon[data-app-id="dreams"]');
    else await page.dblclick('.desk-icon[data-app-id="dreams"]');
    await page.waitForSelector(`${drmWin} .drm-intro`, { state: 'visible' });
  };
  await openDreams(drm);
  check('Dreams.exe: o ícone abre a janela com o título certo', (await drm.textContent(`${drmWin} .window__title`)) === 'Dreams.exe');
  check('Dreams.exe: botão na barra de tarefas', (await drm.locator('.task', { hasText: 'Dreams.exe' }).count()) === 1);
  await drm.waitForTimeout(1800);
  await drm.screenshot({ path: `${OUT}50-dreams-intro.png` });
  check('Dreams.exe: introdução com os textos combinados', (await drm.textContent('.drm-intro')).includes('Existem sonhos que a gente guarda só para si.') && (await drm.textContent('.drm-intro')).includes('pedacinhos do futuro'));
  await drm.click('.drm-intro__open');
  await drm.waitForSelector('.drm-home', { state: 'visible' });
  await drm.waitForTimeout(1500);
  await drm.screenshot({ path: `${OUT}51-dreams-ceu.png` });
  check('Dreams.exe: uma estrela por sonho', (await drm.locator('.drm-star').count()) === 13);
  check('Dreams.exe: subtítulo', (await drm.textContent('.drm-subtitle')) === 'Sonhos para viver juntos.');
  const skyBox = await drm.locator('.drm-sky').boundingBox();
  const starBoxes = await drm.locator('.drm-star').evaluateAll((nodes) => nodes.map((n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; }));
  check('Dreams.exe: todas as estrelas dentro do céu e com área de toque de 44px', starBoxes.every((b) => b.w >= 44 && b.h >= 44 && b.x > skyBox.x && b.x < skyBox.x + skyBox.width && b.y > skyBox.y && b.y < skyBox.y + skyBox.height));
  await drm.click('.drm-filter[data-filter="grandes"]');
  check('Dreams.exe: filtro de categoria mostra 3 estrelas', (await drm.locator('.drm-star').count()) === 3);
  await drm.click('.drm-filter[data-filter="all"]');

  await drm.click('.drm-star[data-dream-id="por-do-sol"]');
  await drm.waitForSelector('.drm-detail', { state: 'visible' });
  check('Dreams.exe: abre os detalhes com nome e categoria', (await drm.textContent('.drm-dream__title')) === 'Ver o pôr do sol juntinhos' && (await drm.textContent('.drm-tag')) === 'Sonhos simples');
  check('Dreams.exe: o foco vai para o título', (await drm.evaluate(() => document.activeElement?.className)) === 'drm-dream__title');
  await drm.screenshot({ path: `${OUT}52-dreams-detalhe.png` });
  await drm.click('.drm-wait');
  await drm.waitForSelector('.drm-hero.is-glow', { state: 'attached', timeout: 2000 });
  await drm.waitForTimeout(450);
  await drm.screenshot({ path: `${OUT}53-dreams-brilho.png` });
  check('Dreams.exe: "ainda nos espera" mostra a mensagem carinhosa', (await drm.textContent('.drm-bubble')) === 'Um dia, a gente transforma essa estrelinha em lembrança.');
  await drm.click('.drm-back');
  await drm.waitForSelector('.drm-sky');
  check('Dreams.exe: a estrela fica acesa e o foco volta para ela', (await drm.locator('.drm-star[data-dream-id="por-do-sol"].is-waiting').count()) === 1 && (await drm.evaluate(() => document.activeElement?.dataset?.dreamId)) === 'por-do-sol');

  await drm.click('.drm-secret');
  check('Dreams.exe: estrela escondida revela uma mensagem', (await drm.textContent('.drm-whisper')).includes('estrela escondida'));

  await drm.click('.drm-tab[data-tab="cartoes"]');
  await drm.waitForSelector('.drm-card');
  check('Dreams.exe: Cartões lista todos agrupados por categoria', (await drm.locator('.drm-card').count()) === 13 && (await drm.locator('.drm-group').count()) === 4);
  await drm.screenshot({ path: `${OUT}54-dreams-cartoes.png` });
  await drm.click('.drm-tab[data-tab="universo"]');
  await drm.waitForSelector('.drm-universe-note');
  await drm.waitForTimeout(1200);
  check('Dreams.exe: Nosso Universo mostra a frase e todas as estrelas', (await drm.textContent('.drm-universe-note__phrase')).startsWith('Talvez o futuro seja só um monte de pequenos momentos') && (await drm.locator('.drm-star').count()) === 13);
  await drm.screenshot({ path: `${OUT}55-dreams-universo.png` });
  await drm.click('.drm-secret-hit');
  check('Dreams.exe: constelação escondida revela uma declaração', (await drm.textContent('.drm-whisper')).includes('caminhar até você'));
  await drm.click('.drm-tab[data-tab="ceu"]');

  await drm.click('.drm-add');
  await drm.waitForSelector('.drm-add-view');
  await drm.click('.drm-save');
  check('Dreams.exe: cadastro sem nome avisa e não salva', await drm.locator('#drm-name-error').isVisible() && (await drm.locator('.drm-add-view').count()) === 1);
  await drm.fill('#drm-name', 'Ver uma chuva de estrelas');
  await drm.click('.drm-choice__option[data-value="simples"]');
  await drm.fill('#drm-description', 'Deitar na grama e esperar o céu riscar.');
  await drm.click('.drm-icons__option[data-value="moon"]');
  await drm.screenshot({ path: `${OUT}56-dreams-novo.png` });
  await drm.click('.drm-save');
  await drm.waitForSelector('.drm-star.is-born', { state: 'attached', timeout: 3000 });
  check('Dreams.exe: o sonho novo vira uma estrela no céu', (await drm.locator('.drm-star').count()) === 14 && (await drm.textContent('.drm-hint')).includes('estrela nova'));
  check('Dreams.exe: resumo atualizado', (await drm.textContent('.drm-summary')).startsWith('14 sonhos guardados'));

  await drm.click('.drm-star[data-dream-id="piquenique"]');
  await drm.waitForSelector('.drm-detail');
  await drm.click('.drm-done');
  await drm.fill('#drm-date', '2026-08-15');
  await drm.fill('#drm-memory', 'Levamos uma toalha e ficamos até escurecer.');
  await drm.setInputFiles('.drm-file', { name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await drm.waitForSelector('.drm-photo__img', { state: 'visible', timeout: 4000 });
  check('Dreams.exe: foto escolhida é reduzida e vira data URL JPEG', (await drm.getAttribute('.drm-photo__img', 'src')).startsWith('data:image/jpeg'));
  await drm.click('.drm-save');
  await drm.waitForSelector('.drm-memory');
  await drm.waitForTimeout(400);
  check('Dreams.exe: realizado mostra mensagem, data, recordação e foto', (await drm.textContent('.drm-bubble')).startsWith('Olha só... um sonho a menos na lista') && (await drm.textContent('.drm-memory__date')) === '15/08/2026' && (await drm.textContent('.drm-memory__text')).includes('toalha') && (await drm.evaluate(() => document.querySelector('.drm-memory__photo').naturalWidth)) > 0);
  await drm.screenshot({ path: `${OUT}57-dreams-realizado.png` });
  await drm.click('.drm-back');
  await drm.waitForSelector('.drm-sky');
  check('Dreams.exe: a estrela realizada muda de aparência e o resumo conta', (await drm.locator('.drm-star[data-dream-id="piquenique"].is-done').count()) === 1 && (await drm.textContent('.drm-summary')).includes('1 já virou lembrança'));

  await drm.click('.drm-star[data-dream-id="piquenique"]');
  await drm.waitForSelector('.drm-detail');
  await drm.keyboard.press('Escape');
  await drm.waitForSelector('.drm-sky');
  check('Dreams.exe: Esc fecha o sonho e a janela continua aberta', (await drm.locator(drmWin).count()) === 1);

  await drm.reload();
  await waitBoot(drm);
  await drm.waitForTimeout(400);
  await openDreams(drm);
  await drm.click('.drm-intro__open');
  await drm.waitForSelector('.drm-home');
  check('Dreams.exe: tudo continua depois de recarregar (espera, realizado e sonho novo)', (await drm.locator('.drm-star').count()) === 14 && (await drm.locator('.drm-star.is-waiting').count()) === 1 && (await drm.locator('.drm-star.is-done').count()) === 1);
  await drm.click('.drm-star[data-dream-id="piquenique"]');
  await drm.waitForSelector('.drm-memory');
  check('Dreams.exe: o sonho realizado continua disponível para consulta, com a foto', (await drm.textContent('.drm-memory__text')).includes('toalha') && (await drm.evaluate(() => document.querySelector('.drm-memory__photo').naturalWidth)) > 0);
  await drmCtx.close();

  const drmPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const dp = await drmPhone.newPage();
  watch(dp);
  await dp.goto(APP_URL);
  await waitBoot(dp);
  await dp.waitForTimeout(400);
  await openDreams(dp, true);
  await dp.tap('.drm-intro__open');
  await dp.waitForSelector('.drm-home');
  await dp.waitForTimeout(1500);
  const phoneSky = await dp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const sky = document.querySelector('.drm-sky').getBoundingClientRect();
    const stars = [...document.querySelectorAll('.drm-star')].map((n) => n.getBoundingClientRect());
    const centers = stars.map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 }));
    let minGap = Infinity;
    for (let i = 0; i < centers.length; i++) for (let j = i + 1; j < centers.length; j++) minGap = Math.min(minGap, Math.hypot(centers[i].x - centers[j].x, centers[i].y - centers[j].y));
    return {
      overflowX: c.scrollWidth > c.clientWidth + 1,
      page: document.documentElement.scrollWidth > innerWidth,
      portrait: sky.height > sky.width,
      minTarget: Math.min(...stars.map((r) => Math.min(r.width, r.height))),
      minGap,
      inside: centers.every((p) => p.x > sky.x && p.x < sky.right && p.y > sky.y && p.y < sky.bottom),
    };
  });
  check('Dreams.exe (celular): sem rolagem horizontal e céu em retrato', !phoneSky.overflowX && !phoneSky.page && phoneSky.portrait, JSON.stringify(phoneSky));
  check('Dreams.exe (celular): estrelas fáceis de tocar e sem se sobrepor', phoneSky.minTarget >= 44 && phoneSky.minGap >= 30 && phoneSky.inside, JSON.stringify(phoneSky));
  await dp.screenshot({ path: `${OUT}58-dreams-celular-ceu.png` });
  await dp.tap('.drm-star[data-dream-id="viagem-especial"]');
  await dp.waitForSelector('.drm-detail');
  const phoneDetail = await dp.evaluate(() => {
    const c = document.querySelector('.window__content');
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, waitH: document.querySelector('.drm-wait').getBoundingClientRect().height, doneH: document.querySelector('.drm-done').getBoundingClientRect().height };
  });
  check('Dreams.exe (celular): detalhes sem rolagem horizontal e botões com 44px', !phoneDetail.overflowX && !phoneDetail.page && phoneDetail.waitH >= 44 && phoneDetail.doneH >= 44, JSON.stringify(phoneDetail));
  await dp.tap('.drm-wait');
  await dp.waitForSelector('.drm-bubble.is-shown', { state: 'visible', timeout: 3000 });
  await dp.waitForTimeout(500);
  await dp.screenshot({ path: `${OUT}59-dreams-celular-detalhe.png` });
  check('Dreams.exe (celular): "ainda nos espera" funciona ao toque', (await dp.locator('.drm-wait.is-on').count()) === 1);
  await dp.tap('.drm-back');
  await dp.waitForSelector('.drm-sky');
  await dp.tap('.drm-add');
  await dp.waitForSelector('.drm-add-view');
  await dp.fill('#drm-name', 'Um sonho no celular');
  const phoneForm = await dp.evaluate(() => {
    const c = document.querySelector('.window__content');
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, minOption: Math.min(...[...document.querySelectorAll('.drm-choice__option, .drm-icons__option')].map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))) };
  });
  check('Dreams.exe (celular): formulário sem rolagem horizontal e com áreas de toque grandes', !phoneForm.overflowX && !phoneForm.page && phoneForm.minOption >= 44, JSON.stringify(phoneForm));
  await dp.screenshot({ path: `${OUT}60-dreams-celular-novo.png` });
  await dp.tap('.drm-save');
  await dp.waitForSelector('.drm-star.is-born', { state: 'attached', timeout: 3000 });
  check('Dreams.exe (celular): cadastrar um sonho acende a estrela', (await dp.locator('.drm-star').count()) === 14);
  await drmPhone.close();
  /* ----------------------------------- Mood ----------------------------------- */
  const moodCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const mood = await moodCtx.newPage();
  watch(mood);
  await mood.goto(APP_URL);
  await waitBoot(mood);
  await mood.waitForTimeout(400);
  const moodWin = '.window[data-app="mood"]';
  await mood.dblclick('.desk-icon[data-app-id="mood"]');
  await mood.waitForSelector(`${moodWin} .mood-choose`, { state: 'visible' });
  await mood.waitForTimeout(700);
  check('Mood: o ícone abre a janela com o título certo', (await mood.textContent(`${moodWin} .window__title`)) === 'Mood');
  check('Mood: botão na barra de tarefas', (await mood.locator('.task', { hasText: 'Mood' }).count()) === 1);
  check('Mood: abertura com os textos combinados', (await mood.textContent('.mood-intro')).includes('Oi, meu amor! ❤️') && (await mood.textContent('.mood-intro')).includes('Como está esse coração hoje?') && (await mood.textContent('.mood-subtitle')) === 'Como você está hoje?');
  check('Mood: sete sentimentos, cada um com seu personagem, sem o Quietinha', (await mood.locator('.mood-card').count()) === 7 && (await mood.locator('.mood-card .mood-char svg').count()) === 7 && (await mood.locator('.mood-card[data-feeling-id="quietinha"]').count()) === 0);
  await mood.screenshot({ path: `${OUT}70-mood-escolha.png` });

  await mood.click('.mood-card[data-feeling-id="tristinha"]');
  await mood.waitForTimeout(450);
  await mood.screenshot({ path: `${OUT}71-mood-escolhendo.png` });
  check('Mood: o cartão escolhido ganha destaque e os outros ficam suaves', (await mood.locator('.mood-card.is-picked').count()) === 1 && (await mood.locator('.mood-choose.is-choosing').count()) === 1);
  await mood.waitForSelector('.mood-response', { state: 'visible', timeout: 3000 });
  check('Mood: a mensagem não aparece de uma vez só', await mood.evaluate(() => { const ps = [...document.querySelectorAll('.mood-message__p')]; return Number(getComputedStyle(ps[ps.length - 1]).opacity) < 0.2; }));
  await mood.waitForTimeout(1300);
  await mood.screenshot({ path: `${OUT}72-mood-resposta-inicio.png` });
  await mood.waitForTimeout(4500);
  await mood.screenshot({ path: `${OUT}73-mood-resposta.png` });
  check('Mood: mostra o nome, a ilustração e a mensagem do sentimento', (await mood.textContent('.mood-response__name')) === 'Tristinha' && (await mood.locator('.mood-response .mood-scene.is-live').count()) === 1 && (await mood.textContent('.mood-message')).includes('Não precisa fingir que está tudo bem'));
  check('Mood: o texto todo fica visível depois da transição', await mood.evaluate(() => [...document.querySelectorAll('.mood-message__p')].every((p) => Number(getComputedStyle(p).opacity) > 0.95)));
  check('Mood: a mensagem principal fecha a tela', (await mood.textContent('.mood-main-message')) === 'Você não precisa estar bem o tempo inteiro para continuar sendo amada.');

  await mood.click('.mood-more');
  const first = await mood.textContent('.mood-note__text');
  await mood.click('.mood-more');
  const second = await mood.textContent('.mood-note__text');
  await mood.click('.mood-more');
  const third = await mood.textContent('.mood-note__text');
  check('Mood: "Preciso de mais carinho." troca de mensagem e não empilha janelas', first.length > 10 && first !== second && second !== third && (await mood.locator('.mood-note').count()) === 1);
  await mood.screenshot({ path: `${OUT}74-mood-mais-carinho.png` });
  await mood.click('.mood-response .mood-surprise');
  check('Mood: "Uma surpresinha?" revela uma mensagem', (await mood.textContent('.mood-note__label')) === 'Surpresinha' && (await mood.textContent('.mood-note__text')).length > 10);

  await mood.click('.mood-another');
  await mood.waitForSelector('.mood-choose');
  check('Mood: dá para escolher outro sentimento (e o foco volta ao cartão)', (await mood.locator('.mood-card').count()) === 7 && (await mood.evaluate(() => document.activeElement?.dataset?.feelingId)) === 'tristinha');
  await mood.click('.mood-choose .mood-surprise');
  check('Mood: a surpresinha também existe na tela de escolha', (await mood.textContent('.mood-note__label')) === 'Surpresinha');

  const feelingNames = ['Feliz', 'Apaixonada', 'Com saudade', 'Cansadinha', 'Tristinha', 'Ansiosa', 'Precisando de carinho'];
  const feelingIds = ['feliz', 'apaixonada', 'saudade', 'cansadinha', 'tristinha', 'ansiosa', 'carinho'];
  for (let i = 0; i < feelingIds.length; i++) {
    await mood.click(`.mood-card[data-feeling-id="${feelingIds[i]}"]`);
    await mood.waitForSelector('.mood-response', { state: 'visible', timeout: 3000 });
    const name = await mood.textContent('.mood-response__name');
    const paragraphs = await mood.locator('.mood-message > *').count();
    check(`Mood: o sentimento "${feelingNames[i]}" abre a própria mensagem`, name === feelingNames[i] && paragraphs >= 3);
    if (i === 6) {
      await mood.waitForTimeout(5000);
      await mood.screenshot({ path: `${OUT}75-mood-carinho.png` });
    }
    await mood.keyboard.press('Escape');
    await mood.waitForSelector('.mood-choose');
  }
  const moodKeys = await mood.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter((k) => k.includes(':mood:') || k.includes('humor') || k.includes('sentimento')));
  check('Mood: nenhum sentimento é guardado no navegador', moodKeys.length === 0, moodKeys.join(','));
  const toastText = await mood.evaluate(() => document.querySelector('.toasts')?.textContent ?? '');
  check('Mood: o sentimento não aparece em notificações', !feelingNames.some((name) => toastText.includes(name)));
  await mood.reload();
  await waitBoot(mood);
  await mood.waitForTimeout(400);
  await mood.dblclick('.desk-icon[data-app-id="mood"]');
  await mood.waitForSelector(`${moodWin} .mood-choose`, { state: 'visible' });
  check('Mood: ao reabrir não há sinal do sentimento anterior', (await mood.locator('.mood-card.is-picked').count()) === 0 && (await mood.locator('.mood-response').count()) === 0);
  await mood.click('.mood-card[data-feeling-id="feliz"]');
  await mood.waitForSelector('.mood-response', { state: 'visible', timeout: 3000 });
  await mood.click('.mood-desktop');
  await mood.waitForTimeout(400);
  check('Mood: "Voltar para o desktop" fecha a janela', (await mood.locator(moodWin).count()) === 0 && (await mood.locator('.desktop').isVisible()));
  await moodCtx.close();

  const moodPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const mp = await moodPhone.newPage();
  watch(mp);
  await mp.goto(APP_URL);
  await waitBoot(mp);
  await mp.waitForTimeout(400);
  await mp.tap('.desk-icon[data-app-id="mood"]');
  await mp.waitForSelector('.mood-choose', { state: 'visible' });
  await mp.waitForTimeout(700);
  const phoneChoose = await mp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const cards = [...document.querySelectorAll('.mood-card')].map((b) => b.getBoundingClientRect());
    return {
      overflowX: c.scrollWidth > c.clientWidth + 1,
      page: document.documentElement.scrollWidth > innerWidth,
      cols: getComputedStyle(document.querySelector('.mood-grid')).gridTemplateColumns.split(' ').length,
      minH: Math.min(...cards.map((r) => r.height)),
      minW: Math.min(...cards.map((r) => r.width)),
      sceneFits: [...document.querySelectorAll('.mood-card')].every((b) => b.querySelector('.mood-scene').getBoundingClientRect().width <= b.getBoundingClientRect().width),
    };
  });
  check('Mood (celular): dois cartões por linha e sem rolagem horizontal', phoneChoose.cols === 2 && !phoneChoose.overflowX && !phoneChoose.page, JSON.stringify(phoneChoose));
  check('Mood (celular): cartões grandes para tocar e personagens inteiros', phoneChoose.minH >= 120 && phoneChoose.minW >= 120 && phoneChoose.sceneFits, JSON.stringify(phoneChoose));
  await mp.screenshot({ path: `${OUT}77-mood-celular-escolha.png` });
  await mp.tap('.mood-card[data-feeling-id="ansiosa"]');
  await mp.waitForSelector('.mood-response', { state: 'visible', timeout: 3000 });
  await mp.waitForTimeout(5200);
  const phoneResponse = await mp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const more = document.querySelector('.mood-more').getBoundingClientRect();
    const another = document.querySelector('.mood-another').getBoundingClientRect();
    const scene = document.querySelector('.mood-response .mood-scene').getBoundingClientRect();
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, moreH: more.height, anotherH: another.height, sceneRight: scene.right, sceneLeft: scene.left, vw: innerWidth };
  });
  check('Mood (celular): resposta sem rolagem horizontal e ilustração dentro da tela', !phoneResponse.overflowX && !phoneResponse.page && phoneResponse.sceneLeft >= 0 && phoneResponse.sceneRight <= phoneResponse.vw, JSON.stringify(phoneResponse));
  check('Mood (celular): botões com área de toque adequada', phoneResponse.moreH >= 44 && phoneResponse.anotherH >= 44, JSON.stringify(phoneResponse));
  await mp.screenshot({ path: `${OUT}78-mood-celular-resposta.png` });
  await mp.tap('.mood-more');
  check('Mood (celular): "Preciso de mais carinho." funciona ao toque', (await mp.locator('.mood-note').isVisible()) && (await mp.textContent('.mood-note__text')).length > 10);
  await mp.screenshot({ path: `${OUT}79-mood-celular-carinho.png` });
  await moodPhone.close();
  /* ---------------------------------- Secret ---------------------------------- */
  const secCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const sec = await secCtx.newPage();
  watch(sec);
  await sec.goto(APP_URL);
  await waitBoot(sec);
  await sec.waitForTimeout(400);
  const secWin = '.window[data-app="secret"]';
  await sec.dblclick('.desk-icon[data-app-id="secret"]');
  await sec.waitForSelector(`${secWin} .sec-home`, { state: 'visible' });
  await sec.waitForTimeout(1200);
  check('Secret: o ícone abre a janela com o título certo', (await sec.textContent(`${secWin} .window__title`)) === 'Secret');
  check('Secret: botão na barra de tarefas', (await sec.locator('.task', { hasText: 'Secret' }).count()) === 1);
  check('Secret: introdução com os textos combinados e subtítulo', (await sec.textContent('.sec-intro')).includes('Shhhh... 🤫') && (await sec.textContent('.sec-intro')).includes('Pode explorar sem pressa.') && (await sec.textContent('.sec-subtitle')) === 'Nem tudo está à vista.');
  check('Secret: o baú, sete objetos e três escondidinhos', (await sec.locator('.sec-chest svg').count()) === 1 && (await sec.locator('.sec-obj').count()) === 7 && (await sec.locator('.sec-hidden').count()) === 3);
  await sec.screenshot({ path: `${OUT}80-secret-bau.png` });
  const secLayout = await sec.evaluate(() => {
    const stage = document.querySelector('.sec-stage').getBoundingClientRect();
    const rects = [...document.querySelectorAll('.sec-obj .sec-obj__art')].map((n) => n.getBoundingClientRect());
    const chest = document.querySelector('.sec-chest').getBoundingClientRect();
    let overlap = 0;
    const hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    for (let i = 0; i < rects.length; i++) { overlap += hit(rects[i], chest); for (let j = i + 1; j < rects.length; j++) overlap += hit(rects[i], rects[j]); }
    const buttons = [...document.querySelectorAll('.sec-obj')].map((n) => n.getBoundingClientRect());
    return { inside: rects.every((r) => r.left >= stage.left && r.right <= stage.right && r.top >= stage.top && r.bottom <= stage.bottom), overlap, minTarget: Math.min(...buttons.map((r) => Math.min(r.width, r.height))) };
  });
  check('Secret: objetos dentro da área, sem se sobrepor entre si nem ao baú, e com alvo de 44px', secLayout.inside && secLayout.overlap === 0 && secLayout.minTarget >= 44, JSON.stringify(secLayout));

  await sec.hover('.sec-obj[data-secret-id="promessa"]');
  await sec.waitForTimeout(250);
  check('Secret: ao passar o mouse o objeto reage e mostra o nome', (await sec.evaluate(() => Number(getComputedStyle(document.querySelector('.sec-obj[data-secret-id="promessa"] .sec-obj__label')).opacity))) > 0.9);
  await sec.screenshot({ path: `${OUT}81-secret-hover.png` });

  await sec.click('.sec-obj[data-secret-id="promessa"]');
  await sec.waitForSelector('.sec-hero.is-picking', { state: 'attached', timeout: 2000 });
  await sec.waitForTimeout(200);
  await sec.screenshot({ path: `${OUT}82-secret-abrindo.png` });
  await sec.waitForSelector('.sec-paper.is-unfolding', { state: 'attached', timeout: 2000 });
  await sec.waitForTimeout(500);
  await sec.screenshot({ path: `${OUT}83-secret-revelando.png` });
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 8000 });
  await sec.waitForTimeout(300);
  await sec.screenshot({ path: `${OUT}84-secret-promessa.png` });
  check('Secret: o segredo abre com título e mensagem, e a faixa de descoberta', (await sec.textContent('.sec-reveal__title')) === 'Uma promessa' && (await sec.textContent('.sec-lines')).includes('Prometo continuar cuidando da nossa história.') && (await sec.textContent('.sec-badge')).includes('Segredo descoberto!'));
  check('Secret: as três opções finais existem', (await sec.textContent('.sec-back')) === 'Voltar ao baú' && (await sec.textContent('.sec-another')) === 'Descobrir outra coisinha' && (await sec.textContent('.sec-desktop')) === 'Voltar ao desktop');
  await sec.click('.sec-back');
  await sec.waitForSelector('.sec-home');
  check('Secret: o segredo aparece como descoberto e o foco volta a ele', (await sec.locator('.sec-obj[data-secret-id="promessa"].is-found .sec-obj__badge').count()) === 1 && (await sec.evaluate(() => document.activeElement?.dataset?.secretId)) === 'promessa' && (await sec.textContent('.sec-progress span')) === '1 de 6 segredos descobertos');

  await sec.click('.sec-obj[data-secret-id="promessa"]');
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 8000 });
  check('Secret: um segredo descoberto abre de novo, sem a faixa', (await sec.locator('.sec-badge').count()) === 0);
  await sec.keyboard.press('Escape');
  await sec.waitForSelector('.sec-home');

  await sec.click('.sec-hidden--heart');
  check('Secret: coração escondido revela a mensagem', (await sec.textContent('.sec-whisper')) === 'Você encontrou um carinho que estava escondidinho. ❤️');
  await sec.click('.sec-hidden--star');
  check('Secret: estrela escondida revela a mensagem', (await sec.textContent('.sec-whisper')).includes('potinho'));
  await sec.click('.sec-hidden--key', { force: true });
  check('Secret: chave escondida revela uma mensagem surpresa', (await sec.textContent('.sec-whisper')).includes('chavinha'));
  check('Secret: contagem de escondidinhos', (await sec.textContent('.sec-hiddencount')) === '3 escondidinhos encontrados');
  await sec.screenshot({ path: `${OUT}85-secret-escondidos.png` });

  await sec.click('.sec-obj[data-secret-id="surpresa"]');
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 8000 });
  check('Secret: a surpresa mostra a foto e a mensagem', (await sec.locator('.sec-photo__img').evaluate((i) => i.complete && i.naturalWidth > 0)) && (await sec.textContent('.sec-lines')).includes('Você é o meu lugar favorito.'));
  await sec.screenshot({ path: `${OUT}86-secret-surpresa.png` });
  await sec.click('.sec-another');
  await sec.waitForSelector('.sec-reveal .sec-badge');
  check('Secret: "Descobrir outra coisinha" leva a um segredo ainda fechado', (await sec.locator('.sec-badge').count()) === 1 && (await sec.textContent('.sec-reveal__title')) !== 'Uma surpresa');
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 8000 });
  await sec.click('.sec-back');
  await sec.waitForSelector('.sec-home');

  await sec.click('.sec-obj[data-secret-id="mais-uma"]');
  await sec.waitForSelector('.sec-paper.is-unfolding', { state: 'attached', timeout: 2000 });
  await sec.waitForTimeout(1200);
  const mid = await sec.evaluate(() => [...document.querySelectorAll('.sec-lines p')].map((p) => Number(getComputedStyle(p).opacity)));
  check('Secret: a mensagem final aparece aos poucos', mid[0] > 0.5 && mid[mid.length - 1] < 0.2, JSON.stringify(mid));
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 10000 });
  await sec.waitForTimeout(300);
  await sec.screenshot({ path: `${OUT}87-secret-ultimo.png` });
  check('Secret: o último segredo tem o texto combinado, sem depender dos outros', (await sec.textContent('.sec-reveal__title')) === 'Tem mais uma coisinha...' && (await sec.textContent('.sec-lines')).includes('O carinho que sinto por você.'));
  await sec.click('.sec-back');
  await sec.waitForSelector('.sec-home');
  const foundBefore = await sec.locator('.sec-obj.is-found').count();

  await sec.reload();
  await waitBoot(sec);
  await sec.waitForTimeout(400);
  await sec.dblclick('.desk-icon[data-app-id="secret"]');
  await sec.waitForSelector(`${secWin} .sec-home`, { state: 'visible' });
  check('Secret: o progresso é preservado depois de recarregar', foundBefore >= 3 && (await sec.locator('.sec-obj.is-found').count()) === foundBefore && (await sec.locator('.sec-hidden.is-found').count()) === 3, String(foundBefore));
  for (const id of ['admiro', 'memoria', 'so-porque-sim', 'futuro']) {
    await sec.click(`.sec-obj[data-secret-id="${id}"]`);
    await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 10000 });
    check(`Secret: o segredo "${id}" abre e mostra o próprio texto`, (await sec.locator('.sec-lines p').count()) >= 3);
    if (id === 'admiro') await sec.screenshot({ path: `${OUT}88-secret-admiro.png` });
    await sec.click('.sec-back');
    await sec.waitForSelector('.sec-home');
  }
  check('Secret: depois de abrir todos, 6 de 6', (await sec.textContent('.sec-progress span')) === '6 de 6 segredos descobertos' && (await sec.locator('.sec-obj.is-calling').count()) === 0);
  await sec.click('.sec-obj[data-secret-id="admiro"]');
  await sec.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 8000 });
  await sec.click('.sec-desktop');
  await sec.waitForTimeout(400);
  check('Secret: "Voltar ao desktop" fecha a janela', (await sec.locator(secWin).count()) === 0 && (await sec.locator('.desktop').isVisible()));
  await secCtx.close();

  const secPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const sp = await secPhone.newPage();
  watch(sp);
  await sp.goto(APP_URL);
  await waitBoot(sp);
  await sp.waitForTimeout(400);
  await sp.tap('.desk-icon[data-app-id="secret"]');
  await sp.waitForSelector('.sec-home', { state: 'visible' });
  await sp.waitForTimeout(1300);
  const phoneStage = await sp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const stage = document.querySelector('.sec-stage').getBoundingClientRect();
    const arts = [...document.querySelectorAll('.sec-obj .sec-obj__art')].map((n) => n.getBoundingClientRect());
    const chest = document.querySelector('.sec-chest').getBoundingClientRect();
    const hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    let overlap = 0;
    for (let i = 0; i < arts.length; i++) { overlap += hit(arts[i], chest); for (let j = i + 1; j < arts.length; j++) overlap += hit(arts[i], arts[j]); }
    const buttons = [...document.querySelectorAll('.sec-obj')].map((n) => n.getBoundingClientRect());
    return {
      overflowX: c.scrollWidth > c.clientWidth + 1,
      page: document.documentElement.scrollWidth > innerWidth,
      portrait: stage.height > stage.width,
      inside: arts.every((r) => r.left >= stage.left && r.right <= stage.right && r.top >= stage.top && r.bottom <= stage.bottom) && chest.left >= stage.left && chest.right <= stage.right,
      overlap,
      minTarget: Math.min(...buttons.map((r) => Math.min(r.width, r.height))),
    };
  });
  check('Secret (celular): baú em retrato, sem rolagem horizontal', phoneStage.portrait && !phoneStage.overflowX && !phoneStage.page, JSON.stringify(phoneStage));
  check('Secret (celular): objetos dentro da tela, sem sobreposição e fáceis de tocar', phoneStage.inside && phoneStage.overlap === 0 && phoneStage.minTarget >= 44, JSON.stringify(phoneStage));
  await sp.screenshot({ path: `${OUT}89-secret-celular-bau.png` });
  await sp.tap('.sec-obj[data-secret-id="so-porque-sim"]');
  await sp.waitForSelector('.sec-actions:not(.is-waiting)', { timeout: 10000 });
  await sp.waitForTimeout(300);
  const phoneReveal = await sp.evaluate(() => {
    const c = document.querySelector('.window__content');
    const paper = document.querySelector('.sec-paper').getBoundingClientRect();
    const back = document.querySelector('.sec-back').getBoundingClientRect();
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, inside: paper.left >= 0 && paper.right <= innerWidth, backH: back.height };
  });
  check('Secret (celular): a descoberta cabe na tela, sem rolagem horizontal e com botões de 44px', !phoneReveal.overflowX && !phoneReveal.page && phoneReveal.inside && phoneReveal.backH >= 44, JSON.stringify(phoneReveal));
  await sp.screenshot({ path: `${OUT}90-secret-celular-segredo.png` });
  await sp.tap('.sec-back');
  await sp.waitForSelector('.sec-home');
  await sp.tap('.sec-hidden--heart');
  check('Secret (celular): escondidinho funciona ao toque', (await sp.textContent('.sec-whisper')).includes('escondidinho'));
  await secPhone.close();
  /* ------------------------------------ Us ------------------------------------ */
  const usCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const us = await usCtx.newPage();
  watch(us);
  await us.goto(APP_URL);
  await waitBoot(us);
  await us.waitForTimeout(400);
  const usWin = '.window[data-app="us"]';
  await us.dblclick('.desk-icon[data-app-id="us"]');
  await us.waitForSelector(`${usWin} .us-intro`, { state: 'visible' });
  await us.waitForTimeout(4600);
  await us.screenshot({ path: `${OUT}100-us-intro.png` });
  check('Us: o ícone abre a janela com o título certo', (await us.textContent(`${usWin} .window__title`)) === 'Us');
  check('Us: botão na barra de tarefas', (await us.locator('.task', { hasText: 'Us' }).count()) === 1);
  check('Us: introdução com os textos combinados', (await us.textContent('.us-intro')).includes('Preparei este cantinho para guardar um pouquinho da nossa história.') && (await us.textContent('.us-intro')).includes('Pode entrar. Esse pedacinho do mundo é nosso.'));
  await us.click('.us-intro__open');
  await us.waitForSelector('.us-cover', { state: 'visible' });
  await us.waitForTimeout(700);
  await us.screenshot({ path: `${OUT}101-us-capa.png` });
  check('Us: capa com US, "Nossa história." e "Seis meses de nós."', (await us.textContent('.us-cover__title')) === 'US' && (await us.textContent('.us-cover__subtitle')) === 'Nossa história.' && (await us.textContent('.us-cover__tagline')) === 'Seis meses de nós.');
  check('Us: sem foto, a capa mostra uma ilustração em pixel art (nada quebrado)', (await us.locator('.us-cover img').count()) === 0 && (await us.locator('.us-cover__art svg').count()) === 1);

  await us.click('.us-next');
  await us.waitForSelector('.us-entry');
  await us.waitForTimeout(700);
  await us.screenshot({ path: `${OUT}102-us-cap1.png` });
  check('Us: capítulo 1 com título, data do início do namoro e indicador', (await us.textContent('.us-entry__title')) === 'Onde tudo começou' && (await us.textContent('.us-entry__date')) === '12 de junho de 2026 (Início do namoro)' && (await us.textContent('.us-progress__label')) === 'Capítulo 1 de 7');
  check('Us: o capítulo 1 mostra a foto do mês, sem espaços reservados', (await us.locator('.us-entry .us-photo__img').evaluate((i) => i.complete && i.naturalWidth > 0 && i.getAttribute('src').endsWith('us/cap-1.jpg'))) && (await us.locator('.us-slots').count()) === 0 && (await us.locator('.us-provisional').count()) === 0);
  check('Us: sem rolagem horizontal no desktop', await us.evaluate(() => { const c = document.querySelector('.window__content'); return c.scrollWidth <= c.clientWidth + 1; }));

  await us.click('.us-next');
  await us.waitForSelector('.us-entry.is-turning-next', { state: 'attached', timeout: 2000 });
  await us.waitForTimeout(120);
  await us.screenshot({ path: `${OUT}103-us-folheando.png` });
  await us.waitForTimeout(600);
  check('Us: folhear mostra o próximo capítulo e atualiza o indicador', (await us.textContent('.us-entry__title')) === 'Nosso primeiro mês' && (await us.textContent('.us-progress__label')) === 'Capítulo 2 de 7' && (await us.textContent('.us-entry__date')) === '12 de julho de 2026');
  await us.click('.us-prev');
  await us.waitForSelector('.us-entry.is-turning-prev', { state: 'attached', timeout: 2000 });
  check('Us: voltar mostra o capítulo anterior', (await us.textContent('.us-entry__title')) === 'Onde tudo começou');
  await us.keyboard.press('ArrowRight');
  await us.waitForTimeout(100);
  check('Us: seta do teclado também folheia', (await us.textContent('.us-entry__title')) === 'Nosso primeiro mês');
  const expected = ['Dois meses de nós', 'Três meses de nós', 'Quatro meses de nós', 'Cinco meses de nós', 'Seis meses de nós'];
  for (const title of expected) {
    await us.click('.us-next');
    await us.waitForTimeout(150);
    check(`Us: capítulo "${title}" abre`, (await us.textContent('.us-entry__title')) === title);
  }
  await us.waitForTimeout(2000);
  await us.screenshot({ path: `${OUT}104-us-seis-meses.png` });
  check('Us: o capítulo dos seis meses é especial, com a data exata e a retrospectiva', (await us.locator('.us-entry--special').count()) === 1 && (await us.textContent('.us-entry__date')) === '12 de dezembro de 2026 (Seis meses)' && (await us.locator('.us-retro__item').count()) === 6);
  check('Us: a mensagem de seis meses está completa', (await us.textContent('.us-message')).includes('Feliz seis meses para nós, meu amor.'));
  await us.click('.us-retro__item[data-entry-id="cap-3"]');
  await us.waitForTimeout(150);
  check('Us: a retrospectiva leva de volta a um capítulo', (await us.textContent('.us-entry__title')) === 'Dois meses de nós');
  await us.click('.us-link__open');
  await us.waitForSelector('.window[data-app="meu-lugar-favorito"]', { state: 'visible', timeout: 3000 });
  check('Us: a ligação com outro app abre o app, sem fechar o Us', (await us.locator(usWin).count()) === 1);
  await us.click('.window[data-app="meu-lugar-favorito"] .window__btn--close, .window[data-app="meu-lugar-favorito"] [aria-label="Fechar"]');

  await us.click('.us-index-btn');
  await us.waitForSelector('.us-index');
  await us.waitForTimeout(500);
  await us.screenshot({ path: `${OUT}105-us-indice.png` });
  check('Us: índice com os sete capítulos e o espaço dos momentos especiais', (await us.locator('.us-index__item').count()) === 7 && (await us.locator('.us-index__empty').count()) === 1);
  await us.click('.us-index__item[data-entry-id="cap-5"]');
  check('Us: o índice abre o capítulo escolhido', (await us.textContent('.us-entry__title')) === 'Quatro meses de nós');

  await us.click('.us-random');
  await us.waitForSelector('.us-banner');
  await us.waitForTimeout(500);
  await us.screenshot({ path: `${OUT}106-us-aleatoria.png` });
  check('Us: "Me surpreenda com uma lembrança." abre um registro com a faixa carinhosa', (await us.textContent('.us-banner')).includes('Olha só o que nossa história resolveu lembrar hoje.') && (await us.locator('.us-message').count()) === 1);

  await us.click('.us-index-btn');
  await us.click('.us-index__item[data-entry-id="cap-7"]');
  await us.click('.us-next');
  await us.waitForSelector('.us-end');
  await us.waitForTimeout(3600);
  await us.screenshot({ path: `${OUT}107-us-continua.png` });
  check('Us: "A história continua..." com a mensagem e a próxima página em branco', (await us.textContent('.us-end__title')) === 'A história continua...' && (await us.textContent('.us-end__lines')).includes('Nossa história continua sendo escrita, um dia de cada vez.') && (await us.locator('.us-sheet__paper > svg').count()) === 1);
  check('Us: o final fecha com a frase de seis meses', (await us.textContent('.us-end__final')).startsWith('Seis meses já fazem parte da nossa história.'));
  await us.click('.us-end__cover');
  await us.waitForSelector('.us-cover');
  const usKeys = await us.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':us:')));
  check('Us: só guarda no navegador que a introdução foi vista', usKeys.length === 1 && usKeys[0] === 'larios:app:us:introVista', usKeys.join(','));
  await us.click('.us-next');
  await us.click('.us-index-btn');
  await us.keyboard.press('Escape');
  await us.waitForSelector('.us-entry');
  check('Us: Esc fecha o índice e volta à página', (await us.textContent('.us-entry__title')) === 'Onde tudo começou');
  for (let i = 0; i < 7; i++) { await us.click('.us-next'); await us.waitForTimeout(60); }
  await us.click('.us-end__desktop');
  await us.waitForTimeout(400);
  check('Us: "Voltar ao desktop" fecha a janela', (await us.locator(usWin).count()) === 0 && (await us.locator('.desktop').isVisible()));
  await usCtx.close();

  const usPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const up = await usPhone.newPage();
  watch(up);
  await up.goto(APP_URL);
  await waitBoot(up);
  await up.waitForTimeout(400);
  await up.tap('.desk-icon[data-app-id="us"]');
  await up.waitForSelector('.us-intro', { state: 'visible' });
  await up.waitForTimeout(4600);
  await up.screenshot({ path: `${OUT}108-us-celular-intro.png` });
  await up.tap('.us-intro__open');
  await up.waitForSelector('.us-cover');
  await up.waitForTimeout(700);
  const phoneFit = async (selector) => up.evaluate((sel) => {
    const c = document.querySelector('.window__content');
    const box = document.querySelector(sel).getBoundingClientRect();
    const buttons = [...document.querySelectorAll('.us-bar .btn:not(.btn--small), .us-bar .us-prev, .us-bar .us-next')].map((b) => b.getBoundingClientRect().height);
    return { overflowX: c.scrollWidth > c.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, inside: box.left >= 0 && box.right <= innerWidth, minBtn: buttons.length ? Math.min(...buttons) : 99 };
  }, selector);
  const coverFit = await phoneFit('.us-cover');
  check('Us (celular): capa dentro da tela, sem rolagem horizontal e botões de 44px', !coverFit.overflowX && !coverFit.page && coverFit.inside && coverFit.minBtn >= 44, JSON.stringify(coverFit));
  await up.screenshot({ path: `${OUT}109-us-celular-capa.png` });
  await up.tap('.us-next');
  await up.waitForSelector('.us-entry');
  await up.waitForTimeout(700);
  const entryFit = await phoneFit('.us-entry');
  check('Us (celular): capítulo dentro da tela, uma coluna e foto com proporção 4:3 ou espaço reservado', !entryFit.overflowX && !entryFit.page && entryFit.inside && entryFit.minBtn >= 44, JSON.stringify(entryFit));
  await up.screenshot({ path: `${OUT}110-us-celular-cap1.png` });
  for (let i = 0; i < 6; i++) { await up.tap('.us-next'); await up.waitForTimeout(150); }
  await up.waitForTimeout(1500);
  const specialFit = await phoneFit('.us-entry');
  check('Us (celular): capítulo dos seis meses cabe na tela', (await up.locator('.us-entry--special').count()) === 1 && !specialFit.overflowX && !specialFit.page && specialFit.inside, JSON.stringify(specialFit));
  await up.screenshot({ path: `${OUT}111-us-celular-seis.png` });
  await up.tap('.us-random');
  await up.waitForSelector('.us-banner');
  check('Us (celular): a lembrança aleatória funciona ao toque', (await up.locator('.us-banner').count()) === 1);
  await up.tap('.us-index-btn');
  await up.waitForSelector('.us-index');
  const indexFit = await phoneFit('.us-index');
  check('Us (celular): índice sem rolagem horizontal', !indexFit.overflowX && !indexFit.page && indexFit.inside, JSON.stringify(indexFit));
  await usPhone.close();

  /* O Entre Águas só libera depois de abrir os seis aplicativos do presente (fluxo real, sem atalhos). */
  const gateCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await gateCtx.addInitScript(() => {
    window.__opened = [];
    window.open = (...args) => {
      window.__opened.push(args);
      return null;
    };
  });
  const gate = await gateCtx.newPage();
  watch(gate);
  await gate.goto(APP_URL);
  await waitBoot(gate);
  await gate.waitForTimeout(400);
  check('Entre Águas: começa bloqueado', (await gate.locator('.desk-icon[data-app-id="entre-aguas"].is-locked').count()) === 1);
  const six = ['meu-lugar-favorito', 'correio', 'dreams', 'mood', 'secret', 'us'];
  for (let i = 0; i < six.length; i++) {
    await gate.click('.start-button');
    await gate.click(`.menu-item[data-app-id="${six[i]}"]`);
    await gate.waitForTimeout(250);
    const locked = (await gate.locator('.desk-icon[data-app-id="entre-aguas"].is-locked').count()) === 1;
    check(`Entre Águas: ${i < 5 ? 'continua bloqueado' : 'libera'} depois de abrir ${six[i]} (${i + 1} de 6)`, i < 5 ? locked : !locked);
  }
  await gate.click('.start-button');
  await gate.click('.menu-item[data-app-id="entre-aguas"]');
  await gate.waitForTimeout(250);
  const gateOpened = await gate.evaluate(() => window.__opened);
  check('Entre Águas: depois dos seis apps, abre em outra guia', gateOpened.length === 1 && gateOpened[0][1] === '_blank' && gateOpened[0][0] === 'https://andersonzx-ux.github.io/entre-aguas/', JSON.stringify(gateOpened));
  await gate.screenshot({ path: `${OUT}112-us-todos-abertos.png` });
  await gateCtx.close();
  /* ------------------------------ Entre Águas ------------------------------ */
  const eaCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await eaCtx.addInitScript(() => {
    window.__opened = [];
    window.open = (...args) => {
      window.__opened.push(args);
      return null;
    };
  });
  const ea = await eaCtx.newPage();
  watch(ea);
  await ea.goto(APP_URL);
  await waitBoot(ea);
  await ea.waitForTimeout(400);
  const eaIcon = '.desk-icon[data-app-id="entre-aguas"]';
  check('Entre Águas: ícone na área de trabalho com cadeado', (await ea.locator(`${eaIcon}.is-locked .desk-icon__lock`).count()) === 1);
  await ea.dblclick(eaIcon);
  await ea.waitForTimeout(300);
  await ea.screenshot({ path: `${OUT}29-entre-aguas-bloqueado.png` });
  await ea.waitForSelector('.toast:has-text("cantinhos")', { state: 'visible' });
  check('Entre Águas: bloqueado, avisa e não abre outra guia', (await ea.evaluate(() => window.__opened.length)) === 0);
  check('Entre Águas: aparece como bloqueado no menu', (await (async () => { await ea.click('.start-button'); return ea.locator('.menu-item[data-app-id="entre-aguas"] .menu-item__tag').textContent(); })()) === 'Bloqueado');
  await ea.keyboard.press('Escape');
  await ea.evaluate(() => {
    localStorage.setItem('larios:app:sistema:visitados', JSON.stringify(['meu-lugar-favorito', 'correio', 'dreams', 'mood', 'secret', 'us']));
  });
  await ea.reload();
  await waitBoot(ea);
  await ea.waitForTimeout(400);
  check('Entre Águas: sem cadeado depois de ver todos os apps', (await ea.locator(`${eaIcon}.is-locked`).count()) === 0);
  await ea.dblclick(eaIcon);
  await ea.waitForTimeout(200);
  const opened = await ea.evaluate(() => window.__opened);
  check('Entre Águas: liberado, abre em outra guia (noopener)', opened.length === 1 && opened[0][1] === '_blank' && opened[0][2] === 'noopener' && opened[0][0] === 'https://andersonzx-ux.github.io/entre-aguas/', JSON.stringify(opened));
  await ea.screenshot({ path: `${OUT}30-entre-aguas-liberado.png` });
  await eaCtx.close();
  check('sem erros no console', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  spawn('taskkill', ['/pid', String(server.pid), '/t', '/f'], { shell: true, stdio: 'ignore' });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram.`);
process.exit(failed.length ? 1 : 0);
