# Video Conferencing Platform Architecture

This document describes the backend architecture and flow for the **Live Video Conferencing Platform** built using:

- Angular (Frontend)
- Spring Boot (Backend)
- LiveKit (Video Infrastructure)
- MySQL (Database)

---

# Main Application Flows

There are **3 main flows** in the application.

1. Create Room  
2. Join Room  
3. Generate LiveKit Token  

---

# Database Design

## rooms

| Column | Type | Description |
|------|------|-------------|
| id | UUID | Unique room identifier |
| room_name | String | Name of meeting room |
| created_by | String | Host name |
| is_private | Boolean | Whether room requires password |
| password | String | Room password |
| created_at | Timestamp | Room creation time |
| status | Enum | ACTIVE / ENDED |

---

## participants

| Column | Type | Description |
|------|------|-------------|
| id | UUID | Participant ID |
| room_id | UUID | Linked room |
| user_name | String | Participant name |
| joined_at | Timestamp | Join time |
| left_at | Timestamp | Leave time |
| role | Enum | HOST / PARTICIPANT |

---

## messages

| Column | Type | Description |
|------|------|-------------|
| id | UUID | Message ID |
| room_id | UUID | Room identifier |
| sender | String | Sender name |
| message | String | Message content |
| timestamp | Timestamp | Message time |

---

# Flow 1 — Create Room

### Request

```
POST /api/rooms
```

### Request Body

```json
{
  "roomName": "TeamMeeting",
  "createdBy": "Anshul",
  "isPrivate": true,
  "password": "1234"
}
```

### Backend Flow

```
Angular
   ↓
POST /rooms
   ↓
RoomController
   ↓
RoomService
   ↓
Save Room in Database
   ↓
Return RoomID
```

### Response

```json
{
 "roomId": "abc123",
 "roomName": "TeamMeeting",
 "roomUrl": "https://app.com/room/abc123xyz"
}
```

---

# Flow 2 — Join Room

### Request

```
POST /api/rooms/join
```

### Request Body

```json
{
 "roomId":"abc123",
 "userName":"Rahul",
 "password":"1234"
}
```

### Backend Logic

1. Check if room exists  
2. Check if room is ACTIVE  
3. If room is private → verify password  
4. Store participant in database  
5. Generate LiveKit token  
6. Return token  

---

### Flow Diagram

```
Angular
   ↓
Join Request
   ↓
RoomController
   ↓
RoomService
   ↓
Validate Room
   ↓
Validate Password
   ↓
Save Participant
   ↓
Generate LiveKit Token
   ↓
Return Token
```

---

# Angular Join Flow

When user clicks **Join Meeting**:

```
Landing Page
   ↓
Enter Name + RoomId
   ↓
POST /join-room
   ↓
Receive Token
   ↓
Connect to LiveKit
```

---

# Leave Room Flow

When user leaves meeting:

```
Angular → POST /leave
   ↓
Update participant left_at
   ↓
Disconnect LiveKit
```

### Angular Example

```typescript
room.disconnect();
```

---

# Additional Production Features

- Waiting Room
- Moderator Controls
- Mute Participant
- Remove Participant
- Recording
- Raise Hand
- Transcript
- Caption
- Participant Count

---

# Final Request Flow

```
User opens website
      ↓
Create Room
      ↓
Room saved in DB
      ↓
Share roomId
      ↓
User joins room
      ↓
Backend validates room
      ↓
Participant saved
      ↓
Token generated
      ↓
Angular connects to LiveKit
      ↓
Video + Audio + Chat + Screen Share
```

---

# Backend API Design

| API | Method |
|----|------|
| Create Room | POST /api/rooms |
| Join Room | POST /api/rooms/join |
| Get Room Details | GET /api/rooms/{roomId} |
| Get Participants | GET /api/rooms/{roomId}/participants |
| Leave Room | POST /api/rooms/leave |

---

# Spring Boot Project Structure

```
com.videoapp
   │
   ├── controller
   │     RoomController
   │
   ├── service
   │     RoomService
   │     LiveKitService
   │
   ├── repository
   │     RoomRepository
   │     ParticipantRepository
   │
   ├── entity
   │     Room
   │     Participant
   │
   └── dto
         JoinRoomRequest
         JoinRoomResponse
```

---

# Supported Features

| Feature | Implementation |
|------|------|
| Create Room | Spring Boot |
| Join Room | Spring Boot |
| Private Rooms | Password Validation |
| Video | LiveKit |
| Audio | LiveKit |
| Screen Share | LiveKit |
| Chat | LiveKit DataChannel |
| Multiple Participants | LiveKit |
| Participant Tracking | Database |

---

# Tech Stack

| Layer | Technology |
|------|------------|
| Frontend | Angular |
| Backend | Spring Boot |
| Video Infrastructure | LiveKit |
| Database | MySQL |
| Authentication | LiveKit Token |

---

# Future Enhancements

- Meeting Recording Storage
- Webhooks from LiveKit
- Room Expiration
- Analytics Dashboard
- 1000+ participant scaling