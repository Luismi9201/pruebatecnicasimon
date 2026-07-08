const AppScreen = require('./AppScreen');

/**
 * Pantalla de detalle de producto.
 */
class ProductDetailScreen extends AppScreen {
  get selectors() {
    return {
      productName: this.byId('productTV'),
      productPrice: this.byId('priceTV'),
      addToCartButton: this.byAccessibility('Tap to add product to cart'),
    };
  }

  async waitForScreen() {
    await this.waitForVisible(this.selectors.productName);
    await this.waitForVisible(this.selectors.addToCartButton);
  }

  async isDisplayed(timeout = 15000) {
    return this.isVisible(this.selectors.addToCartButton, timeout);
  }

  async getProductName() {
    return this.getText(this.selectors.productName);
  }

  async addToCart() {
    await this.tap(this.selectors.addToCartButton);
  }
}

module.exports = new ProductDetailScreen();
