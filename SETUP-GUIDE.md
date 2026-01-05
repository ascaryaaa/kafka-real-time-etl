# 🚀 Real-time Data Pipeline Setup Guide

Simple tutorial untuk setup real-time data pipeline dengan Kafka filtering.

## 📋 Overview

**What it does:**
- Dashboard 1 → Input data → Kafka → Filter by project → Dashboard 2
- Real-time filtering berdasarkan rekening yang diizinkan per project
- 3 databases: Source DB, Destination DB, dan Kafka message broker

**Architecture:**
```
[Source Dashboard] → [Source DB] → [Kafka] → [Consumer Filter] → [Destination DB] → [Destination Dashboard]
     :3001              source      :9093        :3003           destination1         :3002
```

---

## 🖥️ Part 1: Server Setup (SSH ke Server)

### 1.1 Connect ke Server
```bash
ssh username@your-server-ip
# Ganti dengan IP server kamu: ssh root@154.19.37.208
```

### 1.2 Install Docker
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Test installation
docker --version
docker-compose --version
```

### 1.3 Setup Kafka + PostgreSQL
```bash
# Create directory
mkdir -p ~/kafka-pipeline
cd ~/kafka-pipeline

# Create docker-compose.yml
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  # PostgreSQL for both source and destination
  postgres:
    image: postgres:15
    container_name: postgres
    environment:
      POSTGRES_USER: apollo_root
      POSTGRES_PASSWORD: GuFyvKrgbPY8GGKM
      POSTGRES_DB: postgres
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-db.sql:/docker-entrypoint-initdb.d/init-db.sql

  # Zookeeper for Kafka
  zookeeper:
    image: confluentinc/cp-zookeeper:7.4.0
    container_name: zookeeper
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
      ZOOKEEPER_TICK_TIME: 2000
    ports:
      - "2181:2181"

  # Kafka
  kafka:
    image: confluentinc/cp-kafka:7.4.0
    container_name: kafka
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
      - "9093:9093"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092,EXTERNAL://YOUR_SERVER_IP:9093
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,EXTERNAL:PLAINTEXT
      KAFKA_LISTENERS: PLAINTEXT://0.0.0.0:9092,EXTERNAL://0.0.0.0:9093
      KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: true

  # Kafka UI
  kafka-ui:
    image: provectuslabs/kafka-ui:latest
    container_name: kafka-ui
    depends_on:
      - kafka
    ports:
      - "8080:8080"
    environment:
      KAFKA_CLUSTERS_0_NAME: local
      KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS: kafka:9092

volumes:
  postgres_data:
EOF

# Create database initialization script
cat > init-db.sql << 'EOF'
-- Create source database
CREATE DATABASE source;

-- Create destination database  
CREATE DATABASE destination1;
EOF
```

### 1.4 Configure Server IP
```bash
# Get server IP
SERVER_IP=$(curl -4 ifconfig.me)
echo "Server IP: $SERVER_IP"

# Update docker-compose.yml with actual IP
sed -i "s/YOUR_SERVER_IP/$SERVER_IP/g" docker-compose.yml

# Verify
grep EXTERNAL docker-compose.yml
```

### 1.5 Start Services
```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# Check logs if needed
docker-compose logs kafka
```

### 1.6 Create Kafka Topic
```bash
# Create topic for mutations
docker exec kafka kafka-topics --create --topic source-mutations --bootstrap-server localhost:9092 --partitions 3 --replication-factor 1

# Verify topic
docker exec kafka kafka-topics --list --bootstrap-server localhost:9092
```

### 1.7 Open Firewall Ports
```bash
# Allow required ports
sudo ufw allow 5432  # PostgreSQL
sudo ufw allow 9093  # Kafka external
sudo ufw allow 8080  # Kafka UI

# Check firewall status
sudo ufw status
```

**✅ Server setup complete!** 
- Kafka UI: `http://YOUR_SERVER_IP:8080`
- PostgreSQL: `YOUR_SERVER_IP:5432`
- Kafka: `YOUR_SERVER_IP:9093`

---

## 💻 Part 2: Local Development Setup

### 2.1 Clone & Install
```bash
# Clone project (or download)
git clone <your-repo-url>
cd kafka-etl

# Install dependencies for all services
npm install
cd source-dashboard && npm install && cd ..
cd destination-dashboard && npm install && cd ..
cd kafka-consumer && npm install && cd ..
```

### 2.2 Configure Environment Files

**source-dashboard/.env:**
```properties
# Source Database
PGHOST=YOUR_SERVER_IP
PGPORT=5432
PGDATABASE=source
PGUSER=apollo_root
PGPASSWORD=GuFyvKrgbPY8GGKM

# Application
PORT=3001
NODE_ENV=development

# Kafka
KAFKA_BROKERS=YOUR_SERVER_IP:9093
KAFKA_TOPIC=source-mutations
```

**destination-dashboard/.env:**
```properties
# Destination Database
PGHOST=YOUR_SERVER_IP
PGPORT=5432
PGDATABASE=destination1
PGUSER=apollo_root
PGPASSWORD=GuFyvKrgbPY8GGKM

# Application
PORT=3002
NODE_ENV=development
```

