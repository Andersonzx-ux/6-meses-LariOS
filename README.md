# LariOS · Anniversary Edition

> Um sistema feito de momentos, memórias e amor.

Um sistema operacional fictício que roda inteiro no navegador. Estilo *retro cute*: janelas clássicas em branco, vermelho, preto e cinzas, com pixel art feita à mão.

Esta é a **Etapa 01 (fundação)**: boot, área de trabalho, janelas, barra de tarefas, menu iniciar, notificações, configurações e persistência. Os seis aplicativos (Meu Lugar Favorito, Correio, Dreams.exe, Mood, Secret e Us) aparecem como atalhos "Em breve".

## Executar localmente

Requer Node 20 ou superior.

```bash
npm install
npm run dev        # servidor de desenvolvimento
npm run build      # verifica tipos e gera ./dist
npm run preview    # serve o build de produção
npm test           # testes unitários (Vitest)
npm run e2e        # teste no navegador (precisa do Chrome instalado; rode `npm run build` antes)
```

Em modo de desenvolvimento, `window.larios` expõe a instância do sistema para depuração.

## Publicar no GitHub Pages

O `vite.config.ts` usa `base: './'` por padrão (caminhos relativos), então o build funciona em qualquer subdiretório. Para fixar o nome do repositório, defina `VITE_BASE`:

```bash
VITE_BASE=/NomeDoRepositorio/ npm run build     # PowerShell: $env:VITE_BASE='/NomeDoRepositorio/'
```

**Automático (recomendado):** envie o código para a branch `main` e, em *Settings → Pages → Source*, escolha **GitHub Actions**. O workflow `.github/workflows/deploy.yml` roda os testes, gera o build com a base correta e publica.

**Manual:** gere o build e publique a pasta `dist/` (por exemplo, numa branch `gh-pages`).

## Arquitetura

```
src/
├── core/          Regras do sistema, sem conhecer o conteúdo dos apps
│   ├── System.ts            raiz de composição e ciclo de energia
│   ├── WindowManager.ts     estado, foco, z-index, minimizar, maximizar
│   ├── AppManager.ts        registro, abertura e fechamento de apps
│   ├── DesktopManager.ts    papel de parede e ícones
│   ├── StorageManager.ts    LocalStorage validado, com área por app
│   ├── NotificationManager.ts / AudioManager.ts / wallpapers.ts
├── components/    Interface: Boot, Desktop, Taskbar, Window, Notifications, Icons
├── apps/          Um diretório por aplicativo (+ planned.ts com os futuros)
├── styles/        Tokens, base, boot, desktop, barra de tarefas, responsivo
├── types/  utils/
```

### Como adicionar um aplicativo

1. Crie `src/apps/meu-app/MeuApp.ts` exportando um `AppDefinition` com `mount(root, ctx)`. O `ctx` entrega `services` (storage, notificações, áudio, janelas, apps) e o `window` da própria janela.
2. Para os seis apps planejados, edite a entrada em `src/apps/planned.ts`: mude `status` para `'available'` e adicione `mount`.
3. Registre novos apps em `src/apps/index.ts`.

Para guardar progresso: `ctx.services.storage.app('mood').set('chave', valor)`.

## Decisões

- **Sem imagens externas:** ícones e papéis de parede são pixel art gerada em SVG a partir de grades de texto (`components/Icons/sprites.ts`). Os sons são sintetizados com Web Audio.
- **Única dependência de runtime:** `@fontsource/pixelify-sans` (fonte empacotada, sem requisição externa).
- **Celular:** layout próprio (tela inicial com relógio e grade de 3 colunas, janelas em tela cheia, barra de tarefas com ícones).
- **Acessibilidade:** foco visível, navegação por teclado, `prefers-reduced-motion` e opção nas Configurações.

## App 01: Meu Lugar Favorito

Código em src/apps/meu-lugar-favorito/. Textos e foto ficam em data.ts (MEMORY); a foto vai em public/memories/ (veja o LEIA-ME.txt de lá). Enquanto provisional for true, o app mostra o selo de conteúdo provisório. As lembranças guardadas ficam no localStorage.

