
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr

from backend.database import initialize_database

from backend.ticket_service import (
    create_ticket,
    get_all_tickets,
    get_ticket_by_id_and_email,
    update_ticket_status
)

from backend.announcement_service import (
    create_announcement,
    get_all_announcements,
    get_announcement_by_id,
    update_announcement,
    delete_announcement
)


# ==========================================
# APPLICATION
# ==========================================

app = FastAPI(
    title="NEMSU CAMPUSMATE",
    description="Your AI Campus Companion for NEMSU Cantilan Campus",
    version="1.0.0"
)


# ==========================================
# FRONTEND CONNECTION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# REQUEST MODELS
# ==========================================

class TicketRequest(BaseModel):
    student_name: str
    student_email: EmailStr
    concern: str


class StatusRequest(BaseModel):
    status: str


class AnnouncementRequest(BaseModel):
    title: str
    content: str


# ==========================================
# INITIALIZE DATABASE
# ==========================================

@app.on_event("startup")
def startup_event():
    initialize_database()


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to NEMSU CAMPUSMATE!",
        "system": "NEMSU CAMPUSMATE",
        "status": "Backend is running successfully",
        "database": "Connected"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "database": "connected"
    }


# ==========================================
# TICKET MANAGEMENT
# ==========================================

# CREATE: SUBMIT A CONCERN

@app.post("/tickets")
def submit_ticket(ticket: TicketRequest):

    if not ticket.student_name.strip():
        raise HTTPException(
            status_code=400,
            detail="Student name is required."
        )

    if not ticket.concern.strip():
        raise HTTPException(
            status_code=400,
            detail="Concern is required."
        )

    ticket_id = create_ticket(
        ticket.student_name.strip(),
        str(ticket.student_email),
        ticket.concern.strip()
    )

    return {
        "message": "Your concern was submitted successfully!",
        "ticket_id": ticket_id,
        "status": "Pending"
    }


# READ: VIEW ALL CONCERNS

@app.get("/tickets")
def view_tickets():
    return get_all_tickets()


# READ: TRACK ONE CONCERN

@app.get("/tickets/{ticket_id}")
def track_ticket(ticket_id: int, email: EmailStr):

    ticket = get_ticket_by_id_and_email(
        ticket_id,
        str(email)
    )

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found. Please check your ticket number and email address."
        )

    return {
        "message": "Ticket found successfully!",
        "ticket": ticket
    }


# UPDATE: CHANGE TICKET STATUS

@app.patch("/tickets/{ticket_id}/status")
def change_ticket_status(ticket_id: int, request: StatusRequest):

    updated = update_ticket_status(
        ticket_id,
        request.status
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found or invalid status."
        )

    return {
        "message": "Ticket status updated successfully!",
        "ticket_id": ticket_id,
        "status": request.status
    }


# ==========================================
# ANNOUNCEMENT MANAGEMENT
# ==========================================

# CREATE: ADD ANNOUNCEMENT

@app.post("/announcements")
def add_announcement(announcement: AnnouncementRequest):

    if not announcement.title.strip():
        raise HTTPException(
            status_code=400,
            detail="Announcement title is required."
        )

    if not announcement.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Announcement content is required."
        )

    announcement_id = create_announcement(
        announcement.title.strip(),
        announcement.content.strip()
    )

    return {
        "message": "Announcement created successfully!",
        "announcement_id": announcement_id
    }


# READ: VIEW ALL ANNOUNCEMENTS

@app.get("/announcements")
def view_announcements():
    return get_all_announcements()


# READ: VIEW ONE ANNOUNCEMENT

@app.get("/announcements/{announcement_id}")
def view_announcement(announcement_id: int):

    announcement = get_announcement_by_id(announcement_id)

    if not announcement:
        raise HTTPException(
            status_code=404,
            detail="Announcement not found."
        )

    return announcement


# UPDATE: EDIT ANNOUNCEMENT

@app.put("/announcements/{announcement_id}")
def edit_announcement(
    announcement_id: int,
    announcement: AnnouncementRequest
):

    if not announcement.title.strip():
        raise HTTPException(
            status_code=400,
            detail="Announcement title is required."
        )

    if not announcement.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Announcement content is required."
        )

    updated = update_announcement(
        announcement_id,
        announcement.title.strip(),
        announcement.content.strip()
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Announcement not found."
        )

    return {
        "message": "Announcement updated successfully!",
        "announcement_id": announcement_id
    }


# DELETE: REMOVE ANNOUNCEMENT

@app.delete("/announcements/{announcement_id}")
def remove_announcement(announcement_id: int):

    deleted = delete_announcement(announcement_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Announcement not found."
        )

    return {
        "message": "Announcement deleted successfully!",
        "announcement_id": announcement_id
    }
