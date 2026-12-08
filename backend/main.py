
import os
import time
import json
import hmac
import hashlib
import base64

from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    HTTPException,
    Depends
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr

from backend.database import initialize_database

from backend.ai_service import (
    categorize_and_summarize,
    answer_campus_question
)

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
# ENVIRONMENT VARIABLES
# ==========================================

load_dotenv()

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")
ADMIN_SECRET_KEY = os.getenv("ADMIN_SECRET_KEY")

TOKEN_EXPIRATION = 3600  # 1 hour

security = HTTPBearer(auto_error=False)


# ==========================================
# APPLICATION
# ==========================================

app = FastAPI(
    title="NEMSU CAMPUSMATE",
    description="Your AI Campus Companion for NEMSU Cantilan Campus",
    version="1.2.0"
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


class ChatRequest(BaseModel):
    question: str


class AdminLoginRequest(BaseModel):
    username: str
    password: str


# ==========================================
# ADMIN AUTHENTICATION
# ==========================================

def check_admin_configuration():

    if not ADMIN_USERNAME or not ADMIN_PASSWORD or not ADMIN_SECRET_KEY:
        raise HTTPException(
            status_code=503,
            detail="Admin authentication is not configured. Check the backend .env file."
        )

    if len(ADMIN_SECRET_KEY) < 32:
        raise HTTPException(
            status_code=503,
            detail="Admin secret key must contain at least 32 characters."
        )


def create_access_token(username: str):

    payload = {
        "username": username,
        "expires_at": int(time.time()) + TOKEN_EXPIRATION
    }

    payload_bytes = json.dumps(payload).encode("utf-8")

    encoded_payload = base64.urlsafe_b64encode(
        payload_bytes
    ).decode("utf-8").rstrip("=")

    signature = hmac.new(
        ADMIN_SECRET_KEY.encode("utf-8"),
        encoded_payload.encode("utf-8"),
        hashlib.sha256
    ).digest()

    encoded_signature = base64.urlsafe_b64encode(
        signature
    ).decode("utf-8").rstrip("=")

    return f"{encoded_payload}.{encoded_signature}"


def verify_access_token(token: str):

    check_admin_configuration()

    try:

        encoded_payload, encoded_signature = token.split(".")

        expected_signature = hmac.new(
            ADMIN_SECRET_KEY.encode("utf-8"),
            encoded_payload.encode("utf-8"),
            hashlib.sha256
        ).digest()

        supplied_signature = base64.urlsafe_b64decode(
            encoded_signature + "=" * (-len(encoded_signature) % 4)
        )

        if not hmac.compare_digest(
            expected_signature,
            supplied_signature
        ):
            return False

        payload_bytes = base64.urlsafe_b64decode(
            encoded_payload + "=" * (-len(encoded_payload) % 4)
        )

        payload = json.loads(payload_bytes.decode("utf-8"))

        if payload.get("username") != ADMIN_USERNAME:
            return False

        if int(payload.get("expires_at", 0)) <= int(time.time()):
            return False

        return True

    except (ValueError, TypeError, KeyError, json.JSONDecodeError):
        return False


def require_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Admin login required.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not verify_access_token(credentials.credentials):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired admin session. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return True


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
# ADMIN LOGIN
# ==========================================

@app.post("/admin/login")
def admin_login(request: AdminLoginRequest):

    check_admin_configuration()

    username_valid = hmac.compare_digest(
        request.username.encode("utf-8"),
        ADMIN_USERNAME.encode("utf-8")
    )

    password_valid = hmac.compare_digest(
        request.password.encode("utf-8"),
        ADMIN_PASSWORD.encode("utf-8")
    )

    if not username_valid or not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password."
        )

    token = create_access_token(ADMIN_USERNAME)

    return {
        "message": "Admin login successful!",
        "access_token": token,
        "token_type": "bearer",
        "expires_in": TOKEN_EXPIRATION
    }


# ==========================================
# TICKET MANAGEMENT
# ==========================================

