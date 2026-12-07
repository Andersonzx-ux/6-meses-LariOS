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
  await page.click('.menu-item[data-app-id="dreams"]');
  check('menu fecha ao escolher', !(await page.locator('.start-menu').isVisible()));
  check('app planejado só avisa', (await page.locator('.window[data-app="dreams"]').count()) === 0 && (await page.locator('.toast').count()) >= 1);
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
  check('Meu Lugar Favorito: introdução com as três frases', (await app.locator('.mlf-intro__line').count()) === 3 && (await app.textContent('.mlf-intro')).includes('inesquecíveis simplesmente porque estivemos juntos'));
  await app.screenshot({ path: `${OUT}20-mlf-intro.png` });
  const mlfStart = Date.now();
  await app.waitForSelector('.mlf-album', { timeout: 12000 });
  check('Meu Lugar Favorito: a introdução avança sozinha, sem demorar', Date.now() - mlfStart < 8000, `${Date.now() - mlfStart}ms depois da leitura`);
  await app.waitForTimeout(900);
  check('Meu Lugar Favorito: título, etiqueta e subtítulo', (await app.textContent('.mlf-title')) === 'Meu Lugar Favorito' && (await app.textContent('.mlf-tag')) === 'Nossa lembrança' && (await app.textContent('.mlf-subtitle')) === 'Um cantinho só nosso.');
  check('Meu Lugar Favorito: estado vazio bonito (sem foto)', (await app.locator('.mlf-empty').isVisible()) && (await app.locator('.mlf-corner').count()) === 4);
  check('Meu Lugar Favorito: conteúdo provisório identificado', await app.locator('.mlf-provisional').isVisible());
  check('Meu Lugar Favorito: local, data, descrição e mensagem', (await app.locator('.mlf-facts dd').count()) === 2 && (await app.locator('.mlf-note p').textContent()).length > 5 && (await app.locator('.mlf-description').textContent()).length > 5);
  const wide = await app.evaluate(() => { const c = document.querySelector('.window__content'); const body = document.querySelector('.mlf-body'); return { overflowX: c.scrollWidth > c.clientWidth + 1, cols: getComputedStyle(body).gridTemplateColumns.split(' ').length }; });
  check('Meu Lugar Favorito: duas colunas no computador, sem rolagem horizontal', wide.cols === 2 && !wide.overflowX, JSON.stringify(wide));
  await app.screenshot({ path: `${OUT}21-mlf-album.png` });

  // Interação especial: guardar uma lembrança.
  check('Meu Lugar Favorito: a estante começa vazia', (await app.textContent('.mlf-shelf__count')) === 'Nenhuma lembrança guardada ainda.');
  await app.click('.mlf-save');
  await app.waitForSelector('.mlf-bubble.is-shown', { state: 'visible', timeout: 6000 });
  check('Meu Lugar Favorito: mensagem de carinho ao guardar', (await app.textContent('.mlf-bubble')) === 'Que a gente ainda tenha muitos lugares para chamar de nossos.');
  check('Meu Lugar Favorito: a estante ganha a lembrança', (await app.textContent('.mlf-shelf__count')) === '1 lembrança guardada' && (await app.locator('.mlf-slot.is-filled').count()) === 1);
  check('Meu Lugar Favorito: o botão volta a funcionar', await app.locator('.mlf-save').isEnabled());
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
  await app.click('.menu-item[data-app-id="dreams"]');
  check('Os outros apps continuam "em breve"', (await app.locator('.window[data-app="dreams"]').count()) === 0 && (await app.locator('.toast').count()) >= 1);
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
  check('Correio: seis envelopes, todos novos e sem mostrar o texto das cartas', (await cor.locator('.cor-card.is-new').count()) === 6 && !(await cor.textContent('.cor-box')).includes('abraço que faz o resto do mundo'));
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
  check('Correio: a carta abre com título e texto', (await cor.textContent('.cor-letter__title')) === 'Para quando sentir saudade' && (await cor.textContent('.cor-letter__body')).includes('abraço que faz o resto do mundo'));
  check('Correio: assinatura no final da carta', (await cor.textContent('.cor-signature__closing')) === 'Com saudade e carinho,');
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
  check('Entre Águas: liberado, abre em outra guia (noopener)', opened.length === 1 && opened[0][1] === '_blank' && opened[0][2] === 'noopener' && /EntreAguas/.test(opened[0][0]), JSON.stringify(opened));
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
