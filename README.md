# 🚀 NestJS Redis Config Service  
### High-Performance Configuration Management with Layered Caching + Distributed Cache Invalidation

This project demonstrates how to build a **scalable**, **low-latency**, and **distributed** configuration management backend using:

- **NestJS**
- **Redis (Caching + Pub/Sub)**
- **Layered Caching (L1 + L2)**
- **Multi-Instance Consistency**

---

## ✨ Key Features

### 🔹 1. Layered Caching
- **L1 Cache:** In-memory cache inside each NestJS instance  
- **L2 Cache:** Redis used as a distributed shared cache  
- **DB Layer:** Fake in-memory DB (fully replaceable with SQL/NoSQL)

### 🔹 2. Distributed Cache Invalidation
Powered by **Redis Pub/Sub**:

- When one instance updates a config:
  - DB is updated  
  - Redis key is cleared  
  - Pub/Sub message is broadcast  
  - **All instances clear their L1 caches**  

Ensures **real-time consistency** across horizontally scaled services.

### 🔹 3. Horizontal Scaling Ready
Run multiple NestJS servers:

- `http://localhost:3000`
- `http://localhost:3001`

Both read/write from the same Redis and stay synced.

---

## 🖥️ Tech Stack

| Layer | Technology |
|------|------------|
| Framework | **NestJS (TypeScript)** |
| Cache | **Redis** |
| Transport | **Redis Pub/Sub** |
| Runtime | **Node.js** |
| Container (optional) | **Docker** |

---

## ⚙️ Prerequisites

- Node.js 18+
- npm
- Docker (for Redis)
---

# 📦 Getting Started

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/yourusername/nest-redis-config-service.git
cd nest-redis-config-service
```

## 2️⃣ Install Dependencies

```bash
npm install
```
## 3️⃣ Setup Environment Variables
Create a .env file in the project root:
```env
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_CHANNEL=config-updates
PORT=3000
```
## 4️⃣ Start Redis (Using Docker)
Start Redis((You must run these inside redis-cli)):
```bash
docker run -d --name redis-server -p 6379:6379 redis
```
Verify Redis is running
```bash
docker exec -it redis-server redis-cli
```
Test Redis:
```bash
set test "hello"
get test
```
## ▶️ Running the App
Start Instance 1 (Port 3000)
```bash
npm run start:dev
```
Start Instance 2 (Port 3001)
```bash
$env:PORT=3001
npm run start:dev
```
## 🔍 API Endpoints
📘 GET Configuration
```bash
Invoke-RestMethod -Uri "http://localhost:3000/configs/featureFlag.newDashboard" -Method Get
```
✏️ UPDATE Configuration
```bash
Invoke-RestMethod -Uri "http://localhost:3000/configs/featureFlag.newDashboard" `
  -Method Put `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body '{"value":"on"}'
```
---
## 🔄 Caching Workflow

**🟦 On GET:**

- Check L1 Cache
- If MISS → Check Redis (L2 Cache)
- If MISS → Read from DB
- Save result back to L1 + Redis

**🟥 On PUT:**

- Update DB
- Delete L1 cache entry
- Delete Redis key
- Broadcast invalidation event via Redis Pub/Sub
- All instances clear their local L1
- Next GET loads fresh value

---
## 🧪 Multi-Instance Consistency Test

**1️⃣ GET from both ports**
- Both return the same cached value.

**2️⃣ PUT update via port 3000**
- DB updated
- Redis cleared
- Pub/Sub broadcast sent

**3️⃣ GET again from both ports**
- Both return the updated value immediately.
- Distributed consistency confirmed.
---
## 📜 License
This project is licensed under the MIT License.
