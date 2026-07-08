/**
 * Suite de eventos (bonus): telemetría GPS sobre Apache Kafka.
 *
 * Flujo end-to-end:
 *   1. Productor publica un evento JSON de telemetría en el tópico gps-raw-events
 *   2. Consumidor recibe el mensaje
 *   3. Se validan: integridad (payload idéntico), clave de partición y
 *      contrato del evento con JSON Schema (Ajv)
 *
 * Requiere un broker activo:  npm run kafka:up
 * Ejecución:                  npm run test:events
 */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

const { Kafka, logLevel } = require('kafkajs');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const TOPIC = process.env.KAFKA_TOPIC || 'gps-raw-events';
const CONSUME_TIMEOUT_MS = 15000;

/** Contrato del evento de telemetría vehicular */
const telemetrySchema = {
  type: 'object',
  required: ['vehicleId', 'lat', 'lng', 'speed', 'timestamp'],
  properties: {
    vehicleId: { type: 'string', pattern: '^VEH-\\d+$' },
    lat: { type: 'number', minimum: -90, maximum: 90 },
    lng: { type: 'number', minimum: -180, maximum: 180 },
    speed: { type: 'number', minimum: 0, maximum: 300 },
    timestamp: { type: 'string', format: 'date-time' },
  },
  additionalProperties: false,
};

/** Evento dinámico único por ejecución (Bogotá + jitter) */
function buildTelemetryEvent() {
  return {
    vehicleId: `VEH-${Date.now() % 100000}`,
    lat: Number((4.6 + Math.random() * 0.05).toFixed(6)),
    lng: Number((-74.08 + Math.random() * 0.05).toFixed(6)),
    speed: Math.floor(Math.random() * 120),
    timestamp: new Date().toISOString(),
  };
}

describe(`Kafka - telemetría en tópico "${TOPIC}"`, () => {
  let kafka;
  let admin;
  let producer;
  let consumer;

  before(async () => {
    kafka = new Kafka({
      clientId: 'qa-telemetry-tests',
      brokers: [BROKER],
      logLevel: logLevel.NOTHING,
      retry: { retries: 3, initialRetryTime: 300 },
      connectionTimeout: 5000,
    });

    admin = kafka.admin();
    try {
      await admin.connect();
    } catch (err) {
      throw new Error(
        `No fue posible conectar al broker "${BROKER}". ` +
          '¿Está Kafka levantado? Ejecuta primero: npm run kafka:up'
      );
    }

    // Idempotente: createTopics devuelve false si el tópico ya existe
    await admin.createTopics({
      topics: [{ topic: TOPIC, numPartitions: 1 }],
      waitForLeaders: true,
    });

    producer = kafka.producer();
    await producer.connect();

    // groupId único por ejecución + fromBeginning: evita perder el mensaje por
    // condiciones de carrera durante el rebalanceo del grupo de consumidores
    consumer = kafka.consumer({ groupId: `qa-telemetry-${Date.now()}` });
    await consumer.connect();
    await consumer.subscribe({ topic: TOPIC, fromBeginning: true });
  });

  after(async () => {
    await Promise.allSettled([
      consumer && consumer.disconnect(),
      producer && producer.disconnect(),
      admin && admin.disconnect(),
    ]);
  });

  it('publica un evento de telemetría y lo consume íntegro cumpliendo el contrato', async () => {
    const event = buildTelemetryEvent();

    // El consumidor filtra por vehicleId único: robusto ante mensajes previos
    const received = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`Timeout: el mensaje no llegó en ${CONSUME_TIMEOUT_MS}ms`)),
        CONSUME_TIMEOUT_MS
      );
      consumer
        .run({
          eachMessage: async ({ message }) => {
            const value = JSON.parse(message.value.toString());
            if (value.vehicleId === event.vehicleId) {
              clearTimeout(timer);
              resolve({ key: message.key ? message.key.toString() : null, value });
            }
          },
        })
        .catch(reject);
    });

    // Productor: clave = vehicleId para garantizar orden por vehículo
    await producer.send({
      topic: TOPIC,
      messages: [{ key: event.vehicleId, value: JSON.stringify(event) }],
    });

    const message = await received;

    // 1) Integridad: el payload consumido es idéntico al publicado
    assert.deepEqual(message.value, event, 'el evento consumido difiere del publicado');

    // 2) Clave de partición correcta
    assert.equal(message.key, event.vehicleId, 'la clave del mensaje debe ser el vehicleId');

    // 3) Contrato: estructura y tipos de datos del evento
    const ajv = new Ajv({ allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(telemetrySchema);
    const valid = validate(message.value);
    assert.ok(
      valid,
      `contrato de telemetría inválido: ${JSON.stringify(validate.errors, null, 2)}`
    );
  });
});
