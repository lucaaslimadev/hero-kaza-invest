# Prompt para o Claude Code: integrar o hero novo no site da Kaza Invest

Abra o Claude Code **na pasta do repositório do site** (o que gera https://kaza.rpcaconde.com.br) e cole o texto abaixo inteiro.

---

Quero integrar o hero novo da Kaza Invest no site. O pacote está no repositório privado https://github.com/lucaaslimadev/hero-kaza-invest (eu tenho acesso). Clone-o fora deste repositório (por exemplo em `../hero-kaza-invest`), leia o `LEIA-ME.md` e abra a demo para entender o resultado esperado: `docker compose up` lá dentro e acesse http://localhost:8088/demo/. A demo é a referência visual: o site integrado precisa ficar igual a ela no hero, no menu e na transição de rolagem.

## Como trabalhar

1. Crie a branch `feat/hero-novo`. Não mexa na `main` e não faça deploy em produção sem eu aprovar.
2. Antes de editar, localize neste repositório: o `index.html` da página inicial pública, `assets/site.css`, `assets/site.js` (módulo ES que importa `shared.js`, `gallery.js` e `showcase.js`), onde ficam as fontes `manrope.woff2` / `instrument.woff2` / `instrument-italic.woff2`, e onde o nginx define os cabeçalhos (CSP). Também descubra como o projeto sobe no Docker e se já existem testes (unitários ou E2E). Me diga o que encontrou antes de começar a alterar.
3. Rode os testes que já existem e anote o resultado, para comparar no fim.
4. Mexa só na página inicial pública. Não altere `/api`, `/painel`, `/portal-do-cliente`, `/negocie`, `/sobre`, `/financie`, `/contato`, nem o backend.

## O que existe hoje no site (analisado)

- O topo atual é `<header class="site-header">` + `<section class="showcase">` (busca à esquerda, foto da fachada e texto "Sobre a Kaza Invest" à direita). Os dois serão substituídos pelo `.kz-nav` + `.kz-hero` do pacote.
- O `site.js` **quebra ao carregar** se estes elementos sumirem, porque os usa direto no topo do módulo e em `updateControls()`:
  - `form#busca` com `elements.q` (input, `maxlength="100"`) e `elements.tipo` (select com `""`, `CASA`, `APARTAMENTO`, `CHACARA`, `TERRENO`, `COMERCIAL`);
  - `#favorite-count` (contador dentro do botão de favoritos do cabeçalho, `button.icon-button.header-heart[data-favorites]`);
  - `#catalogo`, `#catalog-title`, `#toast`, `#cards`, `#results`, `#filters`, `#advanced`, `#compare-bar`, `#mobile-compare` (esses ficam fora do hero e não devem ser tocados).
- Um listener global de clique trata **qualquer** `button[data-purpose]` como "trocar finalidade e rolar até o catálogo", e `a[data-purpose]` como "trocar finalidade sem rolar". Os links Comprar/Alugar do menu usam `a[data-purpose="VENDA"|"LOCACAO"]`.
- O submit do `#busca` chama `updateSearch({ q, type }, true)`, que filtra, atualiza a URL (`?finalidade=`, `?tipo=`, `?q=`) e rola até `#catalogo`. Na carga, a URL preenche `form.elements.q` e `form.elements.tipo`.
- `showcase.js` já ignora a vitrine se `#showcase-stage` não existir, então remover a `.showcase` é seguro para ele.
- O site tem **CSP estrita**: `default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; font-src 'self'`. Ou seja: nada de `<script>` inline, nada de atributo `style=""` no HTML, nada de Google Fonts ou CDN. O pacote já foi preparado para isso; mantenha assim.
- Fontes: o `site.css` já carrega Manrope e Instrument (`--sans`, `--serif`). O hero usa `--kz-sans: Manrope` e `--kz-serif: Instrument`, então não adicione fontes.
- Celular (até 840 px): existe a barra fixa `.mobile-nav` no rodapé (79 px + safe area), e o `body` ganha `padding-bottom`. O botão de favoritos do cabeçalho some nessa largura. O hero muda para layout de celular em 760 px.
- Há um link "Pular para o catálogo" (`a.skip`) no início do `<body>`, que precisa continuar sendo o primeiro elemento focável.
- O rodapé tem `id="sobre"` e existe a página `./sobre`.

## O que fazer

1. **Arquivos:** copie `hero/hero.css`, `hero/hero.js` e `hero/assets/` do pacote para `assets/hero/` do site. Inclua `<link rel="stylesheet" href="./assets/hero/hero.css">` depois do `site.css`, `<link rel="preload" as="image" href="./assets/hero/assets/fachada.jpg">` e `<script src="./assets/hero/hero.js" defer></script>`.

2. **HTML:** substitua `header.site-header` e `section.showcase` pelo conteúdo de `hero/hero.html`, com `data-assets="./assets/hero/assets/"` no `section.kz-hero`. O hero deve ficar dentro do `<main>`, e o menu antes dele, como na demo.

3. **Menu (`.kz-nav`):**
   - Comprar e Alugar viram `<a href="#catalogo" data-purpose="VENDA">` e `<a href="#catalogo" data-purpose="LOCACAO">`, como no menu atual.
   - "Sobre nós" aponta para `./sobre`.
   - Mantenha "Anuncie seu imóvel" (`./negocie`), "Portal do cliente" (`./portal-do-cliente`) e o WhatsApp `https://wa.me/5514997596363`.
   - Recoloque o botão de favoritos (`button.icon-button.header-heart[data-favorites]` com `<span data-icon="heart">` e `<span class="count" id="favorite-count" hidden>`) antes do botão do WhatsApp. Estilize-o para ficar branco sobre o hero e escuro quando o menu fica claro (`.kz-nav.kz-solid`).
   - Não mude o logo SVG nem as cores: branco + prata sobre a foto; preto `#231e22` + vinho `#760d28` quando o menu fica claro.

4. **Busca: o formulário do hero passa a ser o `#busca`:**
   - `<form class="kz-search" id="busca" …>`, input "Onde" com `name="q"` e `maxlength="100"`, select com `name="tipo"`. Mantenha os ids `kz-onde`/`kz-tipo` só se o `hero.js` ainda precisar deles.
   - O botão Comprar/Alugar do hero (`.kz-seg button[data-v]`) **não pode** usar `data-purpose`, senão o listener global rola a página a cada clique. Em vez disso, no submit do `site.js`, inclua a finalidade escolhida: `scope: document.querySelector('.kz-seg [aria-pressed="true"]')?.dataset.v || 'TODOS'`. Os valores do hero já são `VENDA` / `LOCACAO`.
   - Remova o handler de submit próprio do `hero.js` (o `onsubmit` que dispara `kaza:buscar` e mostra `#kz-toast`), para não haver dois handlers nem dois scrolls. O `site.js` passa a ser o único responsável. Apague o `#kz-toast` e use o `#toast` do site se precisar de aviso.
   - Os atalhos (Casas, Apartamentos, Chácaras, Terrenos) devem setar o `tipo` e chamar `form.requestSubmit()`.
   - Na carga, se a URL tiver `?finalidade=LOCACAO`, o seletor Comprar/Alugar do hero deve começar em "Alugar" (posicionando a pílula `#kz-seg-i`). Quando a finalidade mudar pelo catálogo ou pelo menu, sincronize também, se for simples.

5. **Cortina:** adicione `kz-after-hero` à `section#catalogo` (e mantenha `container catalog`). Confira que a seção de proprietários (`#anuncie`) e o rodapé têm fundo opaco, porque o hero fica `position: sticky` atrás de tudo.

6. **Celular:** adicione ao CSS:
   ```css
   @media (max-width:840px){ .general-public .kz-hero{ --kz-hero-bottom: calc(79px + env(safe-area-inset-bottom)); } }
   ```
   A busca não pode ficar atrás da `.mobile-nav`. Teste com atenção a faixa entre 761 e 840 px, onde o site já está em modo celular mas o hero ainda está no layout de desktop. Se ficar ruim, alinhe os breakpoints do hero para 840 px.

7. **Limpeza:**
   - Remova do `site.css` só as regras que ficaram mortas (`.showcase*`, `.site-header`, `.header-inner`, `.main-nav`, `.header-actions`, `.contact-button`), conferindo antes com busca no projeto que nenhuma outra página usa essas classes. Se outra página usar o mesmo cabeçalho, **não remova**: a troca de cabeçalho vale só para a página inicial.
   - Remova a imagem antiga `assets/fachada.webp` só se nada mais a referenciar.
   - Atualize `<meta name="theme-color">` para `#2a0d08`, para a barra do navegador combinar com o hero.

8. **Desempenho:** gere `fachada.webp` (qualidade ~82, 2400 px) a partir de `fachada.jpg` e use no preload e no `hero.js`, mantendo o `.jpg` como fallback se o navegador não suportar WebP. Não aumente o peso da página inicial em mais de ~600 KB em relação a hoje.

## Testes (obrigatórios)

Use o Playwright que o projeto já tiver; se não tiver, adicione como dependência de desenvolvimento só para estes testes. Rode o site como ele roda no Docker, com a CSP do nginx ativa.

1. **Carga sem erros:** a página inicial abre sem nenhum erro no console, sem violação de CSP e sem requisição 404. `#kz-hero` recebe a classe `kz-gl` (WebGL ativo) e o canvas desenha.
2. **Catálogo intacto:** os cards de `/api/imoveis` aparecem em `#cards`, "Mostrar mais", ordenação, filtros avançados (`#open-filters`), favoritos e comparação continuam funcionando como antes.
3. **Busca do hero:** escolher Alugar + Casa + digitar "Centro" + Buscar leva a URL a `?finalidade=LOCACAO&tipo=CASA&q=Centro`, rola até `#catalogo` e o resultado em `#results` reflete o filtro. Abrir direto essa URL deixa o hero com "Alugar", "Casa" e "Centro" preenchidos.
4. **Atalhos e menu:** clicar em "Casas" filtra por CASA. Clicar em Comprar/Alugar no menu muda a finalidade do catálogo.
5. **Favoritos:** favoritar um imóvel atualiza `#favorite-count` no menu novo. O botão abre a lista de favoritos.
6. **Rolagem:** ao rolar uma altura de tela, `.kz-nav` ganha `kz-solid`, o logo muda para preto e vinho, o catálogo cobre o hero, e o "Ver imóveis" rola até o catálogo.
7. **Celular 390×844 e 360×740:** foto em cima, título e busca visíveis e **acima** da `.mobile-nav`, nada cortado na horizontal (`scrollWidth <= innerWidth`). Também em 800×1000 (faixa 761–840).
8. **Sem WebGL:** com `getContext('webgl')` retornando `null` (sobrescreva via `addInitScript`), a foto parada aparece e nada quebra.
9. **Movimento reduzido:** com `reducedMotion: 'reduce'`, o conteúdo aparece sem animação e a página continua utilizável.
10. **Teclado e acessibilidade:** Tab começa no "Pular para o catálogo", passa pelo menu e pelos campos da busca com foco visível. Rode o axe se o projeto já usar, sem violações sérias novas.
11. **Lighthouse (celular):** compare com a `main`. A performance não pode cair mais de 5 pontos e o LCP deve ficar abaixo de 2,5 s.
12. Salve capturas de tela em 1440×900 e 390×844, no topo e depois de rolar uma tela, para eu comparar com a demo.

No fim, rode de novo os testes que já existiam e confirme que continuam passando.

## Entrega

- Commits pequenos e claros na branch `feat/hero-novo`, `git push`, e abra um Pull Request descrevendo o que mudou, o resultado de cada teste acima e as capturas de tela.
- Me diga como testar no Docker localmente (comando e URL).
- Para a VPS: me passe os passos de deploy. Se existir um ambiente de teste ou homologação, publique primeiro lá. Antes de publicar em produção, me peça confirmação e tenha um jeito simples de voltar à versão anterior (tag ou commit atual da `main`).
- Se algo deste pedido conflitar com o código real (nomes, caminhos, comportamento), não invente: me explique o conflito e proponha a solução.
