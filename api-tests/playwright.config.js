const { defineConfig } = require('@playwright/test');
const env = require('./config/env');

/**
 * Configuración de la suite de API (Playwright Test en modo API-only,
 * no requiere descargar navegadores).
 */
module.exports = defineConfig({
  testDir: './specs',
  timeout: 30_000,
  fullyParallel: false,
  // Un solo worker: DummyJSON es una API pública compartida; correr specs en
  // paralelo satura latencia y hace flaky el SLA (< 1.5 s) sin reflejar un
  // fallo real de contrato. En CI se puede subir si el SUT es dedicado.
  workers: 1,
  // Sin retries en local: un retry silencioso enmascararía violaciones del SLA.
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../reports/api-report', open: 'never' }],
  ],
  use: {
    baseURL: env.baseUrl,
    extraHTTPHeaders: {
      'Content-Type': 'application/json',
    },
  },
});
