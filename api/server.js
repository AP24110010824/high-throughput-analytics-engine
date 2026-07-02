const Fastify = require('fastify');
const { Kafka } = require('kafkajs');
const fastifyRateLimit = require('@fastify/rate-limit'); // <-- NEW

const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: { translateTime: 'SYS:standard', ignore: 'pid,hostname' }
    }
  }
});

const VALID_API_KEYS = new Set(['sk_test_12345', 'sk_live_99999']); // In production, this would be in a .env file or Redis

//--- NEW CODE: SECURITY ---
// 1. Register Rate Limiter (Max 100 requests per 1 minute per IP address)
fastify.register(fastifyRateLimit, {
  max: 100,
  timeWindow: '1 minute'
});

// 2. Authentication Middleware (Runs BEFORE every route)
fastify.addHook('onRequest', async (request, reply) => {
  // We skip authentication for the health check route
  if (request.url === '/health') return;

  const apiKey = request.headers['x-api-key'];
  if (!apiKey || !VALID_API_KEYS.has(apiKey)) {
    fastify.log.warn({ ip: request.ip }, 'Unauthorized access attempt');
    return reply.code(401).send({ error: 'Unauthorized: Invalid or missing x-api-key header' });
  }
});
// --------------------------

// --- KAFKA SETUP (Remains exactly the same) ---
const kafka = new Kafka({
  clientId: 'ingestion-api',
  brokers: ['kafka:29092'],
  retry: { initialRetryTime: 100, retries: 8 }
});
const producer = kafka.producer();

const trackSchema = {
  body: {
    type: 'object',
    required: ['userId', 'eventType', 'timestamp'],
    properties: {
      userId: { type: 'string', minLength: 1 },
      eventType: { type: 'string', minLength: 1 },
      timestamp: { type: 'number' },
      metadata: { type: 'object', additionalProperties: true }
    },
    additionalProperties: false
  }
};

// --- TRACKING ENDPOINT ---
fastify.post('/track', { schema: trackSchema }, async (request, reply) => {
  const event = request.body;
  try {
    await producer.send({
      topic: 'analytics-events',
      messages: [{ value: JSON.stringify(event) }],
    });
    fastify.log.info({ userId: event.userId }, 'Event sent to Kafka');
    reply.code(202).send({ success: true });
  } catch (error) {
    fastify.log.error(error, 'Failed to send to Kafka');
    reply.code(503).send({ error: 'Message broker unavailable' });
  }
});

// --- BOOT SEQUENCE ---
fastify.get('/health', async (request, reply) => {
  return { status: 'ok', uptime: process.uptime() };
});

const start = async () => {
  try {
    await producer.connect();
    fastify.log.info('Successfully connected to Kafka Producer');
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
    fastify.log.info('Ingestion API is running on http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

process.on('SIGINT', async () => {
  fastify.log.info('Shutting down... closing Kafka connection.');
  await producer.disconnect();
  process.exit(0);
});

start();