/**
 * Helpers transversales de la suite API:
 *  - Validación de contratos con JSON Schema (Ajv)
 *  - Medición de tiempo de respuesta para asertar el SLA
 */
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

/**
 * Valida `data` contra `schema`. Devuelve un mensaje legible con TODOS los
 * errores de contrato para que el reporte sea accionable, no solo el primero.
 */
function validateSchema(schema, data) {
  const validate = ajv.compile(schema);
  const valid = validate(data);
  return {
    valid,
    errors: valid
      ? null
      : validate.errors
          .map((e) => `${e.instancePath || '(raíz)'} ${e.message}`)
          .join('; '),
  };
}

/**
 * Ejecuta una petición midiendo el tiempo de respuesta en ms.
 * Playwright no expone timings de red, así que se mide alrededor de la llamada.
 * @param {Function} requestFn - función async que ejecuta la petición y devuelve APIResponse
 * @returns {{ response: import('@playwright/test').APIResponse, elapsedMs: number }}
 */
async function timedRequest(requestFn) {
  const start = Date.now();
  const response = await requestFn();
  const elapsedMs = Date.now() - start;
  return { response, elapsedMs };
}

module.exports = { validateSchema, timedRequest };
