# Agenda Management System - Backend

A comprehensive calendar management system built with Java Spring Boot that handles event scheduling with intelligent conflict resolution based on dual-priority relationships.

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Database Schema](#database-schema)
- [Priority System](#priority-system)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [API Documentation](#api-documentation)
- [Running the Application](#running-the-application)
- [Testing](#testing)

## 🎯 Overview

The Agenda Management System is a calendar application that integrates event requests and resolves scheduling conflicts using a sophisticated dual-priority system. Unlike traditional calendar systems, this application considers two distinct priority dimensions:

1. **User Priority to Event**: How important is this event to the user?
2. **Event Priority to User**: How important is this user's attendance to the event?

This dual-priority approach enables intelligent conflict resolution that considers both the user's perspective and the event organizer's needs.

## ✨ Key Features

- **User Management**: Create, update, and manage user profiles
- **Event Management**: Full CRUD operations for events with time range support
- **Dual-Priority System**: Separate tracking of user-to-event and event-to-user priorities
- **Conflict Detection**: Automatic detection of overlapping events
- **Intelligent Conflict Resolution**: Priority-based suggestions for resolving scheduling conflicts
- **Event Participation Tracking**: Manage user participation in events with status tracking
- **Time-Range Queries**: Find events within specific time periods
- **Priority Filtering**: Query high-priority events and participants
- **Average Priority Calculation**: Analyze priority trends for users and events

## 🏗️ Architecture

The application follows a layered architecture pattern:

```
┌─────────────────────────────────────┐
│         Controllers                 │  ← REST API Endpoints
├─────────────────────────────────────┤
│          Services                   │  ← Business Logic
├─────────────────────────────────────┤
│        Repositories                 │  ← Data Access Layer
├─────────────────────────────────────┤
│          Entities                   │  ← Domain Models
├─────────────────────────────────────┤
│    PostgreSQL Database              │  ← Data Persistence
└─────────────────────────────────────┘
```

### Layer Responsibilities

- **Controllers**: Handle HTTP requests and responses, input validation
- **Services**: Implement business logic, transaction management
- **Repositories**: Provide database access methods using Spring Data JPA
- **Entities**: Define the domain model and database mappings

## 🗄️ Database Schema

### Tables

#### 1. users
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL
);
```

#### 2. events
```sql
CREATE TABLE events (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(1000),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    location VARCHAR(200),
    event_type VARCHAR(50)
);
```

#### 3. event_participants (Join Table)
```sql
CREATE TABLE event_participants (
    user_id BIGINT NOT NULL,
    event_id BIGINT NOT NULL,
    user_priority INTEGER NOT NULL CHECK (user_priority BETWEEN 1 AND 10),
    event_priority INTEGER NOT NULL CHECK (event_priority BETWEEN 1 AND 10),
    notes VARCHAR(500),
    status VARCHAR(20),
    PRIMARY KEY (user_id, event_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);
```

### Entity Relationships

```
User (1) ←────→ (*) EventParticipants (*) ←────→ (1) Event
```

The `EventParticipants` table implements a many-to-many relationship with additional attributes (priorities, status, notes).

## 🎯 Priority System

### Understanding the Dual-Priority Model

#### User Priority (1-10)
- Represents how important an event is **to the user**
- Managed by the user
- Used for resolving conflicts from the user's perspective
- Example: A user might give a job interview a priority of 10, but a casual lunch a priority of 3

#### Event Priority (1-10)
- Represents how important a user's attendance is **to the event**
- Managed by the event organizer
- Used for resolving conflicts from the event's perspective
- Example: For a team meeting, the project lead might have a priority of 10, while an optional attendee might have a priority of 5

### Conflict Resolution Logic

When a scheduling conflict occurs:
1. The system identifies all overlapping events
2. Compares priorities to determine which events can be automatically declined
3. Suggests resolutions based on combined priority scores
4. Users can accept higher-priority events and automatically decline lower-priority conflicting events

### Combined Priority

For some operations, a combined priority is calculated:
```java
combinedPriority = (userPriority + eventPriority) / 2.0
```

This provides a balanced view of overall event importance.

## 🛠️ Technology Stack

- **Java**: 17
- **Spring Boot**: 3.2.2
- **Spring Data JPA**: For data persistence
- **PostgreSQL**: Database
- **Lombok**: Reduce boilerplate code
- **Maven**: Build and dependency management

## 📁 Project Structure

```
Backend/
├── src/
│   └── main/
│       ├── java/com/agendamanager/
│       │   ├── AgendaManagementSystemApplication.java  # Main application class
│       │   ├── controller/
│       │   │   ├── UserController.java                 # User REST endpoints
│       │   │   ├── EventController.java                # Event REST endpoints
│       │   │   └── EventParticipantsController.java    # Participation REST endpoints
│       │   ├── service/
│       │   │   ├── UserService.java                    # User business logic
│       │   │   ├── EventService.java                   # Event business logic
│       │   │   └── EventParticipantsService.java       # Participation business logic
│       │   ├── repository/
│       │   │   ├── UserRepository.java                 # User data access
│       │   │   ├── EventRepository.java                # Event data access
│       │   │   └── EventParticipantsRepository.java    # Participation data access
│       │   ├── entity/
│       │   │   ├── User.java                           # User entity
│       │   │   ├── Event.java                          # Event entity
│       │   │   ├── EventParticipants.java              # EventParticipants entity
│       │   │   └── EventParticipantsId.java            # Composite key
│       │   └── exception/
│       │       └── GlobalExceptionHandler.java         # Global error handling
│       └── resources/
│           └── application.properties                   # Application configuration
├── pom.xml                                              # Maven configuration
├── .gitignore
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites

- Java 17 or higher
- Maven 3.6 or higher
- PostgreSQL 12 or higher
- Git

### Database Setup

1. Install PostgreSQL if not already installed
2. Create a new database:
```sql
CREATE DATABASE agenda_management_db;
```

3. Update database credentials in `src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/agenda_management_db
spring.datasource.username=your_username
spring.datasource.password=your_password
```

### Application Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd Backend
```

2. Build the project:
```bash
mvn clean install
```

3. Run the application:
```bash
mvn spring-boot:run
```

The application will start on `http://localhost:8080`

## 📚 API Documentation

### Base URL
```
http://localhost:8080/api
```

### User Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create a new user |
| GET | `/users` | Get all users |
| GET | `/users/{id}` | Get user by ID |
| GET | `/users/{id}/with-events` | Get user with all events |
| GET | `/users/username/{username}` | Get user by username |
| GET | `/users/email/{email}` | Get user by email |
| PUT | `/users/{id}` | Update user |
| DELETE | `/users/{id}` | Delete user |
| GET | `/users/check/username/{username}` | Check if username exists |
| GET | `/users/check/email/{email}` | Check if email exists |

### Event Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/events` | Create a new event |
| GET | `/events` | Get all events |
| GET | `/events/{id}` | Get event by ID |
| GET | `/events/{id}/with-participants` | Get event with all participants |
| GET | `/events/search?title={title}` | Search events by title |
| GET | `/events/range?start={start}&end={end}` | Get events in time range |
| GET | `/events/overlapping?start={start}&end={end}` | Get overlapping events |
| GET | `/events/type/{type}` | Get events by type |
| GET | `/events/upcoming` | Get upcoming events |
| GET | `/events/past` | Get past events |
| PUT | `/events/{id}` | Update event |
| DELETE | `/events/{id}` | Delete event |

### EventParticipants Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/participations` | Add user to event |
| GET | `/participations/{userId}/{eventId}` | Get participation |
| GET | `/participations/user/{userId}` | Get user's events |
| GET | `/participations/event/{eventId}` | Get event participants |
| GET | `/participations/user/{userId}/high-priority?threshold={n}` | Get user's high-priority events |
| GET | `/participations/event/{eventId}/high-priority?threshold={n}` | Get event's high-priority participants |
| GET | `/participations/user/{userId}/range?start={start}&end={end}` | Get user's events in time range |
| GET | `/participations/user/{userId}/conflicts?start={start}&end={end}` | Get conflicting events |
| GET | `/participations/user/{userId}/resolve-conflicts?start={start}&end={end}&priority={n}` | Resolve conflicts |
| GET | `/participations/user/{userId}/sorted-by-priority` | Get events sorted by priority |
| GET | `/participations/user/{userId}/status/{status}` | Get events by status |
| PUT | `/participations/{userId}/{eventId}/priorities` | Update priorities |
| PUT | `/participations/{userId}/{eventId}/status` | Update status |
| DELETE | `/participations/{userId}/{eventId}` | Remove user from event |
| GET | `/participations/event/{eventId}/average-user-priority` | Get average user priority |
| GET | `/participations/user/{userId}/average-event-priority` | Get average event priority |
| GET | `/participations/user/{userId}/can-attend?start={start}&end={end}&priority={n}` | Check if user can attend |

### Sample API Requests

#### Create a User
```bash
POST /api/users
Content-Type: application/json

{
    "username": "john_doe",
    "email": "john@example.com"
}
```

#### Create an Event
```bash
POST /api/events
Content-Type: application/json

{
    "title": "Team Meeting",
    "description": "Weekly team sync",
    "startTime": "2026-03-01T10:00:00",
    "endTime": "2026-03-01T11:00:00",
    "location": "Conference Room A",
    "eventType": "meeting"
}
```

#### Add User to Event with Priorities
```bash
POST /api/participations
Content-Type: application/json

{
    "userId": 1,
    "eventId": 1,
    "userPriority": 8,
    "eventPriority": 9
}
```

## 🏃 Running the Application

### Development Mode

```bash
mvn spring-boot:run
```

### Production Build

```bash
mvn clean package
java -jar target/agenda-management-system-1.0.0.jar
```

### Using an IDE

1. Import the project as a Maven project
2. Run `AgendaManagementSystemApplication.java` as a Java Application

## 🧪 Testing

### Using cURL

#### Create a user:
```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com"}'
```

#### Get all users:
```bash
curl http://localhost:8080/api/users
```

### Using Postman

1. Import the API endpoints into Postman
2. Set the base URL to `http://localhost:8080/api`
3. Test each endpoint with appropriate request bodies

### Database Verification

Connect to PostgreSQL and verify data:
```sql
-- Check users
SELECT * FROM users;

-- Check events
SELECT * FROM events;

-- Check participations with priorities
SELECT 
    u.username, 
    e.title, 
    ep.user_priority, 
    ep.event_priority,
    ep.status
FROM event_participants ep
JOIN users u ON ep.user_id = u.id
JOIN events e ON ep.event_id = e.id;
```

## 🔧 Configuration

### Application Properties

Key configuration options in `application.properties`:

```properties
# Server configuration
server.port=8080

# Database configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/agenda_management_db
spring.datasource.username=postgres
spring.datasource.password=postgres

# JPA/Hibernate configuration
spring.jpa.hibernate.ddl-auto=update  # Options: none, validate, update, create, create-drop
spring.jpa.show-sql=true              # Show SQL queries in console
```

### DDL Auto Options

- `none`: No action
- `validate`: Validate schema, make no changes
- `update`: Update schema (recommended for development)
- `create`: Create schema, destroying previous data
- `create-drop`: Create schema, destroy on session close

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify PostgreSQL is running
   - Check database credentials in application.properties
   - Ensure database exists

2. **Port Already in Use**
   - Change server.port in application.properties
   - Or kill the process using port 8080

3. **Build Failures**
   - Run `mvn clean` before building
   - Verify Java 17 is installed: `java -version`
   - Check Maven installation: `mvn -version`

## 📝 Notes

- The application uses Hibernate's `ddl-auto=update` which automatically creates/updates database schema
- All date-times are stored in the database as timestamps without timezone
- Priority values must be between 1-10 (enforced at entity level)
- The composite key for EventParticipants ensures a user can only participate once per event

## 🚀 Future Enhancements

- Add authentication and authorization
- Implement real-time notifications for event changes
- Add recurring events support
- Implement event reminders
- Add bulk operations for managing multiple events
- Create comprehensive integration tests
- Add API documentation with Swagger/OpenAPI
- Implement caching for improved performance

## 📄 License

This project is developed as part of the Agenda Management System.

---

**Built with ❤️ using Spring Boot**
