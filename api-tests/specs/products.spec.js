/**
 * Suite: Productos (DummyJSON /products)
 * Cubre: peticiones mutables POST/PUT con payloads dinámicos, aserciones de
 * estado y cabeceras, validación de contrato (JSON Schema) y SLA < 1.5 s.
 */
const { test, expect } = require('@playwright/test');
const env = require('../config/env');
const { validateSchema, timedRequest } = require('../config/helpers');
const { buildDemoProduct, buildProductUpdate } = require('../config/data-factory');
const {
  productSchema,
  productCreatedSchema,
  productUpdatedSchema,
} = require('../config/schemas/product.schemas');

let api;

test.beforeAll(async ({ playwright }) => {
  api = await playwright.request.newContext({ baseURL: env.baseUrl });
  await api.get('/test'); // warm-up de conexión (ver README, metodología SLA)
});

test.afterAll(async () => {
  await api.dispose();
});

test.describe('Productos - contrato y mutaciones', () => {
  test('GET /products/1: contrato completo del recurso, cabeceras y SLA', async () => {
    const { response, elapsedMs } = await timedRequest(() => api.get('/products/1'));

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    // La API expone ETag: soporta validación de caché (relevante para clientes móviles)
    expect(response.headers()['etag'], 'se espera cabecera ETag').toBeTruthy();

    const body = await response.json();
    const { valid, errors } = validateSchema(productSchema, body);
    expect(valid, `contrato de producto inválido: ${errors}`).toBe(true);
    expect(body.id).toBe(1);

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('POST /products/add: creación con payload dinámico devuelve 201 y eco íntegro', async () => {
    const payload = buildDemoProduct();

    const { response, elapsedMs } = await timedRequest(() =>
      api.post('/products/add', { data: payload })
    );

    expect(response.status(), 'la creación debe responder 201 Created').toBe(201);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = await response.json();
    const { valid, errors } = validateSchema(productCreatedSchema, body);
    expect(valid, `contrato de creación inválido: ${errors}`).toBe(true);

    // La API debe devolver el eco íntegro del payload enviado + id asignado
    expect(body.title).toBe(payload.title);
    expect(body.price).toBe(payload.price);
    expect(body.category).toBe(payload.category);
    expect(body.id).toBeGreaterThan(0);

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('PUT /products/1: actualización parcial devuelve 200 y recurso fusionado', async () => {
    const update = buildProductUpdate();

    const { response, elapsedMs } = await timedRequest(() =>
      api.put('/products/1', { data: update })
    );

    expect(response.status(), 'la actualización debe responder 200 OK').toBe(200);

    const body = await response.json();
    const { valid, errors } = validateSchema(productUpdatedSchema, body);
    expect(valid, `contrato de actualización inválido: ${errors}`).toBe(true);

    // Campos actualizados reflejan el payload; el resto del recurso se conserva
    expect(body.id).toBe(1);
    expect(body.title).toBe(update.title);
    expect(body.price).toBe(update.price);
    expect(body.description.length).toBeGreaterThan(0);

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('GET /products/0: recurso inexistente responde 404 con mensaje', async () => {
    const { response } = await timedRequest(() => api.get('/products/0'));

    expect(response.status(), 'id inexistente debe responder 404').toBe(404);
    const body = await response.json();
    expect(body.message).toContain('not found');
  });
});
