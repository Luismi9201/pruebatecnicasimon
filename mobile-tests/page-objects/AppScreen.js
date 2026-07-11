/**
 * Pantalla base del Page Object Model.
 * Centraliza el paquete de la app, la construcción de localizadores estables
 * (accessibilityId / resource-id, nunca XPath absolutos) y las esperas
 * dinámicas explícitas que usan todas las pantallas.
 */
class AppScreen {
  static PACKAGE = 'com.saucelabs.mydemoapp.android';

  /** Localizador por resource-id (estrategia "id" de Appium → resource-id en Android) */
  byId(id) {
    return `id=${AppScreen.PACKAGE}:id/${id}`;
  }

  /** Localizador por accessibility id (content-desc) — el más estable ante cambios de UI */
  byAccessibility(desc) {
    return `~${desc}`;
  }

  /** Localizador por texto visible usando UiSelector (sin XPath) */
  byText(text) {
    return `android=new UiSelector().text("${text}")`;
  }

  /**
   * Espera dinámica explícita: visible antes de interactuar.
   * Sin timeout explícito, hereda el waitforTimeout global de wdio.conf.js
   * en vez de un valor propio, para que un solo ajuste (p. ej. por hardware
   * con RAM limitada) se aplique a toda la suite de forma consistente.
   */
  async waitForVisible(selector, timeout) {
    const effectiveTimeout = timeout ?? browser.options.waitforTimeout;
    const el = await $(selector);
    await el.waitForDisplayed({
      timeout: effectiveTimeout,
      timeoutMsg: `El elemento "${selector}" no fue visible tras ${effectiveTimeout}ms`,
    });
    return el;
  }

  async tap(selector) {
    const el = await this.waitForVisible(selector);
    await el.click();
  }

  async type(selector, value) {
    const el = await this.waitForVisible(selector);
    await el.clearValue();
    await el.setValue(value);
  }

  async getText(selector) {
    const el = await this.waitForVisible(selector);
    return el.getText();
  }

  async isVisible(selector, timeout) {
    try {
      await this.waitForVisible(selector, timeout);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Descarta el diálogo nativo "Android App Compatibility" (emuladores 16 KB)
   * y similares. Solo pulsa botones conocidos de ese aviso para no interferir
   * con otros diálogos de la app bajo prueba.
   */
  async dismissSystemDialogIfPresent(timeout = 1500) {
    try {
      const dontShowAgain = await $('android=new UiSelector().text("Don\'t Show Again")');
      await dontShowAgain.waitForDisplayed({ timeout });
      await dontShowAgain.click();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Reinicia la app para aislar el estado entre specs.
   * clearApp evita residuales de sesión anterior (carrito, login, flags de UI)
   * que hacen flaky el primer wait del catálogo entre archivos de spec.
   */
  async relaunchApp() {
    await driver.terminateApp(AppScreen.PACKAGE);
    try {
      await driver.execute('mobile: clearApp', { appId: AppScreen.PACKAGE });
    } catch {
      // clearApp no está en todos los drivers/versiones; terminate+activate basta
    }
    await driver.activateApp(AppScreen.PACKAGE);
  }

  async goBack() {
    await driver.back();
  }
}

module.exports = AppScreen;
