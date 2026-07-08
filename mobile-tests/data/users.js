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
  invalid: {
    username: 'usuario.inexistente@example.com',
    password: 'clave-incorrecta',
  },
};
