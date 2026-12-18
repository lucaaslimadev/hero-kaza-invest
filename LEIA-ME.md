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
| `docker-compose.yml` | Sobe a demo num nginx local |

## Ver funcionando

```bash
docker compose up
```

Abra http://localhost:8088/demo/. Sem Docker: `python3 -m http.server 8088` na raiz do repositório.

> Precisa ser servido por HTTP. Abrindo o arquivo direto (`file://`) o navegador bloqueia as texturas do WebGL e o hero cai na foto parada.

## Integrar no site

1. **Copiar os arquivos.** Coloque a pasta `hero/` dentro dos assets do site, por exemplo em `assets/hero/`. Mantenha `hero.css` e a pasta `assets/` juntos: o CSS aponta para `assets/fachada.jpg` relativo a ele.

2. **Fontes, CSS e JS** no `index.html`:

   ```html
   <!-- no <head>, depois do site.css -->
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
   <link rel="preload" as="image" href="./assets/hero/assets/fachada.jpg">
   <link rel="stylesheet" href="./assets/hero/hero.css">

   <!-- no fim do <body>, antes ou depois do site.js -->
   <script src="./assets/hero/hero.js" defer></script>
   ```

3. **Trocar o HTML.** Substitua o `<header class="site-header">…</header>` e a `<section class="showcase">…</section>` pelo conteúdo de `hero/hero.html`. No `<section class="kz-hero">`, ajuste `data-assets` para o caminho real das imagens, por exemplo `data-assets="./assets/hero/assets/"`.

4. **Cortina.** Coloque a classe `kz-after-hero` na seção que vem logo depois do hero (o catálogo `#catalogo`). É ela que sobe por cima do hero com os cantos arredondados:

   ```html
   <section class="container catalog kz-after-hero" id="catalogo">
   ```

   O hero usa `position: sticky` e fica parado ao fundo. Tudo que vem depois dele precisa ter fundo próprio (as seções do site já têm).

5. **Ligar a busca ao catálogo.** O hero não filtra nada sozinho: ao buscar, ele dispara um evento e rola até `#catalogo`. No `site.js`, escute o evento e chame a função de filtro que já existe:

   ```js
   document.addEventListener('kaza:buscar', (e) => {
     const { negocio, tipo, onde } = e.detail;
     // negocio: 'VENDA' ou 'LOCACAO'  (mesmos valores do data-purpose do menu atual)
     // tipo:    '', 'CASA', 'APARTAMENTO', 'CHACARA', 'TERRENO', 'COMERCIAL'
     // onde:    texto livre (bairro ou região)
     aplicarFiltros({ finalidade: negocio, tipo, busca: onde }); // ← trocar pela função real do catálogo
   });
   ```

   Os atalhos "Casas / Apartamentos / Chácaras / Terrenos" usam o mesmo evento.

6. **Configuração opcional**, antes de carregar o `hero.js`:

   ```html
   <script>window.KAZA_HERO = { catalogo: '#catalogo' };</script>
   ```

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
