# Rate Limiting & DDoS Protection

## The Challenge
A malicious actor (or a misconfigured client server) could accidentally send 1,000,000 requests per second to the `/track` endpoint. This would overwhelm the Node.js event loop, spike the CPU, and crash the API, while also filling the message broker with garbage data.

## The Solution: The Token Bucket Algorithm
We implemented the Token Bucket algorithm using `@fastify/rate-limit`.

```mermaid
flowchart TD
    User["Malicious Script<br/>(Sends 10,000 reqs/sec)"]
    
    subgraph Fastify Rate Limiter
        Bucket["Token Bucket<br/>(Capacity: 100 per minute)"]
        Check{Are there tokens left?}
    end
    
    Kafka["Apache Kafka"]
    
    User -- "Sends HTTP Request" --> Bucket
    Bucket --> Check
    
    Check -- "Yes (Tokens > 0)<br/>Remove 1 Token" --> Kafka
    Check -- "No (Tokens = 0)" --> Reject["Drop Request<br/>Return 429 Too Many Requests"]
    
    classDef hacker fill:#fca5a5,stroke:#b91c1c,color:black;
    classDef check fill:#fef08a,stroke:#a16207,color:black;
    classDef backend fill:#86efac,stroke:#15803d,color:black;
    classDef reject fill:#ef4444,stroke:#7f1d1d,color:white;
    
    class User hacker;
    class Check check;
    class Kafka backend;
    class Reject reject;
```

## Key Concepts Covered
1. **Token Capacity:** Each IP address is granted a specific number of tokens (e.g., 100).
2. **Instant Rejection:** Once tokens are depleted, the server does almost zero work, instantly returning a `429 Too Many Requests` status code. This preserves CPU cycles and keeps the API online during an attack.
3. **Automated Refill:** The bucket replenishes on a rolling time window (e.g., every 1 minute).