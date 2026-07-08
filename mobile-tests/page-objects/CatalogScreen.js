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

  async waitForScreen() {
    await this.waitForVisible(this.selectors.screenTitle);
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

  /** Abre el detalle del producto en la posición `index` */
  async openProduct(index = 0) {
    await this.waitForScreen();
    const titles = await $$(this.selectors.productTitles);
    await titles[index].click();
  }
}

module.exports = new CatalogScreen();
