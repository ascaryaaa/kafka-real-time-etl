# 🚀 Real-time Data Pipeline with Kafka

Production-ready real-time data pipeline dengan centralized filtering configuration.

## 📋 Quick Overview

**What it does:**
- Dashboard 1 → Input data → Kafka → Filter by project → Dashboard 2
- Real-time filtering berdasarkan rekening yang diizinkan per project
- Production architecture dengan remote Kafka server & PostgreSQL

## 🏗️ Architecture

```
┌─────────────────┐    Kafka     ┌─────────────────┐    Real-time    ┌─────────────────┐
│  Source DB      │─────────────▶│  Kafka Consumer │─────────────────▶│ Destination DB  │
│  (PostgreSQL)   │              │  (with Config)  │                 │  (PostgreSQL)   │
│  + Dashboard 1  │              │                 │                 │  + Dashboard 2  │
│                 │              │ - Filter config │                 │                 │
│ - View all data │              │ - Real-time     │                 │ - View filtered │
│ - Add new data  │              │   processing    │                 │   data only     │
└─────────────────┘              └─────────────────┘                 └─────────────────┘
```

## 🚀 Setup Guide

**👉 Follow the complete setup tutorial: [SETUP-GUIDE.md](./SETUP-GUIDE.md)**

The setup guide covers:
- ✅ Server setup (Kafka + PostgreSQL on remote server)
- ✅ Local development environment
- ✅ Configuration files
- ✅ Running the system
- ✅ Testing & troubleshooting

## 📊 Components

1. **Source Dashboard** (Port 3001)
   - Input interface untuk data transactions
   - View semua data di tabel mutations
   - Real-time Kafka producer

2. **Destination Dashboard** (Port 3002)
   - View data yang sudah difilter real-time
   - Auto-refresh setiap 2 detik
   - Read-only interface

3. **Kafka Consumer** (Port 3003)
   - Real-time streaming processor
   - Centralized filtering configuration
   - REST API untuk management & monitoring

## 🧪 Quick Test

After setup, test the real-time flow:

1. **Add rekening A** di source → **Muncul** di destination ✅
2. **Add rekening C** di source → **Tidak muncul** (filtered) ✅  
3. **Edit config** tambah "C" → **Hot reload** ✅
4. **Add rekening C** lagi → **Sekarang muncul** ✅

## ⚙️ Configuration

Centralized config di `kafka-consumer/src/config/project-config.json`:

```json
{
  "projects": [
    {
      "id": "fraud-detection",
      "name": "Fraud Detection Team", 
      "allowedRekenings": ["A", "B"],
      "enabled": true
    }
  ]
}
```

**Hot-reload**: Edit config file, consumer otomatis update tanpa restart!

## 🔗 Access Points

- **Source Dashboard**: http://localhost:3001
- **Destination Dashboard**: http://localhost:3002  
- **Consumer API**: http://localhost:3003/health
- **Kafka UI**: http://YOUR_SERVER_IP:8080

## 📚 Documentation

- **[SETUP-GUIDE.md](./SETUP-GUIDE.md)** - Complete setup tutorial
- **[docs/MVP-SUMMARY.md](./docs/MVP-SUMMARY.md)** - Project overview & features
- **[docs/REAL-TIME-TECHNOLOGY.md](./docs/REAL-TIME-TECHNOLOGY.md)** - Deep dive into real-time technology

## 🎯 Ready for Production

This system is production-ready with:
- ✅ Real-time data streaming (< 1 second latency)
- ✅ Centralized configuration management
- ✅ Scalable microservices architecture  
- ✅ Remote server deployment
- ✅ Monitoring & observability