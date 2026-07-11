/**
 * Suite: Autenticación (DummyJSON /auth)
 * Cubre: petición mutable (POST), aserciones de estado y cabeceras,
 * validación de contrato (JSON Schema), SLA < 1.5 s y flujo negativo.
 */
const { test, expect } = require('@playwright/test');
const env = require('../config/env');
const { validateSchema, timedRequest } = require('../config/helpers');
const {
  loginSuccessSchema,
  authErrorSchema,
  currentUserSchema,
} = require('../config/schemas/auth.schemas');

let api;

test.beforeAll(async ({ playwright }) => {
  api = await playwright.request.newContext({ baseURL: env.baseUrl });
  // Warm-up: TLS/DNS + el mismo endpoint que mide el SLA (POST /auth/login).
  // Un GET /test no calienta el path de autenticación; la primera login medía
  // a menudo > 1.5 s por arranque en frío contra DummyJSON.
  await api.get('/test');
  await api.post('/auth/login', { data: env.credentials });
});

test.afterAll(async () => {
  await api.dispose();
});

test.describe('Autenticación - POST /auth/login', () => {
  test('login exitoso: 200, cabeceras, contrato y SLA', async () => {
    const { response, elapsedMs } = await timedRequest(() =>
      api.post('/auth/login', { data: env.credentials })
    );

    // Aserciones de estado y cabeceras
    expect(response.status(), 'el login debe responder 200 OK').toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    // Validación de contrato (JSON Schema)
    const body = await response.json();
    const { valid, errors } = validateSchema(loginSuccessSchema, body);
    expect(valid, `contrato de login inválido: ${errors}`).toBe(true);

    // Aserciones de negocio
    expect(body.username).toBe(env.credentials.username);
    expect(body.accessToken).not.toBe(body.refreshToken);

    // SLA de rendimiento
    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('credenciales inválidas: 400 y mensaje de error con contrato', async () => {
    const { response, elapsedMs } = await timedRequest(() =>
      api.post('/auth/login', {
        data: { username: 'usuario_inexistente', password: 'clave_incorrecta' },
      })
    );

    expect(response.status(), 'credenciales inválidas deben responder 400').toBe(400);

    const body = await response.json();
    const { valid, errors } = validateSchema(authErrorSchema, body);
    expect(valid, `contrato de error inválido: ${errors}`).toBe(true);
    expect(body.message).toBe('Invalid credentials');

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('token encadenado: GET /auth/me autoriza con el accessToken emitido', async () => {
    const loginRes = await api.post('/auth/login', { data: env.credentials });
    expect(loginRes.status()).toBe(200);
    const { accessToken } = await loginRes.json();

    const { response, elapsedMs } = await timedRequest(() =>
      api.get('/auth/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
    );

    expect(response.status(), 'el token emitido debe autorizar /auth/me').toBe(200);

    const body = await response.json();
    const { valid, errors } = validateSchema(currentUserSchema, body);
    expect(valid, `contrato de usuario inválido: ${errors}`).toBe(true);
    expect(body.username).toBe(env.credentials.username);

    expect(elapsedMs, `SLA violado: respuesta ${elapsedMs}ms (límite ${env.slaMs}ms)`).toBeLessThan(env.slaMs);
  });

  test('petición sin token a recurso protegido: rechazo con contrato de error', async ({ playwright }) => {
    // Hallazgo documentado: el login setea el token también como cookie, y un
    // contexto compartido la reutilizaría autenticando la petición "sin token".
    // Se usa un contexto limpio para garantizar la ausencia real de credenciales.
    const cleanContext = await playwright.request.newContext({ baseURL: env.baseUrl });
    try {
      const { response } = await timedRequest(() => cleanContext.get('/auth/me'));

      expect(response.status(), 'sin token debe rechazar la petición').toBeGreaterThanOrEqual(400);
      expect(response.status()).toBeLessThan(500);

      const body = await response.json();
      const { valid, errors } = validateSchema(authErrorSchema, body);
      expect(valid, `contrato de error inválido: ${errors}`).toBe(true);
    } finally {
      await cleanContext.dispose();
    }
  });
});
