const AppScreen = require('./AppScreen');

/**
 * Componente transversal: barra superior y menú lateral (hamburguesa).
 * Presente en casi todas las pantallas de la app.
 */
class MenuComponent extends AppScreen {
  get selectors() {
    return {
      openMenuButton: this.byAccessibility('View menu'),
      loginMenuItem: this.byAccessibility('Login Menu Item'),
      // Verificado con page source real: el item "Catalog" del menú no tiene
      // content-desc (solo el de "Log In" lo tiene); se localiza por texto
      // sobre el resource-id compartido itemTV (ver AI_USAGE.md).
      catalogMenuItem: this.byText('Catalog'),
      cartIcon: this.byId('cartRL'),
      cartBadge: this.byId('cartTV'),
    };
  }

  async openMenu() {
    await this.tap(this.selectors.openMenuButton);
  }

  async goToLogin() {
    await this.openMenu();
    await this.tap(this.selectors.loginMenuItem);
  }

  async goToCatalog() {
    await this.openMenu();
    await this.tap(this.selectors.catalogMenuItem);
  }

  async openCart() {
    await this.tap(this.selectors.cartIcon);
  }

  /**
   * Espera dinámica al cambio de estado del carrito: el badge con el número
   * de ítems aparece de forma asíncrona tras añadir un producto.
   */
  async waitForCartBadgeCount(expectedCount, timeout) {
    const effectiveTimeout = timeout ?? browser.options.waitforTimeout;
    const badge = await $(this.selectors.cartBadge);
    await badge.waitForDisplayed({ timeout: effectiveTimeout });
    await browser.waitUntil(
      async () => (await badge.getText()) === String(expectedCount),
      {
        timeout: effectiveTimeout,
        timeoutMsg: `El contador del carrito no llegó a "${expectedCount}" en ${effectiveTimeout}ms`,
      }
    );
    return badge.getText();
  }
}

module.exports = new MenuComponent();
