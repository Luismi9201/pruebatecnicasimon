/**
 * Contrato JSON Schema del dominio de carritos (DummyJSON /carts).
 * Nota de comportamiento verificada empíricamente: la API puede reordenar los
 * productos de la respuesta, por lo que las aserciones de negocio se hacen
 * sobre agregados (totalProducts, totalQuantity) y no sobre el orden.
 */

const cartCreatedSchema = {
  type: 'object',
  required: ['id', 'products', 'total', 'discountedTotal', 'userId', 'totalProducts', 'totalQuantity'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    userId: { type: 'integer', minimum: 1 },
    total: { type: 'number', minimum: 0 },
    discountedTotal: { type: 'number', minimum: 0 },
    totalProducts: { type: 'integer', minimum: 1 },
    totalQuantity: { type: 'integer', minimum: 1 },
    products: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['id', 'title', 'price', 'quantity', 'total'],
        properties: {
          id: { type: 'integer', minimum: 1 },
          title: { type: 'string', minLength: 1 },
          price: { type: 'number', minimum: 0 },
          quantity: { type: 'integer', minimum: 1 },
          total: { type: 'number', minimum: 0 },
          discountPercentage: { type: 'number' },
          discountedPrice: { type: 'number' },
        },
        additionalProperties: true,
      },
    },
  },
  additionalProperties: true,
};

module.exports = { cartCreatedSchema };
