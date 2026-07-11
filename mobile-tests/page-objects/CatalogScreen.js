const AppScreen = require('./AppScreen');

/**
 * Pantalla de catálogo (pantalla principal tras el arranque / login).
 */
class CatalogScreen extends AppScreen {
  get selectors() {
    return {
      screenTitle: this.byText('Products'),
      productImages: this.byAccessibility('Product Image'),
      productTitles: this.byId('titleTV'),
      productPrices: this.byId('priceTV'),
    };
  }

  /**
   * Espera el catálogo descartando diálogos de sistema en el mismo loop.
   * Evita waitForDisplayed anidados (que quemaban timeout aunque el catálogo
   * ya estuviera listo detrás del diálogo).
   */
  async waitForScreen() {
    const timeout = browser.options.waitforTimeout;
    await browser.waitUntil(
      async () => {
        const dontShowAgain = await $('android=new UiSelector().text("Don\'t Show Again")');
        if (await dontShowAgain.isDisplayed().catch(() => false)) {
          await dontShowAgain.click();
          return false;
        }
        const title = await $(this.selectors.screenTitle);
        return title.isDisplayed().catch(() => false);
      },
      {
        timeout,
        interval: 750,
        timeoutMsg: `El catálogo ("Products") no fue visible tras ${timeout}ms (¿diálogo de sistema bloqueando?)`,
      }
    );
    await this.waitForVisible(this.selectors.productTitles);
  }

  async isDisplayed(timeout = 15000) {
    return this.isVisible(this.selectors.screenTitle, timeout);
  }

  /** Nombre del producto en la posición `index` del catálogo */
  async getProductName(index = 0) {
    await this.waitForScreen();
    const titles = await $$(this.selectors.productTitles);
    return titles[index].getText();
  }

  /**
   * Abre el detalle del producto en la posición `index`.
   * Verificado con page source real: titleTV tiene clickable="false"; el
   * click de navegación está en productIV (la imagen), no en el título.
   */
  async openProduct(index = 0) {
    await this.waitForScreen();
    const images = await $$(this.selectors.productImages);
    await images[index].click();
  }
}

module.exports = new CatalogScreen();
