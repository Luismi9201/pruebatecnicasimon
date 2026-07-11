/**
 * Fábrica de datos dinámicos (aislamiento de datos de prueba).
 * Los nombres y categorías se alinean con el catálogo de SauceLabs My Demo App
 * (misma app bajo prueba en la suite móvil). Cada ejecución genera payloads
 * únicos para evitar acoplamiento entre tests.
 *
 * Nota: el carrito usa IDs de DummyJSON (la API pública de la capa API);
 * el naming del resto refleja la tienda demo.
 */

/** Catálogo de referencia inspirado en My Demo App (SauceLabs). */
const DEMO_CATALOG = [
  {
    title: 'Sauce Labs Backpack',
    description: 'Mochila resistente para uso diario; producto estrella del catálogo demo',
    category: 'accessories',
  },
  {
    title: 'Sauce Labs Bike Light',
    description: 'Luz LED para bicicleta; accesorio del catálogo My Demo App',
    category: 'accessories',
  },
  {
    title: 'Sauce Labs Bolt T-Shirt',
    description: 'Camiseta de algodón con estampado Bolt; línea de apparel demo',
    category: 'apparel',
  },
  {
    title: 'Sauce Labs Fleece Jacket',
    description: 'Chaqueta polar ligera; producto de temporada del catálogo demo',
    category: 'apparel',
  },
  {
    title: 'Sauce Labs Onesie',
    description: 'Enterizo infantil; ítem del catálogo My Demo App',
    category: 'apparel',
  },
  {
    title: 'Test.allTheThings() T-Shirt (Red)',
    description: 'Camiseta roja clásica del catálogo SauceLabs My Demo App',
    category: 'apparel',
  },
];

function pickDemoProduct() {
  return DEMO_CATALOG[Math.floor(Math.random() * DEMO_CATALOG.length)];
}

/** Producto nuevo alineado al catálogo de la tienda demo (POST /products/add). */
function buildDemoProduct() {
  const base = pickDemoProduct();
  const runId = Date.now();
  return {
    title: `${base.title} #${runId}`,
    description: base.description,
    price: Number((Math.random() * 50 + 7.99).toFixed(2)),
    category: base.category,
    stock: Math.floor(Math.random() * 100) + 1,
  };
}

/** Actualización parcial con naming de la tienda demo (PUT /products/:id). */
function buildProductUpdate() {
  const base = pickDemoProduct();
  return {
    title: `${base.title} (updated ${Date.now()})`,
    price: Number((Math.random() * 40 + 9.99).toFixed(2)),
  };
}

/**
 * Carrito con cantidades aleatorias.
 * Devuelve también los agregados esperados para asertar consistencia.
 * Los `id` son de DummyJSON (requisito de esa API).
 */
function buildCartPayload() {
  const products = [
    { id: 1, quantity: Math.floor(Math.random() * 3) + 1 },
    { id: 2, quantity: Math.floor(Math.random() * 3) + 1 },
  ];
  return {
    payload: { userId: 1, products },
    expected: {
      totalProducts: products.length,
      totalQuantity: products.reduce((sum, p) => sum + p.quantity, 0),
    },
  };
}

module.exports = { buildDemoProduct, buildProductUpdate, buildCartPayload };
