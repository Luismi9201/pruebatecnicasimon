const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

// Appium/uiautomator2 necesitan ANDROID_HOME (o ANDROID_SDK_ROOT) en el entorno
// del proceso que ejecuta wdio. Setear la variable a nivel de usuario en Windows
// (SetEnvironmentVariable) no la propaga a procesos ya abiertos (p. ej. el IDE),
// así que la resolvemos aquí de forma explícita para que la suite sea reproducible
// sin depender de configuración manual previa de la máquina.
if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT) {
  const defaultSdkPath = process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') // Windows
    : path.join(process.env.HOME || '', 'Library', 'Android', 'sdk'); // macOS/Linux
  process.env.ANDROID_HOME = defaultSdkPath;
}
process.env.ANDROID_SDK_ROOT = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME;

const APP_PATH = path.resolve(__dirname, '..', process.env.APP_PATH || 'mda-2.2.0-25.apk');

exports.config = {
  runner: 'local',
  specs: ['./specs/**/*.spec.js'],
  maxInstances: 1,

  // El servicio de Appium se levanta y se apaga automáticamente con la suite
  services: [
    [
      'appium',
      {
        args: { address: '127.0.0.1', port: 4723 },
        logPath: path.resolve(__dirname, '..', 'reports'),
      },
    ],
  ],
  hostname: '127.0.0.1',
  port: 4723,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
      ...(process.env.ANDROID_PLATFORM_VERSION
        ? { 'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION }
        : {}),
      'appium:app': APP_PATH,
      // La app abre con SplashActivity y navega sola: aceptar cualquier activity
      'appium:appWaitActivity': '*',
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
      'appium:uiautomator2ServerInstallTimeout': 120000,
      // Default es 30000ms: insuficiente en emuladores con recursos limitados,
      // donde levantar el proceso de instrumentación puede tardar más.
      'appium:uiautomator2ServerLaunchTimeout': 90000,
      'appium:androidInstallTimeout': 120000,
      'appium:adbExecTimeout': 60000,
    },
  ],

  logLevel: 'warn',
  bail: 0,
  // Espera dinámica global para waitForDisplayed/waitForExist (sin sleeps fijos).
  // 30s en vez de los 15s por defecto: en hardware con RAM ajustada, el propio
  // servidor UiAutomator2 añade latencia perceptible a cada consulta de elementos.
  waitforTimeout: 30000,
  connectionRetryTimeout: 180000,
  connectionRetryCount: 2,

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 180000,
  },

  reporters: [
    'spec',
    [
      'allure',
      {
        outputDir: path.resolve(__dirname, '..', 'reports', 'allure-results'),
        disableWebdriverStepsReporting: true,
        disableWebdriverScreenshotsReporting: false,
      },
    ],
  ],

  /**
   * Evidencia automática en cada fallo: screenshot para Allure + volcado del
   * page source real a disco, para diagnosticar selectores sin necesidad de
   * reproducir el estado manualmente.
   */
  afterTest: async function (test, context, { error }) {
    if (error) {
      await browser.takeScreenshot();
      const fs = require('fs');
      const source = await browser.getPageSource();
      const safeName = test.title.replace(/[^a-z0-9]+/gi, '_');
      fs.writeFileSync(
        path.resolve(__dirname, '..', 'reports', `pagesource_${safeName}.xml`),
        source
      );
    }
  },
};
