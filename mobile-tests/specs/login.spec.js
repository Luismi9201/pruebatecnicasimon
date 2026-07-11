/**
 * Flujo obligatorio: Inicio de sesión.
 * Prioridad ALTA: el login es la puerta de entrada a todo flujo transaccional;
 * un fallo aquí bloquea al 100% de los usuarios autenticados.
 */
const menu = require('../page-objects/MenuComponent');
const loginScreen = require('../page-objects/LoginScreen');
const catalogScreen = require('../page-objects/CatalogScreen');
const users = require('../data/users');

describe('Inicio de sesión (SauceLabs My Demo App)', () => {
  beforeEach(async () => {
    // Aislamiento de estado: cada caso parte de la app recién lanzada
    await menu.relaunchApp();
    await catalogScreen.waitForScreen();
    await menu.goToLogin();
  });

  it('rechaza credenciales inválidas mostrando el mensaje de error', async () => {
    // Hallazgo (ver AI_USAGE.md): la app no valida contra un backend real;
    // cualquier usuario no vacío entra sin error. El único caso negativo
    // real es la cuenta de demo documentada en pantalla como "locked out".
    await loginScreen.login(users.invalid);

    const error = await loginScreen.getCredentialsErrorText();
    expect(error.toLowerCase()).toContain('locked out');
  });

  it('valida campos obligatorios al enviar el formulario vacío', async () => {
    await loginScreen.submitEmptyForm();

    const usernameError = await loginScreen.getUsernameErrorText();
    expect(usernameError.length).toBeGreaterThan(0);
    expect(usernameError.toLowerCase()).toContain('username');
  });

  it('permite iniciar sesión con credenciales válidas y regresa al catálogo', async () => {
    await loginScreen.login(users.valid);

    // Cambio de estado esperado: login exitoso → navegación automática al catálogo
    const backInCatalog = await catalogScreen.isDisplayed();
    expect(backInCatalog).toBe(true);
  });
});