**kafka-consumer/.env:**
```properties
# Kafka
KAFKA_BROKERS=YOUR_SERVER_IP:9093
KAFKA_CLIENT_ID=auto-pipeline-consumer
KAFKA_TOPIC=source-mutations
CONSUMER_GROUP_ID=auto-pipeline-consumer

# Destination Database
PGHOST=YOUR_SERVER_IP
PGPORT=5432
PGDATABASE=destination1
PGUSER=apollo_root
PGPASSWORD=GuFyvKrgbPY8GGKM

# API
PORT=3003
NODE_ENV=development

# Processing
BATCH_SIZE=100
PROCESSING_TIMEOUT=5000
```

**Replace `YOUR_SERVER_IP` dengan IP server kamu!**

> **Note**: Project ini juga include `docker-compose.yml` untuk local development, tapi untuk production sebaiknya gunakan remote server setup seperti di atas.

### 2.3 Configure Project Filter

Edit `kafka-consumer/src/config/project-config.json`:
```json
{
  "projects": [
    {
      "id": "fraud-detection",
      "name": "Fraud Detection Team", 
      "description": "Filter mutations for fraud analysis",
      "allowedRekenings": ["A", "B"],
      "enabled": true,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "globalSettings": {
    "kafkaTopic": "source-mutations",
    "consumerGroup": "auto-pipeline-consumer", 
    "batchSize": 100,
    "processingTimeout": 5000
  }
}
```

**Meaning:** Hanya rekening A & B yang akan lolos filter, rekening lain akan dibuang.

---

## 🚀 Part 3: Run the System

### 3.1 Start All Services
```bash
# Terminal 1: Kafka Consumer (filter)
cd kafka-consumer
npm run dev

# Terminal 2: Source Dashboard  
cd source-dashboard
npm run dev

# Terminal 3: Destination Dashboard
cd destination-dashboard  
npm run dev
```

### 3.2 Access Dashboards
- **Source Dashboard:** http://localhost:3001 (input data)
- **Destination Dashboard:** http://localhost:3002 (filtered results)
- **Consumer API:** http://localhost:3003/health (monitoring)
- **Kafka UI:** http://YOUR_SERVER_IP:8080 (kafka monitoring)

---

## 🧪 Part 4: Test the Pipeline

### 4.1 Test Data Flow
1. **Open Source Dashboard:** http://localhost:3001
2. **Add mutation dengan rekening A:** Should appear in destination
3. **Add mutation dengan rekening C:** Should be filtered out
4. **Check Destination Dashboard:** http://localhost:3002

### 4.2 Test via API
```bash
# Test rekening A (should pass)
curl -X POST http://localhost:3001/api/mutations \
  -H "Content-Type: application/json" \
  -d '{"id":"test-A","rekening":"A","amount":1000,"description":"Test A"}'

# Test rekening C (should be filtered)  
curl -X POST http://localhost:3001/api/mutations \
  -H "Content-Type: application/json" \
  -d '{"id":"test-C","rekening":"C","amount":2000,"description":"Test C"}'

# Check destination
curl http://localhost:3002/api/mutations
```

### 4.3 Monitor Logs
- **Kafka Consumer logs:** Real-time filtering activity
- **Source Dashboard logs:** Kafka message sending
- **Kafka UI:** Message flow and topics

---

## 📊 Part 5: Understanding the Flow

### 5.1 Data Flow
```
1. User input di Source Dashboard (localhost:3001)
2. Data disimpan ke Source Database  
3. Data dikirim ke Kafka topic "source-mutations"
4. Kafka Consumer menerima message
5. Consumer filter berdasarkan project config
6. Data yang lolos disimpan ke Destination Database
7. Destination Dashboard menampilkan hasil filter
```

### 5.2 Project Configuration
- **allowedRekenings:** Rekening mana yang diizinkan
- **enabled:** Project aktif atau tidak
- **Multiple projects:** Bisa ada beberapa project dengan filter berbeda

### 5.3 Monitoring
- **Consumer API:** http://localhost:3003/api/stats
- **Kafka UI:** http://YOUR_SERVER_IP:8080
- **Database:** Connect langsung ke PostgreSQL

---

## 🔧 Troubleshooting

### Common Issues:

**1. Kafka connection failed:**
```bash
# Check server IP in .env files
# Test connection: telnet YOUR_SERVER_IP 9093
```

**2. Database connection failed:**
```bash
# Check PostgreSQL is running: docker-compose ps
# Test connection: psql -h YOUR_SERVER_IP -U apollo_root -d source
```

**3. No data in destination:**
```bash
# Check consumer logs for filtering activity
# Verify rekening is in allowedRekenings list
```

**4. Port already in use:**
```bash
# Kill process: netstat -ano | findstr :3001
# Or change port in .env files
```

---

## 🎯 Summary

**What you built:**
- ✅ Real-time data pipeline with Kafka
- ✅ Configurable filtering by project
- ✅ 3 dashboards: Input, Filter, Output  
- ✅ Scalable architecture for multiple projects

**Key files:**
- `source-dashboard/.env` - Source config
- `destination-dashboard/.env` - Destination config  
- `kafka-consumer/.env` - Consumer config
- `kafka-consumer/src/config/project-config.json` - Filter rules

**Next steps:**
- Add more projects with different filters
- Add authentication & authorization
- Add monitoring & alerting
- Deploy to production

**🎉 Congratulations! Your real-time data pipeline is ready!**