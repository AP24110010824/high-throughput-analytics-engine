// worker/worker.js
const { Kafka } = require('kafkajs');
const { createClient } = require('@clickhouse/client');
const pino = require('pino');

const logger = pino({
  transport: { target: 'pino-pretty', options: { translateTime: 'SYS:standard', ignore: 'pid,hostname' } }
});

// 1. Connect to ClickHouse
const clickhouse = createClient({
  host:  'http://clickhouse:8123',
  database: 'default',
});

// 2. Connect to Kafka
const kafka = new Kafka({
  clientId: 'ingestion-worker',
  brokers: ['kafka:29092']
});

// 3. Create a CONSUMER (Notice the groupId)
// Interview Concept: Kafka uses "Consumer Groups". If we spun up 5 of these workers all with the 
// groupId 'analytics-group', Kafka would automatically split the work evenly between the 5 workers!
const consumer = kafka.consumer({ groupId: 'analytics-group' });

let batch = [];
const BATCH_SIZE = 5; // We use 5 for testing so you can see it easily. In production, this is 1000 or 5000.

// The Bulk Insert Function
const flushBatchToDatabase = async () => {
  if (batch.length === 0) return;

  const recordsToInsert = [...batch]; // Clone the batch
  batch = []; // Clear the original batch so new events can pile up

  try {
    logger.info(`Bulk inserting ${recordsToInsert.length} records into ClickHouse...`);
    
    // We send an array of Javascript objects directly into ClickHouse
    await clickhouse.insert({
      table: 'analytics_events',
      values: recordsToInsert,
      format: 'JSONEachRow' // ClickHouse loves this high-speed JSON format
    });
    
    logger.info('✅ Successfully saved batch to ClickHouse!');
  } catch (err) {
    logger.error(err, 'Failed to insert to ClickHouse');
  }
};

const start = async () => {
  try {
    await consumer.connect();
    logger.info('Successfully connected to Kafka Consumer');

    // Subscribe to our topic
    await consumer.subscribe({ topic: 'analytics-events', fromBeginning: true });

    // 4. The Event Loop
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        // message.value is the raw buffer string, so we parse it back to JSON
        const rawEvent = JSON.parse(message.value.toString());
        
        logger.info(`Received event for user: ${rawEvent.userId} from Kafka partition: ${partition}`);

        // Add to our batch
        batch.push({
          userId: rawEvent.userId,
          eventType: rawEvent.eventType,
          timestamp: rawEvent.timestamp,
          metadata: rawEvent.metadata ? JSON.stringify(rawEvent.metadata) : "{}"
        });

        // 5. The Batch Trigger
        if (batch.length >= BATCH_SIZE) {
          await flushBatchToDatabase();
        }
      },
    });

  } catch (err) {
    logger.error(err);
  }
};

start();