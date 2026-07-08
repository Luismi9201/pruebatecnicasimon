/**
 * Flujo obligatorio: Navegación entre pantallas.
 * Prioridad MEDIA-ALTA: valida la integridad del grafo de navegación
 * (catálogo ↔ detalle ↔ menú), base de cualquier flujo de usuario.
 */
const menu = require('../page-objects/MenuComponent');
const catalogScreen = require('../page-objects/CatalogScreen');
const productDetailScreen = require('../page-objects/ProductDetailScreen');
const loginScreen = require('../page-objects/LoginScreen');

describe('Navegación entre pantallas', () => {
  beforeEach(async () => {
    await menu.relaunchApp();
    await catalogScreen.waitForScreen();
  });

  it('navega del catálogo al detalle de producto y de vuelta', async () => {
    const expectedName = await catalogScreen.getProductName(0);

    // Pantalla 1 → Pantalla 2: catálogo → detalle
    await catalogScreen.openProduct(0);
    await productDetailScreen.waitForScreen();
    const detailName = await productDetailScreen.getProductName();
    expect(detailName).toEqual(expectedName);

    // Pantalla 2 → Pantalla 1: regreso con botón físico/back
    await productDetailScreen.goBack();
    const backInCatalog = await catalogScreen.isDisplayed();
    expect(backInCatalog).toBe(true);
  });

  it('navega por el menú lateral: catálogo → login → catálogo', async () => {
    // Catálogo → pantalla de Login vía menú hamburguesa
    await menu.goToLogin();
    await loginScreen.waitForScreen();

    // Login → Catálogo vía menú hamburguesa
    await menu.goToCatalog();
    const backInCatalog = await catalogScreen.isDisplayed();
    expect(backInCatalog).toBe(true);
  });
});
