import { defineConfig, devices } from '@playwright/test';

// Endereço do front-end que será testado. O padrão é o Vite do ambiente local de desenvolvimento.
// O front, por sua vez, chama a API definida no VITE_API_URL dele (padrão http://localhost:8080).
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',
  // Os cenários gravam no mesmo banco e usam a mesma API: um de cada vez, na ordem dos arquivos.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
});
