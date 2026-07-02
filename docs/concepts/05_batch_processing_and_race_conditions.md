# Batch Processing & Race Conditions

## The Challenge
Inserting 1,000 events into a database one-by-one requires 1,000 separate network requests. This creates massive IOPS (Input/Output Operations Per Second), locking the database and slowing down ingestion.

## The Solution: Asynchronous Batching
The Background Worker pulls events from Kafka and saves them into an array in memory. When the array reaches a certain size (e.g., 5,000), it performs a single Bulk Insert SQL query.

## The Race Condition Dilemma
Because Node.js is asynchronous, sending data to the database takes time (e.g., 50ms). If we don't clear the batch array instantly, new events arriving from Kafka during that 50ms window will be added to the array while it is actively being processed, leading to data corruption or duplicate inserts.

```mermaid
sequenceDiagram
    participant Kafka
    participant Worker (Memory)
    participant Database
    
    Kafka->>Worker (Memory): Pulls Event 1 to 5000
    Note over Worker (Memory): Batch Size Reached!
    
    Worker (Memory)->>Worker (Memory): 1. CLONE batch to 'tempBatch'
    Worker (Memory)->>Worker (Memory): 2. CLEAR original 'batch' instantly
    
    Worker (Memory)->>Database: 3. Async Bulk Insert (using tempBatch)
    
    Note over Kafka, Worker (Memory): While DB is saving, Worker instantly resumes pulling!
    Kafka->>Worker (Memory): Pulls Event 5001...
```

## Key Concepts Covered
1. **IOPS Reduction:** Batching turns 5,000 queries into 1 query, keeping the database healthy.
2. **Array Cloning:** By cloning the array (`[...batch]`) and instantly emptying the original array (`batch.length = 0`), the Worker never pauses. It safely offloads the DB insertion to the background while returning to the Kafka event loop immediately.
