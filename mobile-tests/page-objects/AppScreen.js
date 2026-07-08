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

  /** Espera dinámica explícita: visible antes de interactuar */
  async waitForVisible(selector, timeout = 15000) {
    const el = await $(selector);
    await el.waitForDisplayed({
      timeout,
      timeoutMsg: `El elemento "${selector}" no fue visible tras ${timeout}ms`,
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

  async isVisible(selector, timeout = 15000) {
    try {
      await this.waitForVisible(selector, timeout);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Reinicia la app para aislar el estado entre specs
   * (cada prueba parte de un estado conocido, sin datos residuales).
   */
  async relaunchApp() {
    await driver.terminateApp(AppScreen.PACKAGE);
    await driver.activateApp(AppScreen.PACKAGE);
  }

  async goBack() {
    await driver.back();
  }
}

module.exports = AppScreen;
