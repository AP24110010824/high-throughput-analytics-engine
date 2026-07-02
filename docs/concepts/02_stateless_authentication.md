# Stateless Authentication (B2B)

## The Challenge
Traditional authentication (Stateful) uses Session Cookies. Every time a request arrives, the server must query a database (like Redis) to verify the session. At 10,000 requests per second, this creates 10,000 database queries per second, causing a massive performance bottleneck.

## The Solution: Stateless API Keys
For a B2B API (Server-to-Server), we implemented Stateless Authentication. The client sends a provisioned `x-api-key` header. The server verifies this key in-memory (using a `Set` or fast caching) without querying a database.

```mermaid
sequenceDiagram
    participant Client Server
    participant Fastify API (Hook)
    participant Kafka
    
    Client Server->>Fastify API (Hook): POST /track (Headers: x-api-key: sk_test_123)
    Note over Fastify API (Hook): Fast In-Memory Check:<br/>Is "sk_test_123" valid?
    
    alt Key is Invalid
        Fastify API (Hook)-->>Client Server: 401 Unauthorized
    else Key is Valid
        Fastify API (Hook)->>Kafka: Produce Event
        Fastify API (Hook)-->>Client Server: 202 Accepted
    end
```

## Key Concepts Covered
1. **Pre-Handler Hooks:** We utilized Fastify's `onRequest` hook to intercept and validate every request instantly before it hits the routing logic.
2. **Memory Preservation:** By rejecting unauthorized requests instantly, we prevent malicious payloads from consuming server RAM or polluting the Kafka message broker.
