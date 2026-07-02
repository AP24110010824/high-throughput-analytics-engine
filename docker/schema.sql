CREATE TABLE IF NOT EXISTS analytics_events (
    userId String,
    eventType String,
    timestamp UInt64,
    metadata String,
    created_at DateTime DEFAULT now()
) ENGINE = MergeTree()
ORDER BY (eventType, timestamp);