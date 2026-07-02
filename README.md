# 🚀 High-Throughput Analytics Engine

A production-grade, event-driven analytics ingestion engine designed to handle extreme traffic spikes (3,000+ Requests/Sec) with zero data loss. Built using a decoupled Publisher-Consumer architecture to protect database IOPS.

![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Fastify](https://img.shields.io/badge/fastify-000000?style=for-the-badge&logo=fastify&logoColor=white)
![Apache Kafka](https://img.shields.io/badge/Apache%20Kafka-000?style=for-the-badge&logo=apachekafka)
![ClickHouse](https://img.shields.io/badge/ClickHouse-FFCC01?style=for-the-badge&logo=clickhouse&logoColor=white)
![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)

## 🏗️ System Architecture

The system is decoupled into two completely separate microservices communicating securely via a private Docker network.

```mermaid
flowchart LR
    Client["Client Server\n(API Key)"]
    API["Fastify API\n(Producer)"]
    Kafka[("Apache Kafka\n(Message Broker)")]
    Worker["Node.js Worker\n(Consumer)"]
    DB[("ClickHouse\n(OLAP Database)")]
    Grafana["Grafana\n(Dashboards)"]

    Client -- "POST /track\n(1,000+ req/sec)" --> API
    API -- "Produce Event\n(202 Accepted)" --> Kafka
    Kafka -- "Consume Event" --> Worker
    Worker -- "Batch Insert\n(Reduce IOPS)" --> DB
    DB -- "SQL Query" --> Grafana
```

## ⚡ Performance & Load Testing

This architecture was strictly load-tested to simulate a massive traffic spike using **Autocannon**. 

**Results (Local Environment):**
* Peak Throughput: **3,053 Requests / Second**
* Average Latency: **45.76 ms**
* Total Processed: **22,000+ events in 10 seconds** with **0 dropped requests**.

*(Place your Autocannon Terminal Screenshot here)*
![Autocannon Results](./images/autocannon.png)

To prove end-to-end reliability, the data was successfully verified in the ClickHouse OLAP database via Grafana. Despite the massive 22,000-event spike, the Background Worker safely batched and inserted the data without overwhelming the database IOPS.

*(Place your Grafana Dashboard Screenshot here)*
![Grafana Dashboard](./images/grafana.png)

## 🛡️ Core Engineering Concepts Implemented

1. **Decoupling & Message Brokering (Kafka):** The API never talks directly to the database. It drops events into Kafka (an append-only log) and instantly returns a `202 Accepted`. This guarantees the API will never crash due to a slow database.
2. **Batch Processing & Race Conditions:** The Consumer worker pulls events from Kafka and clones them into a temporary array before flushing to ClickHouse. This asynchronous batching reduces Database IOPS from 1,000 queries/sec to 1 query/sec without blocking the Node.js event loop.
3. **Column-Store Database (ClickHouse):** Swapped traditional Row-Store (PostgreSQL) for a Column-Store (ClickHouse). Replaced B-Tree Primary Keys with Sort Keys (`ORDER BY`) to utilize Sparse Indexing, allowing analytical queries over billions of rows in milliseconds.
4. **Stateless Authentication:** Implemented a pre-handler Hook to verify `x-api-key` headers in-memory (B2B Authentication), avoiding the latency of database session lookups.
5. **Defensive Engineering:**
   * **Token Bucket Rate Limiting:** Prevents DDoS attacks by restricting IP addresses.
   * **JSON Schema Validation (Ajv):** Instantly rejects malformed payloads (`400 Bad Request`) before they consume server memory, preventing OOM crashes.

## 🚀 How to Run Locally

### 1. Boot the Infrastructure
Ensure Docker Desktop is running, then orchestrate the entire microservice ecosystem:
```bash
docker-compose up -d --build
```
*This spins up Zookeeper, Kafka, ClickHouse, Grafana, the Fastify API, and the Background Worker.*

### 2. Test the API
Send a test event using cURL (or Postman):
```bash
curl -X POST http://localhost:3000/track \
  -H "x-api-key: sk_test_12345" \
  -H "Content-Type: application/json" \
  -d '{"userId":"user_123", "eventType":"page_view", "timestamp":1718300000}'
```

### 3. View the Analytics
Open your browser and navigate to `http://localhost:3001` (Grafana). Create a new ClickHouse SQL query:
```sql
SELECT 
    toStartOfMinute(toDateTime(timestamp)) AS time, 
    count() AS total_events
FROM analytics.events 
GROUP BY time 
ORDER BY time
```
