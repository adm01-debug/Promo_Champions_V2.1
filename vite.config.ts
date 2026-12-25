import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { resolve } from 'path';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import { sentryVitePlugin } from '@sentry/vite-plugin';

const { version: APP_VERSION } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
) as { version: string };

// https://vite.dev/config/
export default defineConfig({
  // VERCEL_ENV ('production' | 'preview' | 'development') só existe no build da
  // Vercel e não tem prefixo VITE_, então precisa vir por define. Consumido em
  // src/config/deployEnv.ts para avisar quando um preview fala com o banco de
  // produção.
  define: {
    __DEPLOY_ENV__: JSON.stringify(process.env.VERCEL_ENV ?? ''),
    // Etapa 158 (A-15): versão do package.json disponível no bundle e no rodapé
    // do login, para saber qual release está no ar sem abrir o repositório.
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    // Etapa 158 (A-15): sem a versão no HTML não dá para dizer qual código está
    // no ar. O valor sai do package.json no build; placeholder em index.html.
    {
      name: 'inject-app-version',
      transformIndexHtml: (html: string) => html.replaceAll('%APP_VERSION%', APP_VERSION),
    },
    react(),
    VitePWA({
      injectRegister: false,
      filename: 'pwa-sw.js',
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      workbox: {
        // O SW é gerado depois do envio ao Sentry: o mapa dele ficaria publicado.
        sourcemap: false,
        cleanupOutdatedCaches: true,
        // Precache do caminho crítico: CSS/imagens + os chunks JS eager do build
        // (entry index-*, runtime rolldown-runtime-* e o vendor catch-all —
        // `vendor-????????.js` casa apenas o hash de 8 chars, excluindo os
        // chunks lazy `vendor-<nome>-*`). Sem isso o SW prometia cache mas não
        // conseguia recarregar o app offline: index.html sem os bundles.
        globPatterns: [
          '**/*.{css,html,ico,png,svg,woff2}',
          'assets/index-*.js',
          'assets/rolldown-runtime-*.js',
          'assets/vendor-????????.js',
        ],
        // Shell do SPA para navegações offline — só é honesto porque o
        // precache acima cobre o JS do caminho crítico.
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 300 },
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
      manifest: {
        name: 'Promo Champions',
        short_name: 'PromoChamp',
        description: 'Sales Performance Platform',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
    // Onda O — bundle-size budget: gera bundle-stats/stats.html + stats.json
    // FORA de dist/ para não estourar o precache do vite-plugin-pwa.
    process.env.ANALYZE_BUNDLE === '1' &&
      visualizer({
        filename: 'bundle-stats/stats.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
        sourcemap: false,
        emitFile: false,
      }),
    process.env.ANALYZE_BUNDLE === '1' &&
      visualizer({
        filename: 'bundle-stats/stats.json',
        template: 'raw-data',
        gzipSize: true,
        brotliSize: true,
        sourcemap: false,
        emitFile: false,
      }),
    // Upload de source maps pro Sentry — só ativa com SENTRY_AUTH_TOKEN, que
    // também liga a geração dos .map (build.sourcemap); sem token, no-op.
    process.env.SENTRY_AUTH_TOKEN &&
      sentryVitePlugin({
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        telemetry: false,
        sourcemaps: { delete: true },
      }),
    // Higiene: os .map sao gerados com sourcemap:'hidden' para dar pilha legivel ao
    // registro de erro (etapa 151). Depois do upload (quando ha token) eles nao podem
    // sobrar no pacote publicado — e a remocao nao pode depender do token existir.
    // `enforce:'post'` mantem este closeBundle depois do plugin do Sentry.
    {
      name: 'remove-sourcemaps-after-upload',
      apply: 'build',
      enforce: 'post',
      closeBundle() {
        const assetsDir = resolve(__dirname, 'dist/assets');
        let removed = 0;
        try {
          for (const entry of readdirSync(assetsDir)) {
            if (!entry.endsWith('.map')) continue;
            rmSync(resolve(assetsDir, entry), { force: true });
            removed += 1;
          }
        } catch {
          return; // dist/assets ausente: nada a remover
        }
        if (removed > 0) {
          console.info(`[sourcemaps] ${removed} mapa(s) removido(s) de dist/assets`);
        }
      },
    },
  ].filter((p): p is Exclude<typeof p, false | '' | null | undefined> => Boolean(p)),
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      // O exports map do zustand usa curinga ("./*" -> "./esm/*.mjs") e o
      // bundler nao resolve esse padrao no build de producao: falha com
      // "No such file or directory". Os aliases apontam direto para o arquivo
      // ESM que existe em disco.
      //
      // DUAS CORRECOES FEITAS EM 2026-12-02, as duas descobertas quando o
      // @xyflow/react 13 passou a importar zustand/shallow e zustand/vanilla:
      //
      // 1. Extensao: os caminhos foram escritos para o zustand 4.5.7, que
      //    publicava esm/*.js. O zustand 5 publica esm/*.mjs, entao TODOS
      //    apontavam para arquivo inexistente. Ficou invisivel porque nada
      //    importava esses sub-caminhos.
      //
      // 2. ORDEM: alias do Vite casa por PREFIXO. Com 'zustand/vanilla' antes
      //    de 'zustand/vanilla/shallow', o import
      //    `from 'zustand/vanilla/shallow'` (que o proprio
      //    zustand/esm/shallow.mjs faz) virava
      //    .../esm/vanilla.mjs/shallow -> "Not a directory". Os sub-caminhos
      //    mais especificos precisam vir PRIMEIRO. Nao reordene sem rodar
      //    `npm run build`.
      'zustand/middleware/immer': resolve(
        __dirname,
        'node_modules/zustand/esm/middleware/immer.mjs'
      ),
      'zustand/vanilla/shallow': resolve(
        __dirname,
        'node_modules/zustand/esm/vanilla/shallow.mjs'
      ),
      'zustand/react/shallow': resolve(
        __dirname,
        'node_modules/zustand/esm/react/shallow.mjs'
      ),
      'zustand/traditional': resolve(
        __dirname,
        'node_modules/zustand/esm/traditional.mjs'
      ),
      'zustand/shallow': resolve(__dirname, 'node_modules/zustand/esm/shallow.mjs'),
      'zustand/vanilla': resolve(__dirname, 'node_modules/zustand/esm/vanilla.mjs'),
      'zustand/middleware': resolve(__dirname, 'node_modules/zustand/esm/middleware.mjs'),
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', '@supabase/supabase-js'],
  },
  esbuild: {
    // Strip console.log/debug in production; keep error/warn (forwarded to errorTracking).
    drop: process.env.NODE_ENV === 'production' ? ['debugger'] : [],
    pure:
      process.env.NODE_ENV === 'production'
        ? ['console.log', 'console.debug', 'console.info']
        : [],
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 800,
    // Sem token não há envio, e mapa gerado só arriscaria publicar o código-fonte.
    sourcemap: process.env.SENTRY_AUTH_TOKEN ? 'hidden' : false,
    modulePreload: {
      // O Rollup inclui vendor-pdf/vendor-markdown entre as dependências de
      // modulepreload das rotas por estarem agrupados em manualChunks compartilhados.
      // Somente exportações em PDF e o assistente de IA carregado via React.lazy()
      // precisam deles. Removê-los do preload evita ~193 KB gzip antecipados; os
      // chunks continuam sendo baixados sob demanda quando o lazy() é resolvido.
      resolveDependencies: (_filename, deps) =>
        deps.filter(dep => !/vendor-(pdf|markdown)-/.test(dep)),
    },
    rollupOptions: {
      output: {
        manualChunks: id => {
          // O preload-helper do Vite (módulo virtual, fora de node_modules) é
          // dependência estática do entry para todo import() dinâmico. Sem esta
          // regra o Rollup o alocava dentro de vendor-pdf, arrastando 591 KB de
          // jspdf para o caminho crítico por causa de uma função de ~20 linhas.
          if (
            id.startsWith('\0vite/') ||
            id.includes('vite/preload-helper') ||
            id.includes('vite/modulepreload-polyfill')
          ) {
            return 'vendor';
          }
          if (!id.includes('node_modules')) return;
          // INVARIANTE: react/react-dom/scheduler/router, Radix e o catch-all
          // vivem TODOS no mesmo chunk eager 'vendor'. Um vendor-core separado
          // cria ciclo (Radix importa peers fora de @radix-ui — react-remove-scroll,
          // aria-hidden, @floating-ui — que caem no catch-all, e o catch-all
          // importa React); a ordem de avaliação do ciclo depende da ordem de
          // imports do entry e já quebrou o boot com tela branca/NO_FCP
          // (floating-ui lê React.useLayoutEffect em escopo de módulo antes do
          // chunk do React inicializar). Como o entry importa ambos de qualquer
          // forma, fundir não custa nada no caminho crítico.
          // Data layer — supabase-js pulls postgrest/gotrue/realtime/storage/functions as siblings
          if (id.includes('@tanstack/react-query') || id.includes('@supabase/')) {
            return 'vendor-data';
          }
          // Heavy & lazy-only libs — isolated so they only load on routes that import them
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (
            id.includes('jspdf') ||
            id.includes('html2canvas') ||
            id.includes('html-to-image')
          )
            return 'vendor-pdf';
          if (id.includes('xlsx') || id.includes('exceljs')) return 'vendor-excel';
          if (id.includes('leaflet') || id.includes('react-leaflet'))
            return 'vendor-maps';
          if (id.includes('@xyflow') || id.includes('reactflow')) return 'vendor-flow';
          if (id.includes('@dnd-kit')) return 'vendor-dnd';
          if (id.includes('date-fns')) return 'vendor-date';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (
            id.includes('zod') ||
            id.includes('react-hook-form') ||
            id.includes('@hookform')
          )
            return 'vendor-forms';
          // Subgrafo markdown COMPLETO num chunk só: vfile & cia. caíam no
          // fallback 'vendor' enquanto unist-util-* ia para vendor-markdown,
          // criando a aresta estática vendor → vendor-markdown que puxava o
          // chunk markdown para o preload do entry.
          if (
            id.includes('react-markdown') ||
            id.includes('remark-') ||
            id.includes('rehype-') ||
            id.includes('micromark') ||
            id.includes('mdast-') ||
            id.includes('hast-') ||
            id.includes('unified') ||
            id.includes('unist-') ||
            id.includes('/vfile') ||
            id.includes('estree-util-') ||
            id.includes('/bail/') ||
            id.includes('/trough/') ||
            id.includes('is-plain-obj') ||
            id.includes('devlop') ||
            id.includes('decode-named-character-reference') ||
            id.includes('character-entities') ||
            id.includes('property-information') ||
            id.includes('space-separated-tokens') ||
            id.includes('comma-separated-tokens') ||
            id.includes('/zwitch/') ||
            id.includes('longest-streak') ||
            id.includes('/ccount/') ||
            id.includes('markdown-table') ||
            id.includes('trim-lines') ||
            id.includes('html-url-attributes') ||
            id.includes('style-to-js') ||
            id.includes('style-to-object') ||
            id.includes('inline-style-parser')
          )
            return 'vendor-markdown';
          if (id.includes('papaparse') || id.includes('fuse.js'))
            return 'vendor-data-utils';
          if (id.includes('canvas-confetti')) return 'vendor-confetti';
          if (
            id.includes('cmdk') ||
            id.includes('embla-carousel') ||
            id.includes('vaul') ||
            id.includes('input-otp') ||
            id.includes('react-day-picker') ||
            id.includes('react-resizable-panels') ||
            id.includes('react-window') ||
            id.includes('react-intersection-observer')
          )
            return 'vendor-ui-extras';
          if (
            id.includes('sonner') ||
            id.includes('next-themes') ||
            id.includes('react-helmet-async')
          )
            return 'vendor-ui-utils';
          if (id.includes('@lovable.dev/cloud-auth-js') || id.includes('web-vitals'))
            return 'vendor-platform';
          // Sentry é carregado só por import() dinâmico quando VITE_SENTRY_DSN
          // existe — chunk próprio mantém o SDK fora do caminho crítico.
          if (id.includes('@sentry/')) return 'vendor-sentry';
          return 'vendor';
        },
      },
    },
  },

  server: {
    port: 5173,
    strictPort: true,
    host: true,
  },
});
