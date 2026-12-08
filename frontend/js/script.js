
const API_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", function () {

    console.log("NEMSU CAMPUSMATE is ready!");

    // =====================================
    // HELPER: FORMAT ERROR MESSAGES
    // =====================================

    function getErrorMessage(data, fallback) {

        if (!data || data.detail === undefined) {
            return fallback;
        }

        if (typeof data.detail === "string") {
            return data.detail;
        }

        if (Array.isArray(data.detail)) {
            return data.detail
                .map(error => {
                    return typeof error === "object"
                        ? error.msg || JSON.stringify(error)
                        : String(error);
                })
                .join(", ");
        }

        if (typeof data.detail === "object") {
            return data.detail.msg || JSON.stringify(data.detail);
        }

        return fallback;
    }


    // =====================================
    // 1. MOBILE NAVIGATION
    // =====================================

    const menuToggle = document.querySelector(".menu-toggle");
    const navLinks = document.querySelector(".nav-links");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {
            navLinks.classList.toggle("active");
        });

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", function () {
                navLinks.classList.remove("active");
            });

        });
    }


    // =====================================
    // 2. SMOOTH SCROLLING
    // =====================================

    document.querySelectorAll('a[href^="#"]').forEach(link => {

        link.addEventListener("click", function (event) {

            const target = document.querySelector(
                this.getAttribute("href")
            );

            if (target) {

                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth"
                });

            }

        });

    });


    // =====================================
    // 3. NAVBAR SCROLL EFFECT
    // =====================================

    const navbar = document.querySelector(".navbar");

    window.addEventListener("scroll", function () {

        if (navbar) {

            navbar.classList.toggle(
                "scrolled",
                window.scrollY > 50
            );

        }

    });


    // =====================================
    // 4. SCROLL ANIMATIONS
    // =====================================

    const animatedElements = document.querySelectorAll(
        ".feature-card, .section-heading, .about-section"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("show");
                    observer.unobserve(entry.target);

                }

            });

        }, { threshold: 0.15 });

        animatedElements.forEach(element => {

            element.classList.add("reveal");
            observer.observe(element);

        });

    }


    // =====================================
    // 5. FOOTER YEAR
    // =====================================

    const yearElement = document.querySelector("#current-year");

    if (yearElement) {

        yearElement.textContent = new Date().getFullYear();

    }


    // =====================================
    // 6. LOAD ANNOUNCEMENTS
    // =====================================

    async function loadAnnouncements() {

        const announcementList = document.querySelector(
            "#announcement-list"
        );

        if (!announcementList) return;

        announcementList.textContent =
            "Loading campus announcements...";

        try {

            const response = await fetch(
                `${API_URL}/announcements`
            );

            if (!response.ok) {
                throw new Error("Unable to load announcements.");
            }

            const announcements = await response.json();

            announcementList.replaceChildren();

            if (!Array.isArray(announcements) || announcements.length === 0) {

                announcementList.textContent =
                    "There are currently no campus announcements.";

                return;
            }

            announcements.forEach(announcement => {

                const card = document.createElement("div");
                card.className = "announcement-card";

                const title = document.createElement("h3");
                title.textContent = announcement.title;

                const content = document.createElement("p");
                content.textContent = announcement.content;

                const date = document.createElement("small");

                date.textContent = announcement.created_at
                    ? "Posted: " + announcement.created_at
                    : "";

                card.appendChild(title);
                card.appendChild(content);
                card.appendChild(date);

                announcementList.appendChild(card);

            });

        } catch (error) {

            announcementList.textContent =
                "Unable to load announcements. Please try again later.";

            console.error("Announcement Error:", error);

        }

    }

    loadAnnouncements();


    // =====================================
    // 7. SUBMIT STUDENT CONCERN WITH AI
    // =====================================

    const concernForm = document.querySelector("#concern-form");
    const concernMessage = document.querySelector("#concern-message");
    const submitButton = document.querySelector("#concern-submit-button");

    if (concernForm && concernMessage && submitButton) {

        concernForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const studentName = document.querySelector(
                "#student-name"
            )?.value.trim();

            const studentEmail = document.querySelector(
                "#student-email"
            )?.value.trim();

            const concern = document.querySelector(
                "#student-concern"
            )?.value.trim();

            if (!studentName || !studentEmail || !concern) {

                concernMessage.textContent =
                    "Please complete all fields.";

                return;
            }

            submitButton.disabled = true;
            submitButton.textContent = "Analyzing and submitting...";

            concernMessage.textContent = "";

            try {

                const response = await fetch(
                    `${API_URL}/tickets`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            student_name: studentName,
                            student_email: studentEmail,
                            concern: concern
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        getErrorMessage(
                            data,
                            "Unable to submit your concern."
                        )
                    );

                }

                // DISPLAY SUCCESS AND AI RESULTS

                concernMessage.replaceChildren();

                const successHeading = document.createElement("h3");
                successHeading.textContent =
                    "Your concern was submitted successfully!";

                const ticketNumber = document.createElement("p");
                ticketNumber.textContent =
                    `Ticket Number: ${data.ticket_id}`;

                const status = document.createElement("p");
                status.textContent =
                    `Status: ${data.status}`;

                const category = document.createElement("p");
                category.textContent =
                    `AI Category: ${data.category || "Not available"}`;

                const office = document.createElement("p");
                office.textContent =
                    `Assigned Office: ${data.office || "Not available"}`;

                const summary = document.createElement("p");
                summary.textContent =
                    `AI Summary: ${data.summary || "Not available"}`;

                const aiStatus = document.createElement("p");

                aiStatus.textContent =
                    data.ai_status === "Success"
                        ? "AI Analysis: Completed successfully"
                        : "AI Analysis: Submitted using fallback information";

                concernMessage.appendChild(successHeading);
                concernMessage.appendChild(ticketNumber);
                concernMessage.appendChild(status);
                concernMessage.appendChild(category);
                concernMessage.appendChild(office);
                concernMessage.appendChild(summary);
                concernMessage.appendChild(aiStatus);

                concernForm.reset();

            } catch (error) {

                concernMessage.textContent =
                    error.message ||
                    "Unable to connect to the server.";

                console.error("Ticket Submission Error:", error);

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Submit Concern →";

            }

        });

    }


    // =====================================
    // 8. TRACK STUDENT CONCERN
    // =====================================

    const trackingForm = document.querySelector("#tracking-form");
    const trackingResult = document.querySelector("#tracking-result");
    const trackingButton = document.querySelector("#tracking-button");

    if (trackingForm && trackingResult && trackingButton) {

        trackingForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const ticketId = document.querySelector(
                "#ticket-id"
            )?.value.trim();

            const email = document.querySelector(
                "#tracking-email"
            )?.value.trim();

            trackingResult.textContent = "";

            if (!ticketId || !email) {

                trackingResult.textContent =
                    "Please enter your ticket number and email.";

                return;
            }

            trackingButton.disabled = true;
            trackingButton.textContent = "Checking...";

            try {

                const response = await fetch(
                    `${API_URL}/tickets/${encodeURIComponent(ticketId)}?email=${encodeURIComponent(email)}`
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        getErrorMessage(data, "Ticket not found.")
                    );

                }

                const ticket = data.ticket;

                if (!ticket) {
                    throw new Error("Ticket information is unavailable.");
                }

                const resultCard = document.createElement("div");
                resultCard.className = "ticket-result-card";

                const heading = document.createElement("h3");
                heading.textContent = "Ticket Details";

                resultCard.appendChild(heading);

                const details = [
                    `Ticket Number: ${ticket.id}`,
                    `Student Name: ${ticket.student_name}`,
                    `Concern: ${ticket.concern}`,
                    `AI Category: ${ticket.category || "Not yet categorized"}`,
                    `Assigned Office: ${ticket.office || "Not yet assigned"}`,
                    `AI Summary: ${ticket.summary || "Not yet available"}`,
                    `Status: ${ticket.status}`,
                    `Submitted: ${ticket.created_at}`
                ];

                details.forEach(detail => {

                    const paragraph = document.createElement("p");
                    paragraph.textContent = detail;

                    resultCard.appendChild(paragraph);

                });

                trackingResult.replaceChildren(resultCard);

            } catch (error) {

                trackingResult.textContent =
                    error.message ||
                    "Unable to track your concern.";

                console.error("Ticket Tracking Error:", error);

            } finally {

                trackingButton.disabled = false;
                trackingButton.textContent = "Track My Concern →";

            }

        });

    }


    // =====================================
    // 9. AI ASSISTANT PLACEHOLDER
    // =====================================

    
    // =====================================
    // 9. AI CAMPUS ASSISTANT - GROQ AI
    // =====================================

    const chatForm = document.querySelector("#chat-form");
    const chatMessages = document.querySelector("#chat-messages");
    const chatInput = document.querySelector("#chat-input");

    if (chatForm && chatMessages && chatInput) {

        chatForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const question = chatInput.value.trim();

            if (!question) return;

            // DISPLAY STUDENT MESSAGE
            const userMessage = document.createElement("div");
            userMessage.className = "user-message";
            userMessage.textContent = question;

            chatMessages.appendChild(userMessage);

            chatInput.value = "";
            chatInput.disabled = true;

            // DISPLAY LOADING MESSAGE
            const botMessage = document.createElement("div");
            botMessage.className = "bot-message";
            botMessage.textContent = "CAMPUSMATE AI is thinking...";

            chatMessages.appendChild(botMessage);

            chatMessages.scrollTop = chatMessages.scrollHeight;

            try {

                // SEND QUESTION TO FASTAPI BACKEND
                const response = await fetch(
                    `${API_URL}/chat`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            question: question
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        getErrorMessage(
                            data,
                            "Unable to get an AI response."
                        )
                    );

                }

                // DISPLAY AI ANSWER
                botMessage.textContent =
                    data.answer || "Sorry, I could not generate an answer.";

            } catch (error) {

                botMessage.textContent =
                    error.message ||
                    "Unable to connect to CAMPUSMATE AI. Please try again.";

                console.error("Campus Assistant Error:", error);

            } finally {

                chatInput.disabled = false;
                chatInput.focus();

                chatMessages.scrollTop = chatMessages.scrollHeight;

            }

        });

    }

 });
