/**
 * Aislamiento de variables de entorno (criterio de evaluación: Pruebas de API).
 * Toda la configuración sale de .env / variables de entorno con defaults seguros;
 * ningún spec accede a process.env directamente.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

module.exports = {
  baseUrl: process.env.API_BASE_URL || 'https://dummyjson.com',
  credentials: {
    username: process.env.API_USER || 'emilys',
    password: process.env.API_PASSWORD || 'emilyspass',
  },
  // SLA de rendimiento exigido: respuesta < 1.5 s
  slaMs: Number(process.env.SLA_MS) || 1500,
};
