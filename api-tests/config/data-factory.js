/**
 * Fábrica de datos dinámicos (aislamiento de datos de prueba).
 * Cada ejecución genera payloads únicos para evitar acoplamiento entre tests
 * y detectar problemas de idempotencia en el backend.
 */

/** Producto de telemetría IoT con nombre único por ejecución. */
function buildTelemetryProduct() {
  const runId = Date.now();
  return {
    title: `GPS Tracker AVL-${runId}`,
    description: 'Dispositivo de rastreo vehicular con reporte en tiempo real',
    price: Number((Math.random() * 200 + 50).toFixed(2)),
    category: 'iot-devices',
    stock: Math.floor(Math.random() * 100) + 1,
  };
}

/** Actualización parcial de producto con valores únicos. */
function buildProductUpdate() {
  return {
    title: `Tracker actualizado ${Date.now()}`,
    price: Number((Math.random() * 500 + 100).toFixed(2)),
  };
}

/**
 * Carrito con productos y cantidades aleatorias.
 * Devuelve también los agregados esperados para asertar consistencia.
 */
function buildCartPayload() {
  const products = [
    { id: 144, quantity: Math.floor(Math.random() * 3) + 1 },
    { id: 98, quantity: Math.floor(Math.random() * 3) + 1 },
  ];
  return {
    payload: { userId: 1, products },
    expected: {
      totalProducts: products.length,
      totalQuantity: products.reduce((sum, p) => sum + p.quantity, 0),
    },
  };
}

module.exports = { buildTelemetryProduct, buildProductUpdate, buildCartPayload };
