# Docker Networking & Orchestration

## The Challenge
When moving a multi-service architecture (API, Kafka, Database) from local development to production, containers cannot communicate using `localhost`. If the Fastify API tries to send data to `localhost:9092`, it looks inside its own isolated container and fails.

## The Solution: The Docker Network
We orchestrated the entire system using `docker-compose.yml`. This creates a private, secure network (a "virtual tent") where all containers can discover each other using their service names via internal DNS.

```mermaid
flowchart TD
    subgraph PublicInternet ["The Public Internet"]
        Client["Client (Hacker or Customer)"]
    end
    
    subgraph DockerNetwork ["Docker Internal Network (The Tent)"]
        API["Fastify API<br/>(Exposed Port 3000)"]
        Kafka["Kafka Broker<br/>(Internal Port 29092)"]
        Worker["Background Worker<br/>(No Public Ports)"]
        DB["ClickHouse<br/>(Internal Port 8123)"]
    end

    Client -- "HTTP POST (Port 3000)" --> API
    API -- "Resolves 'kafka:29092'" --> Kafka
    Worker -- "Resolves 'kafka:29092'" --> Kafka
    Worker -- "Resolves 'clickhouse:8123'" --> DB

    classDef public fill:#fca5a5,stroke:#b91c1c,color:black;
    classDef private fill:#bbf7d0,stroke:#15803d,color:black;
    
    class Client public;
    class API,Kafka,Worker,DB private;
```

## Key Concepts Covered
1. **Internal vs External Ports:** Kafka exposes `9092` to the host machine for local debugging, but uses `29092` strictly for internal container-to-container communication.
2. **`depends_on` (Startup Orchestration):** We prevent "crash loops" by forcing the API to wait until Kafka is fully booted before starting. The API has a hard dependency on Kafka.