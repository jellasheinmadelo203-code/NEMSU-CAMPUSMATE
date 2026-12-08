
from backend.database import get_connection


# CREATE ANNOUNCEMENT
def create_announcement(title, content):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO announcements (title, content)
        VALUES (?, ?)
    """, (title, content))

    announcement_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return announcement_id


# READ ALL ANNOUNCEMENTS
def get_all_announcements():
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM announcements
        ORDER BY created_at DESC
    """)

    announcements = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return announcements


# READ ONE ANNOUNCEMENT
def get_announcement_by_id(announcement_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM announcements
        WHERE id = ?
    """, (announcement_id,))

    announcement = cursor.fetchone()

    connection.close()

    return dict(announcement) if announcement else None


# UPDATE ANNOUNCEMENT
def update_announcement(announcement_id, title, content):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        UPDATE announcements
        SET title = ?, content = ?
        WHERE id = ?
    """, (title, content, announcement_id))

    updated = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return updated


# DELETE ANNOUNCEMENT
def delete_announcement(announcement_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        DELETE FROM announcements
        WHERE id = ?
    """, (announcement_id,))

    deleted = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return deleted
