
from backend.database import get_connection


# CREATE: Submit a new concern with AI results
def create_ticket(student_name, student_email, concern,
                  category=None, office=None, summary=None):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO tickets (
            student_name,
            student_email,
            concern,
            category,
            office,
            summary
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        student_name,
        student_email,
        concern,
        category,
        office,
        summary
    ))

    ticket_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return ticket_id


# READ: View all submitted concerns
def get_all_tickets():
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM tickets
        ORDER BY created_at DESC
    """)

    tickets = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return tickets


# READ: Find one ticket using ticket ID and email
def get_ticket_by_id_and_email(ticket_id, student_email):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT id, student_name, student_email,
               concern, category, office, summary,
               status, created_at
        FROM tickets
        WHERE id = ? AND LOWER(student_email) = LOWER(?)
    """, (ticket_id, student_email.strip()))

    ticket = cursor.fetchone()

    connection.close()

    return dict(ticket) if ticket else None


# UPDATE: Change ticket status
def update_ticket_status(ticket_id, status):
    if status not in ["Pending", "Resolved"]:
        return False

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        UPDATE tickets
        SET status = ?
        WHERE id = ?
    """, (status, ticket_id))

    updated = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return updated
