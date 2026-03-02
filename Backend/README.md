# Smart Scheduler Backend - Team LINKK

A Spring Boot REST API for intelligent meeting and event scheduling with conflict detection and smart availability management.

## Overview

The Smart Scheduler Backend is built with **Spring Boot** and provides a robust system for managing users, meetings, and events with built-in conflict resolution capabilities. The system supports both one-on-one and group meetings with intelligent scheduling logic.

### Key Features

- **User Management**: Create and manage users with email-based authentication
- **Event Scheduling**: Schedule events with automatic conflict detection
- **Availability Checking**: Intelligent availability checking for proposed meeting times
- **Meeting Types**: Support for both one-on-one and group meetings
- **Priority Levels**: Meetings can be assigned priority levels (HIGH, NORMAL, LOW)
- **Meeting States**: Track meeting states (PENDING, CONFIRMED, CANCELLED)
- **Database Integration**: MySQL-based persistence with JPA/Hibernate ORM
- **REST API Documentation**: Built-in Swagger/OpenAPI UI for API exploration

## Architecture

### Technology Stack

| Component | Technology |
|-----------|-----------|
| Framework | Spring Boot 3.2.5 |
| Java Version | Java 17 |
| Build Tool | Maven |
| Database | MySQL |
| ORM | JPA/Hibernate |
| API Documentation | SpringDoc OpenAPI 2.5.0 |

### Project Structure

```
Backend/
├── src/main/java/com/teamlinkk/scheduler/
│   ├── SmartSchedulerApplication.java    # Spring Boot entry point
│   ├── config/
│   │   └── CorsConfig.java               # CORS configuration
│   ├── controller/
│   │   ├── HomeController.java           # Health check & DB test endpoints
│   │   ├── MeetingController.java        # Meeting-related endpoints
│   │   └── UserController.java           # User CRUD endpoints
│   ├── dao/
│   │   ├── EventRepository.java          # Event data access layer
│   │   └── UserRepository.java           # User data access layer
│   ├── engine/
│   │   └── MeetingManager.java           # Core scheduling logic & conflict handling
│   ├── enums/
│   │   ├── MeetingState.java             # Meeting status enumeration
│   │   └── Priority.java                 # Priority level enumeration
│   ├── exception/
│   │   └── ScheduleConflictException.java # Custom exception for scheduling conflicts
│   └── models/
│       ├── User.java                     # User entity
│       ├── Event.java                    # Event/Meeting entity
│       ├── EventParticipant.java         # Meeting participant entity
│       ├── GroupMeeting.java             # Group meeting entity
│       ├── OneOnOneMeeting.java          # One-on-one meeting entity
│       └── TimeSlot.java                 # Time range utility class
├── src/main/resources/
│   └── application.properties            # Application configuration
└── pom.xml                               # Maven dependencies
```

### Core Components

**MeetingManager (Scheduling Engine)**
- Handles all scheduling logic and availability checks
- Detects and manages meeting conflicts
- Enforces business rules for event creation
- Manages smart scheduling for different meeting types

**Controllers**
- `HomeController`: Health checks and database connectivity testing
- `MeetingController`: Endpoints for scheduling, availability checks, and meeting management
- `UserController`: User registration, updates, and retrieval

**Data Access Layer (DAO)**
- `EventRepository`: Database operations for events/meetings
- `UserRepository`: Database operations for users
- Both repositories include custom query methods for conflict detection

**Models**
- `User`: Represents a system user with name, email, and password
- `Event`: Base meeting entity with organizer, participants, and time information
- `TimeSlot`: Utility class for representing time ranges
- `Priority`: Enumeration for meeting priority (HIGH, NORMAL, LOW)
- `MeetingState`: Enumeration for meeting status (PENDING, CONFIRMED, CANCELLED)

## Prerequisites

Before running the backend, ensure you have the following installed:

### System Requirements

