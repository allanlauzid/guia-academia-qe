<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Guia Academia QE</title>
<meta name="description" content="Caderno de estudos da Academia de Quality Engineering: aulas organizadas, prática ativa e guia de referência de QA. Gratuito, sem cadastro e offline.">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#F7F7FA">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icon-192.png">
<link rel="apple-touch-icon" href="assets/icon-192.png">
<link rel="stylesheet" href="assets/app.css">
<link rel="stylesheet" href="assets/tokens.css">
<link rel="stylesheet" href="assets/components.css">
<link rel="stylesheet" href="assets/focus.css">
<link rel="stylesheet" href="assets/games.css">
<link rel="stylesheet" href="assets/mobile.css">
<link rel="stylesheet" href="assets/print.css">
<!-- 0.6.2: o navegador começa a baixar fontes, dados e módulos junto com o HTML, sem esperar a cadeia de imports -->
<link rel="preload" href="assets/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="data/catalog.json" as="fetch" crossorigin fetchpriority="high">
<link rel="preload" href="data/content-index.json" as="fetch" crossorigin fetchpriority="high">
<!-- aulas:inicio (gerado por tools/build.py) -->
<link rel="preload" href="data/aula-01.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-02.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-03.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-04.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-05.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-06.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-07.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-08.json" as="fetch" crossorigin>
<link rel="preload" href="data/aula-09.json" as="fetch" crossorigin>
<!-- aulas:fim -->
<link rel="preload" href="data/review.json" as="fetch" crossorigin>
<link rel="preload" href="data/legacy-bank.json" as="fetch" crossorigin>
<link rel="preload" href="data/release.json" as="fetch" crossorigin>
<link rel="preload" href="data/build-info.json" as="fetch" crossorigin>
<link rel="preload" href="data/guia/index.json" as="fetch" crossorigin>
<link rel="preload" href="data/glossary.json" as="fetch" crossorigin fetchpriority="low">
<link rel="preload" href="data/changelog.json" as="fetch" crossorigin fetchpriority="low">
<link rel="modulepreload" href="src/app.mjs">
<link rel="modulepreload" href="src/ui.mjs">
<link rel="modulepreload" href="src/store.mjs">
<link rel="modulepreload" href="src/storage.mjs">
<link rel="modulepreload" href="src/study.mjs">
<link rel="modulepreload" href="src/legacy-metrics.mjs">
<link rel="modulepreload" href="src/release-fixes.mjs">
<link rel="modulepreload" href="src/lesson.mjs">
<link rel="modulepreload" href="src/practice.mjs">
<link rel="modulepreload" href="src/prep.mjs">
<link rel="modulepreload" href="src/quiz.mjs">
<link rel="modulepreload" href="src/bolso.mjs">
<link rel="modulepreload" href="src/lab.mjs">
<link rel="modulepreload" href="src/concepts.mjs">
<link rel="modulepreload" href="src/adaptive.mjs">
<link rel="modulepreload" href="src/export.mjs">
<link rel="modulepreload" href="src/compat.mjs">
<link rel="modulepreload" href="src/finalize.mjs">
<link rel="modulepreload" href="src/mg-data.mjs">
<link rel="modulepreload" href="src/focus.mjs">
<link rel="modulepreload" href="src/pwa.mjs">
<link rel="modulepreload" href="src/guide.mjs">
<link rel="modulepreload" href="src/about.mjs">
<script>document.documentElement.dataset.area=/^#(guia|glossario)/.test(location.hash)?"guia":/^#academy/.test(location.hash)?"academia":/^#acervo/.test(location.hash)?"alunos":"neutro";var t='light';try{t=localStorage.getItem('guia-qa-theme')==='dark'?'dark':'light'}catch(e){}document.documentElement.dataset.theme=t;</script>
</head>
<body class="booting">
<a class="skip-link" href="#main" id="skip-content">Ir para o conteúdo</a>
<div id="read-progress" class="read-progress" aria-hidden="true"></div>
<header class="topbar">
  <a class="brand" href="#home"><span class="mark" aria-hidden="true">QE</span><span class="brand-t">Guia Academia QE</span><span class="sr-only">, início</span></a>
  <span id="area-chip" class="area-chip" role="status" aria-label="Ambiente atual" hidden></span>
  <button id="search-btn" class="search-btn" type="button" aria-label="Buscar conceitos, aulas, módulos…" aria-keyshortcuts="Control+K"><svg class="ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3"/></svg><span><span class="sb-long">Buscar conceitos, aulas, módulos…</span><span class="sb-short">Buscar</span></span><kbd class="kbd-ctrlk" aria-hidden="true"></kbd></button>
  <span class="spacer"></span>
  <button id="install" class="btn ghost sm" type="button" hidden>Instalar</button>
  <button id="theme" class="icon-btn" type="button" aria-label="Alternar tema"></button>
</header>
<div id="net" class="net" role="status" hidden></div>
<div id="update-bar" class="update-bar" role="status" hidden></div>
<div class="shell">
  <aside class="side" aria-label="Menu"><nav id="nav" aria-label="Navegação principal"></nav><p class="side-foot">Local First · sem cadastro<br>Material independente de estudo<br><button type="button" class="link-btn" id="side-about">Sobre o aplicativo</button> <span id="side-version"></span> · <button type="button" class="link-btn" id="side-update">Atualizar</button></p></aside>
  <main id="main" tabindex="-1"><div class="page boot" aria-busy="true"><div class="sk sk-h"></div><div class="sk sk-p"></div><div class="sk sk-card"></div><div class="sk-row"><div class="sk sk-tile"></div><div class="sk sk-tile"></div><div class="sk sk-tile"></div></div></div></main>
</div>
<nav class="mobile" id="mobile" aria-label="Navegação principal (celular)"></nav>
<noscript><p class="page">Este guia precisa de JavaScript para funcionar. O <a href="classico.html">Guia QA clássico</a> funciona sem ele.</p></noscript>
<script type="module" src="src/app.mjs"></script>
</body>
</html>
