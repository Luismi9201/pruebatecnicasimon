/**
 * Contratos JSON Schema del dominio de productos (DummyJSON /products).
 */

/** Contrato completo de un producto existente (GET /products/{id}). */
const productSchema = {
  type: 'object',
  required: [
    'id',
    'title',
    'description',
    'category',
    'price',
    'stock',
    'rating',
    'images',
    'thumbnail',
  ],
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    category: { type: 'string' },
    price: { type: 'number', minimum: 0 },
    discountPercentage: { type: 'number', minimum: 0, maximum: 100 },
    stock: { type: 'integer', minimum: 0 },
    rating: { type: 'number', minimum: 0, maximum: 5 },
    images: { type: 'array', items: { type: 'string', format: 'uri' } },
    thumbnail: { type: 'string', format: 'uri' },
  },
  additionalProperties: true,
};

/**
 * Contrato de creación (POST /products/add): la API simula la escritura y
 * devuelve el eco del payload + id asignado.
 */
const productCreatedSchema = {
  type: 'object',
  required: ['id', 'title', 'price', 'category'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string', minLength: 1 },
    price: { type: 'number', minimum: 0 },
    category: { type: 'string' },
    stock: { type: 'integer', minimum: 0 },
    description: { type: 'string' },
  },
  additionalProperties: true,
};

/** Contrato de actualización (PUT /products/{id}): producto fusionado. */
const productUpdatedSchema = {
  type: 'object',
  required: ['id', 'title', 'price', 'description', 'category', 'stock', 'rating', 'images', 'thumbnail'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    title: { type: 'string', minLength: 1 },
    price: { type: 'number', minimum: 0 },
    description: { type: 'string' },
    category: { type: 'string' },
    stock: { type: 'integer', minimum: 0 },
    rating: { type: 'number' },
    images: { type: 'array', items: { type: 'string', format: 'uri' } },
    thumbnail: { type: 'string', format: 'uri' },
  },
  additionalProperties: true,
};

module.exports = { productSchema, productCreatedSchema, productUpdatedSchema };
