# Database Design: ClickHouse (OLAP vs OLTP)

## The Challenge
Traditional relational databases (PostgreSQL/MySQL) are Row-Stores designed for transactions (OLTP). If you have 100 Billion events and query `SELECT count() WHERE eventType = 'click'`, Postgres must load all 100 Billion rows into RAM. Furthermore, an Auto-Incrementing Primary Key creates a massive B-Tree index that will exhaust server memory.

## The Solution: Column-Store & Sparse Indexing
We utilized ClickHouse, a Column-Oriented OLAP database designed specifically for analytics.

```mermaid
flowchart TD
    subgraph HardDrive ["Hard Drive (Physically Sorted by eventType)"]
        direction TB
        
        subgraph Block1 ["Block 1 (button_click)"]
            B1["button_click | 10:00AM"]
            B2["button_click | 10:01AM"]
        end
        
        subgraph Block2 ["Block 2 (page_view)"]
            P1["page_view | 10:00AM"]
            P2["page_view | 10:02AM"]
        end
    end

    Query["Grafana Query:<br/>SELECT * WHERE eventType = 'page_view'"]
    
    Query --"ClickHouse ignores Block 1<br/>Instantly jumps to Block 2"--> Block 2
    
    classDef block fill:#e0f2fe,stroke:#0ea5e9,color:black;
    classDef query fill:#fef08a,stroke:#a16207,color:black;
    
    class Block 1 (button_click),Block 2 (page_view) block;
    class Query query;
```

## Key Concepts Covered
1. **Column-Store Efficiency:** ClickHouse stores data column-by-column. It only reads the specific columns requested in the `SELECT` statement, ignoring the rest, which allows for lightning-fast aggregations (sums, averages, counts).
2. **Abandoning Primary Keys:** We dropped the traditional `id` column.
3. **Sort Keys (ORDER BY):** We configured the table with `ORDER BY (eventType, timestamp)`. ClickHouse physically groups and sorts the data on the hard drive into Blocks based on this key.
4. **Sparse Indexing:** Instead of remembering every row in a giant RAM map, ClickHouse just places a tiny bookmark at the start of each Block. When queried, it instantly jumps to the relevant Block and skips gigabytes of irrelevant data.