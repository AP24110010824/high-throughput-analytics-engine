const fs = require('fs');

let f1 = fs.readFileSync('docs/concepts/01_docker_networking.md', 'utf8');
f1 = f1.replace('subgraph The Public Internet', 'subgraph PublicInternet ["The Public Internet"]');
f1 = f1.replace('subgraph Docker Internal Network (The Tent)', 'subgraph DockerNetwork ["Docker Internal Network (The Tent)"]');
fs.writeFileSync('docs/concepts/01_docker_networking.md', f1);

let f4 = fs.readFileSync('docs/concepts/04_kafka_anatomy.md', 'utf8');
f4 = f4.replace('subgraph Topic: "analytics-events"', 'subgraph Topic ["Topic: analytics-events"]');
f4 = f4.replace('subgraph Partition 0 (Parallel Lane 1)', 'subgraph Partition0 ["Partition 0 (Parallel Lane 1)"]');
f4 = f4.replace('subgraph Partition 1 (Parallel Lane 2)', 'subgraph Partition1 ["Partition 1 (Parallel Lane 2)"]');
fs.writeFileSync('docs/concepts/04_kafka_anatomy.md', f4);

let f6 = fs.readFileSync('docs/concepts/06_clickhouse_database_design.md', 'utf8');
f6 = f6.replace('subgraph Hard Drive (Physically Sorted by eventType)', 'subgraph HardDrive ["Hard Drive (Physically Sorted by eventType)"]');
f6 = f6.replace('subgraph Block 1 (button_click)', 'subgraph Block1 ["Block 1 (button_click)"]');
f6 = f6.replace('subgraph Block 2 (page_view)', 'subgraph Block2 ["Block 2 (page_view)"]');
fs.writeFileSync('docs/concepts/06_clickhouse_database_design.md', f6);
