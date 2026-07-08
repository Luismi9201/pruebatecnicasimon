const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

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
      'appium:adbExecTimeout': 60000,
    },
  ],

  logLevel: 'warn',
  bail: 0,
  // Espera dinámica global para waitForDisplayed/waitForExist (sin sleeps fijos)
  waitforTimeout: 15000,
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

  /** Evidencia automática: screenshot adjunto al reporte Allure en cada fallo */
  afterTest: async function (test, context, { error }) {
    if (error) {
      await browser.takeScreenshot();
    }
  },
};
