# Smart Scheduler: Precision Planning for Busy Schedules 
> Team LINKK

<div align="center">
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Spring_Boot_3.2.5-6DB33F?style=for-the-badge&logo=spring&logoColor=white" alt="Spring Boot 3.2.5" />
  <img src="https://img.shields.io/badge/MySQL_8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</div>


Traditional scheduling tools often become passive logs rather than active management systems. This Intelligent Scheduling & Time Management System acts as a proactive management layer that analyzes events for viability, manages priorities during conflicts and automatically adjusts to disruptions.


## 🚀 Key Features

* **Personal Calendar Management:** Maintain your own internal calendar to seamlessly schedule events and plan your entire day.
* **Versatile Meeting Types:** Easily schedule personal tasks, one on one sessions, group meetings and recurring events.
* **Total Schedule Control:** Maintain complete authority over your time, no one can add an event to your calendar without your explicit approval.
* **Flexible Responses:** Easily accept, reject or propose alternative times for any incoming meeting requests.
* **Dynamic Conflict Resolution:** A priority based engine intelligently suggests which meetings to keep, move or reject during overlaps.
* **Automated Communication:** A notification layer that sends status updates and alerts the primary user of critical schedule changes.
* **Comprehensive Audit Trail:** Keeps a clear record of your meeting history, so you can always track what was created, rescheduled or canceled.

## 🧠 System Architecture

The application follows a classic 3-tier architecture, consisting of a React SPA, a Spring Boot REST API and a MySQL database.

```mermaid
flowchart LR
  subgraph Browser
    UI[React 19 SPA<br/>Vite dev server :5173]
  end

  subgraph Backend["Spring Boot 3.2.5 :8080"]
    direction TB
    CTRL[Controllers]
    SVC[MeetingManager & Services]
    DAO[Spring Data JPA]
  end

  subgraph Infra
    DB[(MySQL 8)]
  end

  UI -- "fetch HTTP/JSON" --> CTRL
  CTRL --> SVC
  SVC --> DAO
  DAO --> DB
```


## ⚙️ Getting Started

### Prerequisites
- **Java 17** and **Maven 3.6+**
- **Node.js 20+** (recommended) and **npm**
- **MySQL 8** with a database named **`smart_scheduler`**

### 1. Database Setup
Create the schema (once):
```sql
CREATE DATABASE smart_scheduler CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Edit `Backend/src/main/resources/application.properties` with your MySQL credentials. Hibernate is set to `ddl-auto=update`, so tables are created automatically on startup.

### 2. Run the Backend
```bash
cd Backend
mvn spring-boot:run
```

### 3. Run the Frontend

* Ensure the backend is running first
  
```bash
cd Frontend
npm install
npm run dev
```


## 👥 Team LINKK

This university project was designed and developed collaboratively by:
* **Lahiru Perera** (240506X)
* **Isiwara Mallawaarachchi** (240253R)
* **Nisith Jayasuriya** (240285P)
* **Kavindu Mihisara** (240433U)
* **Kavindu Jayalath** (240264C)
