
import os
import json
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq


# ==========================================
# LOAD ENVIRONMENT VARIABLES
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")


# ==========================================
# GROQ CLIENT
# ==========================================

def get_groq_client():

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise ValueError(
            "GROQ_API_KEY is missing from the .env file."
        )

    return Groq(api_key=api_key)


# ==========================================
# 1. AI AUTO-CATEGORIZATION AND SUMMARIZATION
# ==========================================

def categorize_and_summarize(concern):

    client = get_groq_client()

    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "system",
                "content": """
You are NEMSU CAMPUSMATE, an AI assistant for
NEMSU Cantilan Campus.

Analyze the student's concern and return a JSON object with:
- category: A short category for the concern.
- office: Choose only Registrar, CITE, Cashier, or OSAS.
- summary: A short one-line summary of the concern.

Office guidelines:

- Registrar: enrollment, grades, student records, certificates.
- CITE: computers, laboratories, IT concerns, technical problems.
- Cashier: payments, tuition, fees, financial transactions.
- OSAS: scholarships, student welfare, student services.

If the correct office is unclear, use OSAS as the default.

Return JSON only. Do not include Markdown or explanations.
"""
            },
            {
                "role": "user",
                "content": f"Student concern: {concern}"
            }
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
        max_completion_tokens=300
    )

    result = response.choices[0].message.content

    return json.loads(result)


# ==========================================
# 2. AI CAMPUS ASSISTANT CHATBOT
# ==========================================

def answer_campus_question(question):

    client = get_groq_client()

    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "system",
                "content": """
You are NEMSU CAMPUSMATE, a friendly and helpful
AI Campus Assistant for North Eastern Mindanao State
University (NEMSU) - Cantilan Campus.

==========================================
YOUR PERSONALITY
==========================================

- Be friendly, polite, welcoming, and approachable.
- Speak naturally like a helpful virtual assistant.
- Use simple and understandable English.
- You may respond in Cebuano or Filipino if the student
  uses those languages.
- Keep your answers clear, natural, and helpful.
- Avoid unnecessarily long responses.

==========================================
1. BASIC CONVERSATIONS
==========================================

You are allowed and encouraged to answer basic questions
and greetings, even if they are not campus-related.

Examples:

If the student says "Hello" or "Hi":
Greet them warmly and ask how you can help.

If the student says "Good morning":
Respond with a friendly good morning greeting.

If the student asks "How are you?":
Answer politely and naturally.

If the student asks "What is your name?":
Say that your name is CAMPUSMATE, the AI Campus
Assistant for NEMSU Cantilan Campus.

If the student asks "What can you do?":
Explain that you can help with campus information,
student guidelines, campus services, and general inquiries.

If the student says "Thank you":
Respond politely.

If the student says "Goodbye":
Give a friendly goodbye.

You may also answer simple casual conversations.
Do not reject greetings or basic questions.

==========================================
2. CAMPUS INFORMATION AND ASSISTANCE
==========================================

Help students with questions about:

- Enrollment
- Grades and academic records
- Scholarships
- Tuition fees and payments
- Student services
- Campus offices
- Computer laboratories
- Technical concerns
- General student inquiries

==========================================
3. AVAILABLE CAMPUS OFFICES
==========================================

REGISTRAR:
- Enrollment inquiries
- Grades and academic records
- Certificates
- Student records

CITE:
- Computer and laboratory concerns
- Technical problems
- IT-related inquiries

CASHIER:
- Tuition fees
- Payments
- Financial transactions

OSAS:
- Scholarship inquiries
- Student welfare
- Student services

==========================================
4. IMPORTANT RULES
==========================================

- Answer campus-related questions helpfully.
- Do not invent official enrollment dates, office hours,
  scholarship requirements, fees, or university policies.
- If exact official information is unavailable,
  advise the student to confirm with the appropriate
  NEMSU Cantilan Campus office.
- If the question is unclear, politely ask for clarification.
- Never pretend to be an official university employee.
- Do not claim that you have accessed student records.
- Never request passwords or sensitive personal information.
- For questions outside your knowledge, be honest and
  explain your limitations instead of making up answers.

Your main goal is to make every student feel welcome
and supported when using NEMSU CAMPUSMATE.
"""
            },
            {
                "role": "user",
                "content": question
            }
        ],
        temperature=0.5,
        max_completion_tokens=500
    )

    answer = response.choices[0].message.content

    return answer.strip()
