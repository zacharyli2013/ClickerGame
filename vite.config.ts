import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "worker-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

export default defineConfig({
  // Relative assets let the same build run at a domain root, in a GitHub Pages
  // project subpath (/ClickerGame/), or from any static subdirectory.
  base: './',
  plugins: [
    react(),
    {
      name: 'money-clicker-csp',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: contentSecurityPolicy,
            },
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  server: {
    watch: {
      ignored: [
        '**/.chrome-test-profile/**',
        '**/.pnpm-store/**',
        '**/artifacts/**',
        '**/test-results/**',
        '**/playwright-report/**',
      ],
    },
  },
  test: {
    environment: 'node',
    pool: 'threads',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      reporter: ['text'],
    },
  },
});