# CREATE: SUBMIT A CONCERN

@app.post("/tickets")
def submit_ticket(ticket: TicketRequest):

    student_name = ticket.student_name.strip()
    student_email = str(ticket.student_email)
    concern = ticket.concern.strip()

    if not student_name:
        raise HTTPException(
            status_code=400,
            detail="Student name is required."
        )

    if not concern:
        raise HTTPException(
            status_code=400,
            detail="Concern is required."
        )

    category = "General Inquiry"
    office = "OSAS"
    summary = concern[:200]
    ai_status = "Fallback"

    try:

        ai_result = categorize_and_summarize(concern)

        allowed_offices = [
            "Registrar",
            "CITE",
            "Cashier",
            "OSAS"
        ]

        ai_category = str(
            ai_result.get("category", "")
        ).strip()

        ai_office = str(
            ai_result.get("office", "")
        ).strip()

        ai_summary = str(
            ai_result.get("summary", "")
        ).strip()

        if ai_category and ai_summary and ai_office in allowed_offices:

            category = ai_category[:100]
            office = ai_office
            summary = ai_summary[:300]
            ai_status = "Success"

    except Exception as error:
        print("AI categorization failed:", error)

    ticket_id = create_ticket(
        student_name,
        student_email,
        concern,
        category,
        office,
        summary
    )

    return {
        "message": "Your concern was submitted successfully!",
        "ticket_id": ticket_id,
        "status": "Pending",
        "category": category,
        "office": office,
        "summary": summary,
        "ai_status": ai_status
    }


# READ: VIEW ALL CONCERNS (ADMIN ONLY)

@app.get("/tickets")
def view_tickets(admin: bool = Depends(require_admin)):
    return get_all_tickets()


# READ: TRACK ONE CONCERN (PUBLIC)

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


# UPDATE: CHANGE TICKET STATUS (ADMIN ONLY)

@app.patch("/tickets/{ticket_id}/status")
def change_ticket_status(
    ticket_id: int,
    request: StatusRequest,
    admin: bool = Depends(require_admin)
):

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

# CREATE: ADD ANNOUNCEMENT (ADMIN ONLY)

@app.post("/announcements")
def add_announcement(
    announcement: AnnouncementRequest,
    admin: bool = Depends(require_admin)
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

    announcement_id = create_announcement(
        announcement.title.strip(),
        announcement.content.strip()
    )

    return {
        "message": "Announcement created successfully!",
        "announcement_id": announcement_id
    }


# READ: VIEW ALL ANNOUNCEMENTS (PUBLIC)

@app.get("/announcements")
def view_announcements():
    return get_all_announcements()


# READ: VIEW ONE ANNOUNCEMENT (PUBLIC)

@app.get("/announcements/{announcement_id}")
def view_announcement(announcement_id: int):

    announcement = get_announcement_by_id(announcement_id)

    if not announcement:
        raise HTTPException(
            status_code=404,
            detail="Announcement not found."
        )

    return announcement


# UPDATE: EDIT ANNOUNCEMENT (ADMIN ONLY)

@app.put("/announcements/{announcement_id}")
def edit_announcement(
    announcement_id: int,
    announcement: AnnouncementRequest,
    admin: bool = Depends(require_admin)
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


# DELETE: REMOVE ANNOUNCEMENT (ADMIN ONLY)

@app.delete("/announcements/{announcement_id}")
def remove_announcement(
    announcement_id: int,
    admin: bool = Depends(require_admin)
):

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


# ==========================================
# AI CAMPUS ASSISTANT CHATBOT
# ==========================================

@app.post("/chat")
def campus_chat(request: ChatRequest):

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter your question."
        )

    try:

        answer = answer_campus_question(question)

        return {
            "message": "AI response generated successfully!",
            "question": question,
            "answer": answer
        }

    except Exception as error:

        print("AI Chat Error:", error)

        raise HTTPException(
            status_code=503,
            detail="The AI Campus Assistant is temporarily unavailable. Please try again later."
        )
