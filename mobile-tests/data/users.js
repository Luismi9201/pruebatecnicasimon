/**
 * Datos de prueba aislados de los specs (criterio: aislamiento de datos).
 * Credenciales de demo embebidas en la app SauceLabs My Demo App; no son
 * secretos reales. La propia pantalla de login de la app las sugiere.
 */
module.exports = {
  valid: {
    username: 'bod@example.com',
    password: '10203040',
  },
  // La app no valida credenciales contra un backend real: cualquier usuario
  // no vacío que no esté en la lista de demo entra sin error (verificado
  // ejecutando la suite, ver AI_USAGE.md). El único caso negativo real es
  // esta cuenta, documentada en pantalla como "(locked out)".
  invalid: {
    username: 'alice@example.com',
    password: '10203040',
  },
};
