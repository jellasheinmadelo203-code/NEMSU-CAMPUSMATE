
const API_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", function () {

    console.log("NEMSU CAMPUSMATE is ready!");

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

        announcementList.innerHTML =
            "<p>Loading campus announcements...</p>";

        try {

            const response = await fetch(
                `${API_URL}/announcements`
            );

            if (!response.ok) {
                throw new Error("Unable to load announcements.");
            }

            const announcements = await response.json();

            announcementList.replaceChildren();

            if (announcements.length === 0) {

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
                date.textContent =
                    announcement.created_at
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

    // Automatically load announcements when the page opens.
    loadAnnouncements();


    // =====================================
    // 7. SUBMIT STUDENT CONCERN
    // =====================================

    const concernForm = document.querySelector("#concern-form");
    const concernMessage = document.querySelector("#concern-message");
    const submitButton = document.querySelector("#concern-submit-button");

    if (concernForm) {

        concernForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const studentName = document.querySelector(
                "#student-name"
            ).value.trim();

            const studentEmail = document.querySelector(
                "#student-email"
            ).value.trim();

            const concern = document.querySelector(
                "#student-concern"
            ).value.trim();

            if (!studentName || !studentEmail || !concern) {

                concernMessage.textContent =
                    "Please complete all fields.";

                return;
            }

            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";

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
                        data.detail || "Unable to submit your concern."
                    );
                }

                concernMessage.textContent =
                    `Success! Your ticket number is ${data.ticket_id}. Status: ${data.status}. Please save your ticket number.`;

                concernForm.reset();

            } catch (error) {

                concernMessage.textContent =
                    error.message ||
                    "Unable to connect to the server.";

                console.error(error);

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

    if (trackingForm) {

        trackingForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const ticketId = document.querySelector(
                "#ticket-id"
            ).value.trim();

            const email = document.querySelector(
                "#tracking-email"
            ).value.trim();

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
                        data.detail || "Ticket not found."
                    );
                }

                const ticket = data.ticket;

                const resultCard = document.createElement("div");
                resultCard.className = "ticket-result-card";

                const heading = document.createElement("h3");
                heading.textContent = "Ticket Details";

                const details = [
                    `Ticket Number: ${ticket.id}`,
                    `Student Name: ${ticket.student_name}`,
                    `Concern: ${ticket.concern}`,
                    `Status: ${ticket.status}`,
                    `Submitted: ${ticket.created_at}`
                ];

                resultCard.appendChild(heading);

                details.forEach(detail => {

                    const paragraph = document.createElement("p");
                    paragraph.textContent = detail;

                    resultCard.appendChild(paragraph);

                });

                trackingResult.replaceChildren(resultCard);

            } catch (error) {

                trackingResult.textContent =
                    error.message || "Unable to track your concern.";

                console.error(error);

            } finally {

                trackingButton.disabled = false;
                trackingButton.textContent = "Track My Concern →";

            }

        });
    }


    // =====================================
    // 9. AI ASSISTANT PLACEHOLDER
    // =====================================

    const chatForm = document.querySelector("#chat-form");
    const chatMessages = document.querySelector("#chat-messages");

    if (chatForm && chatMessages) {

        chatForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const chatInput = document.querySelector("#chat-input");
            const message = chatInput.value.trim();

            if (!message) return;

            const userMessage = document.createElement("div");
            userMessage.className = "user-message";
            userMessage.textContent = message;

            chatMessages.appendChild(userMessage);

            const botMessage = document.createElement("div");
            botMessage.className = "bot-message";

            botMessage.textContent =
                "Thank you for your question! The AI Campus Assistant is not connected yet. We will activate it in a later step.";

            chatMessages.appendChild(botMessage);

            chatInput.value = "";

            chatMessages.scrollTop = chatMessages.scrollHeight;

        });
    }

});
