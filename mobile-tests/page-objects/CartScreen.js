const AppScreen = require('./AppScreen');

/**
 * Pantalla del carrito de compras.
 */
class CartScreen extends AppScreen {
  get selectors() {
    return {
      screenTitle: this.byText('My Cart'),
      itemTitles: this.byId('titleTV'),
      checkoutButton: this.byAccessibility('Confirms products for checkout'),
    };
  }

  async waitForScreen() {
    await this.waitForVisible(this.selectors.screenTitle);
  }

  async isDisplayed(timeout = 15000) {
    return this.isVisible(this.selectors.screenTitle, timeout);
  }

  /** Nombres de los productos actualmente en el carrito */
  async getItemNames() {
    await this.waitForScreen();
    const titles = await $$(this.selectors.itemTitles);
    const names = [];
    for (const t of titles) {
      names.push(await t.getText());
    }
    return names;
  }
}

module.exports = new CartScreen();
