/**
 * Flujo obligatorio: Aserción de cambio de estado.
 * Prioridad ALTA: añadir al carrito es el corazón del flujo transaccional;
 * valida un cambio de estado visible (badge) y su consistencia de datos
 * (el producto correcto dentro del carrito).
 */
const menu = require('../page-objects/MenuComponent');
const catalogScreen = require('../page-objects/CatalogScreen');
const productDetailScreen = require('../page-objects/ProductDetailScreen');
const cartScreen = require('../page-objects/CartScreen');

describe('Carrito de compras - cambio de estado', () => {
  beforeEach(async () => {
    await menu.relaunchApp();
    await catalogScreen.waitForScreen();
  });

  it('añadir un producto actualiza el contador del carrito a 1', async () => {
    await catalogScreen.openProduct(0);
    await productDetailScreen.waitForScreen();

    await productDetailScreen.addToCart();

    // Aserción de cambio de estado con espera dinámica (el badge aparece async)
    const badgeCount = await menu.waitForCartBadgeCount(1);
    expect(badgeCount).toEqual('1');
  });

  it('el producto añadido aparece dentro del carrito con el nombre correcto', async () => {
    const expectedName = await catalogScreen.getProductName(0);

    await catalogScreen.openProduct(0);
    await productDetailScreen.waitForScreen();
    await productDetailScreen.addToCart();
    await menu.waitForCartBadgeCount(1);

    await menu.openCart();
    const itemNames = await cartScreen.getItemNames();
    expect(itemNames).toContain(expectedName);
  });
});