- **Java 17+**: [Download Java](https://www.oracle.com/java/technologies/downloads/#java17)
- **Maven 3.6+**: [Download Maven](https://maven.apache.org/download.cgi)
- **MySQL Server 8.0+**: [Download MySQL](https://dev.mysql.com/downloads/mysql/)

### Verify Installation

```bash
# Check Java version
java -version

# Check Maven version
mvn -version

# Check MySQL version (if installed locally)
mysql --version
```

## Installation & Setup

### 1. Install Java 17

**On Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install openjdk-17-jdk
```

**On macOS (using Homebrew):**
```bash
brew install java17
```

**On Windows:**
Download and run the installer from [java.com](https://www.java.com)

### 2. Install Maven

**On Linux:**
```bash
sudo apt update
sudo apt install maven
```

**On macOS:**
```bash
brew install maven
```

**On Windows:**
Download from [maven.apache.org](https://maven.apache.org/download.cgi) and add to PATH

### 3. Install MySQL

**On Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install mysql-server
sudo mysql_secure_installation  # Run security setup
sudo systemctl start mysql       # Start MySQL service
```

**On macOS:**
```bash
brew install mysql
brew services start mysql
mysql_secure_installation
```

**On Windows:**
Download and run installer from [mysql.com](https://dev.mysql.com/downloads/mysql/)

### 4. Create Database

Connect to MySQL and create the database:

```bash
# Connect to MySQL
mysql -u root -p

# Create database (paste in MySQL console)
CREATE DATABASE smart_scheduler;
EXIT;
```

## Configuration

### Database Configuration

Edit `Backend/src/main/resources/application.properties`:

```properties
# MySQL Connection
spring.datasource.url=jdbc:mysql://localhost:3306/smart_scheduler?useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD

# JPA/Hibernate - Automatically creates/updates tables
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect

# Server Port
server.port=8080
```

**Configuration Explained:**
- `spring.datasource.url`: MySQL connection URL with database name
- `spring.datasource.username`: MySQL username (default: root)
- `spring.datasource.password`: MySQL password
- `spring.jpa.hibernate.ddl-auto=update`: Auto-creates/updates database tables from entity definitions
- `server.port`: The port the application runs on (default: 8080)

## Running the Backend

### Option 1: Using Maven (Recommended)

```bash
# Navigate to Backend directory
cd Backend

# Run the application
mvn spring-boot:run
```

The application will:
- Compile the project
- Download all dependencies
- Start the Spring Boot server on port 8080
- Auto-create/update database tables

### Option 2: Build and Run JAR

```bash
cd Backend

# Build the project
mvn clean package

# Run the JAR file
java -jar target/smart-scheduler-0.0.1-SNAPSHOT.jar
```

### Expected Startup Output

```
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_|\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::                (v3.2.5)

...
Tomcat started on port(s): 8080 (http)
```

## API Documentation

### Access Swagger UI

Once the server is running, visit:

```
http://localhost:8080/swagger-ui.html
```

This provides interactive documentation for all API endpoints.

### Available Endpoints

#### Health & Status
- `GET /` - Server health check
- `GET /test-db` - Test database connection

#### Meetings
- `POST /meetings/check-availability` - Check if time slot is available for a user
- `POST /meetings/schedule` - Schedule a new meeting/event
- `GET /meetings/all` - Get all meetings
- `DELETE /meetings/cancel/{id}` - Cancel a meeting by ID

#### Users
- `POST /users/register` - Register a new user
- `GET /users/all` - Get all users

## Dependencies

All dependencies are managed by Maven. Key dependencies include:

| Dependency | Purpose |
|-----------|---------|
| spring-boot-starter-web | REST API & web server |
| spring-boot-starter-data-jpa | Database ORM & persistence |
| mysql-connector-j | MySQL JDBC driver |
| springdoc-openapi-starter-webmvc-ui | Swagger/OpenAPI documentation |
| spring-boot-starter-test | Testing framework |

View full dependencies in [pom.xml](pom.xml)

## Troubleshooting

### Issue: "Cannot connect to database"
- Verify MySQL is running: `sudo systemctl status mysql` (Linux) or `brew services list` (macOS)
- Check `application.properties` has correct credentials
- Ensure `smart_scheduler` database exists

### Issue: "Port 8080 already in use"
- Change port in `application.properties`: `server.port=8081`
- Or kill the process: `lsof -ti:8080 | xargs kill -9`

### Issue: Maven build fails
- Clear cache: `mvn clean`
- Update Maven: `mvn -U clean package`
- Check Java version: `java -version` (must be 17+)

### Issue: "Table doesn't exist" errors
- Verify `spring.jpa.hibernate.ddl-auto=update` in `application.properties`
- Check MySQL user has CREATE/ALTER TABLE permissions
- Restart the application to trigger table creation

## Testing the API

### Using cURL

Test the server:
```bash
curl http://localhost:8080/
```

### Using HTTP Client Extensions

The project includes `test_api.http` for testing with VS Code HTTP Client or similar tools.

### Example: Register a User

```bash
curl -X POST http://localhost:8080/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Example: Check Meeting Availability

```bash
curl -X POST http://localhost:8080/meetings/check-availability \
  -H "Content-Type: application/json" \
  -d '{
    "organizerId": 1,
    "startTime": "2026-03-15T10:00:00",
    "endTime": "2026-03-15T11:00:00"
  }'
```

Response: `AVAILABLE` or `NOT_AVAILABLE`

### Example: Get All Users

```bash
curl http://localhost:8080/users/all
```

## Development Workflow

1. **Make code changes** to Java files in `src/main/java`
2. **Restart the server** (stop and run `mvn spring-boot:run` again)
3. **Check Swagger UI** to verify changes
4. **Test endpoints** using cURL, Postman, or HTTP client
5. **Database schema** updates automatically via Hibernate

## Performance Tips

- The `spring.jpa.show-sql=true` setting logs all SQL queries. Disable in production.
- Implement pagination for endpoints returning large lists
- Add database indexes on frequently queried columns
- Consider caching for availability checks in high-traffic scenarios

## Contributing

When adding new features:
1. Create new models in `models/`
2. Create repository in `dao/`
3. Add business logic to `MeetingManager` or create new service
4. Create controller endpoints in `controller/`
5. Update this README with new endpoints

## Support

For issues or questions about the Smart Scheduler backend, refer to:
- API Documentation: http://localhost:8080/swagger-ui.html
- Code comments throughout the project
- Check `test_api.http` for example requests
