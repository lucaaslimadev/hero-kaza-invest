# Hero Kaza Invest

Novo topo do site da Kaza Invest (kaza.rpcaconde.com.br): fachada da sede com movimento de profundidade (2.5D), menu integrado que fica claro ao rolar, busca de imóveis e transição de cortina até o catálogo.

## O que tem aqui

| Pasta / arquivo | Para quê |
|---|---|
| `hero/hero.html` | Trecho de HTML: o menu (`.kz-nav`) e a seção do hero (`.kz-hero`). Substitui o `<header class="site-header">` e a `<section class="showcase">` atuais |
| `hero/hero.css` | Estilos do hero. Todas as classes e variáveis começam com `kz-`, então não conflitam com o `site.css` |
| `hero/hero.js` | 2.5D (WebGL), cortina ao rolar, menu que muda de cor, busca. JavaScript puro, sem dependências |
| `hero/assets/` | `fachada.jpg` (fachada retocada, 2400 px), `fachada_depth.png` (mapa de profundidade) e o logo em SVG |
| `demo/` | Página de demonstração completa (hero + catálogo + "Sobre nós") só para ver funcionando |
| `docker-compose.yml` + `docker/nginx.conf` | Sobe a demo num nginx local com a mesma CSP do site |
| `PROMPT-INTEGRACAO.md` | Prompt pronto para o Claude Code fazer a integração no repositório do site |

## Ver funcionando

```bash
docker compose up
```

Abra http://localhost:8088/demo/. Sem Docker: `python3 -m http.server 8088` na raiz do repositório.

> Precisa ser servido por HTTP. Abrindo o arquivo direto (`file://`) o navegador bloqueia as texturas do WebGL e o hero cai na foto parada.

## Integrar no site

1. **Copiar os arquivos.** Coloque a pasta `hero/` dentro dos assets do site, por exemplo em `assets/hero/`. Mantenha `hero.css` e a pasta `assets/` juntos: o CSS aponta para `assets/fachada.jpg` relativo a ele.

2. **CSS e JS** no `index.html` (as fontes Manrope e Instrument já vêm do `site.css`; não use Google Fonts, a CSP do site bloqueia):

   ```html
   <!-- no <head>, depois do site.css -->
   <link rel="preload" as="image" href="./assets/hero/assets/fachada.jpg">
   <link rel="stylesheet" href="./assets/hero/hero.css">

   <!-- no fim do <body> -->
   <script src="./assets/hero/hero.js" defer></script>
   ```

3. **Trocar o HTML.** Substitua o `<header class="site-header">…</header>` e a `<section class="showcase">…</section>` pelo conteúdo de `hero/hero.html`. No `<section class="kz-hero">`, ajuste `data-assets` para o caminho real das imagens, por exemplo `data-assets="./assets/hero/assets/"`.

4. **Cortina.** Coloque a classe `kz-after-hero` na seção que vem logo depois do hero (o catálogo `#catalogo`). É ela que sobe por cima do hero com os cantos arredondados:

   ```html
   <section class="container catalog kz-after-hero" id="catalogo">
   ```

   O hero usa `position: sticky` e fica parado ao fundo. Tudo que vem depois dele precisa ter fundo próprio (as seções do site já têm).

5. **Ligar a busca ao catálogo.** O `site.js` depende do formulário `#busca` (campos `q` e `tipo`). O caminho recomendado é o formulário do hero assumir esse papel: `id="busca"`, `name="q"` no campo "Onde" e `name="tipo"` no tipo de imóvel, e o envio passa a ser tratado pelo `site.js` (que já filtra, atualiza a URL e rola até o catálogo). O hero também dispara o evento `kaza:buscar` com `{ negocio: 'VENDA'|'LOCACAO', tipo, onde }`, caso prefiram ligar por ele. Detalhes no `PROMPT-INTEGRACAO.md`.

6. **Barra fixa do celular.** O site tem a barra `.mobile-nav` fixa no rodapé até 840 px. Para a busca do hero não ficar escondida atrás dela:

   ```css
   @media (max-width:840px){ .general-public .kz-hero{ --kz-hero-bottom: calc(79px + env(safe-area-inset-bottom)); } }
   ```

## CSP do site

O site responde com `Content-Security-Policy: default-src 'self'; style-src 'self'; script-src 'self'; font-src 'self' …`. O pacote já respeita isso: sem `<script>` inline, sem `style=""` no HTML e sem fontes externas. O `docker compose up` usa a mesma CSP, então o que funcionar na demo funciona no site.

## O que mudou no menu

- O menu novo (`.kz-nav`) fica transparente sobre a foto, com o logo em branco e prata, e fica claro com o logo nas cores originais (preto e vinho) quando o hero termina.
- Ganhou o link **Sobre nós** (`#sobre`). A descrição das proprietárias saiu do topo: crie a seção ou página "Sobre nós" (a demo tem um exemplo pronto em `demo/index.html`).
- O botão de **favoritos** do menu antigo não está no novo. Se quiserem manter, adicione o `<button class="icon-button header-heart" data-favorites …>` antes do botão "Fale com a Kaza" e ajuste a cor dele para o estado transparente.

## Comportamento e desempenho

- Sem WebGL (navegadores antigos), o hero mostra a foto parada com o mesmo enquadramento.
- Com "reduzir movimento" ativo no sistema, as animações são desligadas.
- Quando o hero fica totalmente coberto pelo catálogo, o WebGL para de desenhar.
- Peso: `fachada.jpg` ~740 KB e `fachada_depth.png` ~100 KB. Ative gzip/brotli e cache longo para `/assets/` no nginx da VPS.

## Checklist de teste (Docker e depois VPS)

- [ ] Desktop 1440 px e 1920 px: título, busca e cartão "Sobre" sem sobrepor a placa da fachada
- [ ] Celular 390 px e 360 px: foto em cima, texto e busca embaixo, menu com o botão do WhatsApp inteiro
- [ ] Mexer o mouse (ou inclinar o celular): a fachada se move em profundidade
- [ ] Rolar: o catálogo sobe por cima, o hero recua e escurece, o menu fica claro
- [ ] Botão "Ver imóveis" rola até o catálogo
- [ ] Buscar (Comprar/Alugar + tipo + bairro) filtra o catálogo de verdade
- [ ] Links do menu: Comprar, Alugar, Sobre nós, Anuncie seu imóvel, Portal do cliente
- [ ] Safari no iPhone e Chrome no Android
- [ ] Lighthouse: LCP abaixo de 2,5 s no 4G

## Créditos das imagens

A foto da fachada foi retocada a partir da foto da sede: poste e placas de trânsito removidos, céu de fim de tarde e luz quente. O logo em SVG foi reconstruído a partir do logo original.
