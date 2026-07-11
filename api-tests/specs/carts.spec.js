/**
 * Suite: Carritos / Transacciones (DummyJSON /carts)
 * Emula la ingesta de una transacción: POST con payload dinámico, aserciones
 * de estado, contrato JSON Schema, consistencia de agregados y SLA < 1.5 s.
 */
const { test, expect } = require('@playwright/test');
const env = require('../config/env');
const { validateSchema, timedRequest } = require('../config/helpers');
const { buildCartPayload } = require('../config/data-factory');
const { cartCreatedSchema } = require('../config/schemas/cart.schemas');

let api;

test.beforeAll(async ({ playwright }) => {
  api = await playwright.request.newContext({ baseURL: env.baseUrl });
  await api.get('/test'); // warm-up de conexión (ver README, metodología SLA)
});

test.afterAll(async () => {
  await api.dispose();
});

test.describe('Carritos - POST /carts/add', () => {
  test('crear carrito con payload dinámico: 201, contrato y consistencia de totales', async () => {
    const { payload, expected } = buildCartPayload();

    const { response, elapsedMs } = await timedRequest(() =>
      api.post('/carts/add', { data: payload })
    );

    expect(response.status(), 'la creación del carrito debe responder 201').toBe(201);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = await response.json();
    const { valid, errors } = validateSchema(cartCreatedSchema, body);
    expect(valid, `contrato de carrito inválido: ${errors}`).toBe(true);

    // Consistencia de agregados. Hallazgo documentado: la API puede reordenar
    // los productos en la respuesta, por eso NO se asertan cantidades por
    // posición sino los totales del carrito.
    expect(body.userId).toBe(payload.userId);
    expect(body.totalProducts).toBe(expected.totalProducts);
    expect(body.totalQuantity).toBe(expected.totalQuantity);

    // Los ids enviados deben estar presentes en la respuesta (sin importar orden)
    const returnedIds = body.products.map((p) => p.id).sort();
    const sentIds = payload.products.map((p) => p.id).sort();
    expect(returnedIds).toEqual(sentIds);

    // Coherencia aritmética: total >= discountedTotal
    expect(body.total).toBeGreaterThanOrEqual(body.discountedTotal);

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('carrito con producto inexistente: la API no debe aceptar datos corruptos silenciosamente', async () => {
    const { response } = await timedRequest(() =>
      api.post('/carts/add', {
        data: { userId: 1, products: [{ id: 999999, quantity: 1 }] },
      })
    );

    // DummyJSON ignora ids inexistentes: el carrito no debe incluirlos
    if (response.status() === 201) {
      const body = await response.json();
      const ids = (body.products || []).map((p) => p.id);
      expect(ids, 'un producto inexistente no debe entrar al carrito').not.toContain(999999);
    } else {
      expect(response.status()).toBeGreaterThanOrEqual(400);
    }
  });
});
