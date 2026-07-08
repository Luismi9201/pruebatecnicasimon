/**
 * Contratos JSON Schema del dominio de autenticación (DummyJSON /auth).
 * Estructuras verificadas empíricamente contra la API real antes de codificar.
 */

const loginSuccessSchema = {
  type: 'object',
  required: [
    'accessToken',
    'refreshToken',
    'id',
    'username',
    'email',
    'firstName',
    'lastName',
    'gender',
    'image',
  ],
  properties: {
    accessToken: { type: 'string', minLength: 20 },
    refreshToken: { type: 'string', minLength: 20 },
    id: { type: 'integer', minimum: 1 },
    username: { type: 'string', minLength: 1 },
    email: { type: 'string', format: 'email' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    gender: { type: 'string', enum: ['male', 'female'] },
    image: { type: 'string', format: 'uri' },
  },
  additionalProperties: true,
};

const authErrorSchema = {
  type: 'object',
  required: ['message'],
  properties: {
    message: { type: 'string', minLength: 1 },
  },
  additionalProperties: true,
};

const currentUserSchema = {
  type: 'object',
  required: ['id', 'username', 'email', 'firstName', 'lastName'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    username: { type: 'string' },
    email: { type: 'string', format: 'email' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
  },
  additionalProperties: true,
};

module.exports = { loginSuccessSchema, authErrorSchema, currentUserSchema };