## Atalho do Entre Águas

O ícone **Entre Águas** abre o outro projeto em uma nova guia, mas só depois que ela abrir todos os aplicativos do presente (a lista está em `ENTRE_AGUAS_REQUIRES`, em src/apps/entre-aguas/EntreAguasApp.ts). Enquanto isso, o ícone mostra um cadeado e avisa quantos cantinhos faltam. As visitas ficam no localStorage (`larios:app:sistema:visitados`). Apps ainda marcados como *Em breve* não contam como vistos.

O endereço fica em `ENTRE_AGUAS_URL`. O padrão `../EntreAguas/` serve para repositórios do mesmo usuário no GitHub Pages. Para outro endereço: `VITE_ENTRE_AGUAS_URL=https://... npm run build`.

## App 02: Correio

Código em src/apps/correio/. Todas as cartas ficam em `src/apps/correio/data.ts` (`LETTERS`): título, descrição, parágrafos, selo e despedida. Para assinar com um nome, preencha `SENDER_NAME`; para tirar o selo "Textos provisórios", mude `PROVISIONAL` para `false`. Não troque os `id` depois de publicar, porque é por eles que o navegador lembra o que foi lido e o que está no coração (`larios:app:correio:lidas` e `favoritas`).

## App 03: Dreams.exe

Código em src/apps/dreams/. Os sonhos de exemplo ficam em `src/apps/dreams/data.ts` (`SEED_DREAMS`): troque, apague ou acrescente à vontade; mude `PROVISIONAL` para `false` para tirar o selo "Sonhos de exemplo". Para um sonho que já foi vivido, preencha `realized` (data AAAA-MM-DD, recordação e, se quiser, `photo: 'dreams/arquivo.jpg'` com o arquivo em public/dreams/). Não mude os `id` depois de publicar: o navegador usa esses ids para lembrar o que foi marcado. Sonhos cadastrados no próprio app e fotos escolhidas por ela ficam no localStorage (as fotos são reduzidas para no máximo 800 px antes de guardar).

## App 04: Mood

Código em src/apps/mood/. Todas as mensagens ficam em `src/apps/mood/data.ts`: `FEELINGS` (sentimentos, com `face` e `animation` escolhidos entre os desenhos de `art.ts`), `COMFORT_MESSAGES` ("Preciso de mais carinho.") e `SURPRISE_MESSAGES` ("Uma surpresinha?"). **Privacidade:** o Mood não usa o armazenamento do navegador, não cria histórico, não manda notificações e não envia nada a servidor; o sentimento escolhido só existe enquanto a janela está aberta (há um teste automático que garante isso).

## App 05: Secret

Código em src/apps/secret/. Os segredos, o texto final e as mensagens dos escondidinhos ficam em `src/apps/secret/data.ts`. Os espaços reservados (`personal` nos segredos 01 e 02, e a surpresa do segredo 04, com foto em public/secret/) esperam conteúdo real; mude `PROVISIONAL` para `false` quando estiverem prontos. Não mude os `id` depois de publicar: o progresso de descoberta fica no navegador (`larios:app:secret:descobertos`).

## App 06: Us

Código em src/apps/us/. Todo o álbum fica em `src/apps/us/data.ts`: `RELATIONSHIP_START` (a data de início do namoro, 12/06/2026), os sete `CHAPTERS`, os `MOMENTS` avulsos (começa vazio), a foto da capa e os textos. As datas dos capítulos mensais são **calculadas** a partir do início do namoro (sempre no mesmo dia do mês); para usar outra data, preencha `date` no capítulo. Fotos vão em public/us/ e entram em `photos`. Enquanto `PROVISIONAL` for true, os espaços reservados aparecem; mude para `false` quando tudo estiver preenchido. Não mude os `id` depois de publicar. O único dado salvo no navegador é que a introdução já foi vista.
