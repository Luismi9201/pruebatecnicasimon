const AppScreen = require('./AppScreen');

/**
 * Pantalla de inicio de sesión.
 * Localizadores: accessibility ids oficiales de la app + resource-ids para
 * los mensajes de error (verificables con Appium Inspector).
 */
class LoginScreen extends AppScreen {
  get selectors() {
    return {
      usernameInput: this.byAccessibility('Username input field'),
      passwordInput: this.byAccessibility('Password input field'),
      loginButton: this.byAccessibility('Tap to login with given credentials'),
      usernameError: this.byId('nameErrorTV'),
      passwordError: this.byId('passwordErrorTV'),
    };
  }

  async waitForScreen() {
    await this.waitForVisible(this.selectors.usernameInput);
  }

  async login({ username, password }) {
    await this.waitForScreen();
    if (username) await this.type(this.selectors.usernameInput, username);
    if (password) await this.type(this.selectors.passwordInput, password);
    await this.tap(this.selectors.loginButton);
  }

  async submitEmptyForm() {
    await this.waitForScreen();
    await this.tap(this.selectors.loginButton);
  }

  async getCredentialsErrorText() {
    return this.getText(this.selectors.passwordError);
  }

  async getUsernameErrorText() {
    return this.getText(this.selectors.usernameError);
  }
}

module.exports = new LoginScreen();
