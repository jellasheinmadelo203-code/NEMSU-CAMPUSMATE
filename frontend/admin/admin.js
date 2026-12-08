
const API_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "campusmate_admin_token";

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // ELEMENTS
    // =====================================

    const loginPage = document.querySelector("#login-page");
    const dashboardPage = document.querySelector("#dashboard-page");

    const loginForm = document.querySelector("#admin-login-form");
    const loginMessage = document.querySelector("#login-message");
    const loginButton = document.querySelector("#login-button");

    const logoutButton = document.querySelector("#logout-button");

    const ticketTableBody = document.querySelector("#ticket-table-body");
    const ticketMessage = document.querySelector("#ticket-message");

    const announcementForm = document.querySelector("#announcement-form");
    const announcementList = document.querySelector("#admin-announcement-list");
    const announcementMessage = document.querySelector("#announcement-message");

    let currentTickets = [];
    let currentAnnouncements = [];


    // =====================================
    // API REQUEST HELPER
    // =====================================

    async function apiRequest(endpoint, options = {}) {

        const token = sessionStorage.getItem(TOKEN_KEY);

        const headers = {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
            ...options.headers
        };

        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            sessionStorage.removeItem(TOKEN_KEY);
            showLogin();
            throw new Error("Your admin session expired. Please log in again.");
        }

        if (!response.ok) {
            throw new Error(data.detail || "Something went wrong.");
        }

        return data;
    }


    // =====================================
    // SHOW LOGIN
    // =====================================

    function showLogin() {

        loginPage.hidden = false;
        loginPage.style.display = "";

        dashboardPage.hidden = true;
        dashboardPage.style.display = "none";
    }


    // =====================================
    // SHOW DASHBOARD
    // =====================================

    function showDashboard() {

        loginPage.hidden = true;
        loginPage.style.display = "none";

        dashboardPage.hidden = false;
        dashboardPage.style.display = "flex";

        loadDashboard();
    }


    // =====================================
    // ADMIN LOGIN
    // =====================================

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const username = document.querySelector("#admin-username").value.trim();
        const password = document.querySelector("#admin-password").value;

        loginMessage.textContent = "Logging in...";
        loginButton.disabled = true;

        try {

            const response = await fetch(`${API_URL}/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Login failed.");
            }

            sessionStorage.setItem(TOKEN_KEY, data.access_token);

            loginMessage.textContent = "Login successful!";

            loginForm.reset();

            showDashboard();

        } catch (error) {

            loginMessage.textContent = error.message;

        } finally {

            loginButton.disabled = false;

        }

    });


    // =====================================
    // LOGOUT
    // =====================================

    logoutButton.addEventListener("click", function () {

        sessionStorage.removeItem(TOKEN_KEY);

        loginForm.reset();
        loginMessage.textContent = "";

        showLogin();

    });


    // =====================================
    // LOAD DASHBOARD
    // =====================================

    async function loadDashboard() {

        await Promise.all([
            loadTickets(),
            loadAnnouncements()
        ]);

    }


    // =====================================
    // LOAD STUDENT CONCERNS
    // =====================================

    async function loadTickets() {

        ticketMessage.textContent = "Loading student concerns...";

        try {

            const tickets = await apiRequest("/tickets");

            currentTickets = tickets;

            renderTickets();
            updateStatistics();

            ticketMessage.textContent = "";

        } catch (error) {

            ticketMessage.textContent = error.message;

            ticketTableBody.replaceChildren();

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 9;
            cell.textContent = error.message;

            row.appendChild(cell);
            ticketTableBody.appendChild(row);

        }

    }


    // =====================================
    // DISPLAY STUDENT CONCERNS
    // =====================================

    function renderTickets() {

        ticketTableBody.replaceChildren();

        if (!currentTickets.length) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 9;
            cell.textContent = "No student concerns found.";

            row.appendChild(cell);
            ticketTableBody.appendChild(row);

            return;
        }

        currentTickets.forEach(function (ticket) {

            const row = document.createElement("tr");

            // BASIC INFORMATION

            const values = [
                ticket.id,
                ticket.student_name,
                ticket.student_email,
                ticket.concern,
                ticket.category || "General Inquiry",
                ticket.office || "Not assigned",
                ticket.summary || "No summary available"
            ];

            values.forEach(function (value) {

                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);

            });


            // STATUS

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.textContent = ticket.status || "Pending";

            statusBadge.className =
                String(ticket.status).toLowerCase() === "resolved"
                    ? "status-resolved"
                    : "status-pending";

            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);


            // ACTION

            const actionCell = document.createElement("td");

            const statusSelect = document.createElement("select");

            ["Pending", "Resolved"].forEach(function (status) {

                const option = document.createElement("option");

                option.value = status;
                option.textContent = status;

                if (ticket.status === status) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);

            });

            const updateButton = document.createElement("button");

            updateButton.type = "button";
            updateButton.textContent = "Update";

            updateButton.addEventListener("click", function () {

                changeTicketStatus(ticket.id, statusSelect.value);

            });

            actionCell.appendChild(statusSelect);
            actionCell.appendChild(updateButton);

            row.appendChild(actionCell);

            ticketTableBody.appendChild(row);

        });

    }


    // =====================================
    // UPDATE TICKET STATUS
    // =====================================

    async function changeTicketStatus(ticketId, status) {

        if (!confirm(`Change ticket #${ticketId} status to ${status}?`)) {
            return;
        }

        try {

            await apiRequest(`/tickets/${ticketId}/status`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: status
                })
            });

            ticketMessage.textContent =
                "Ticket status updated successfully!";

            await loadTickets();

        } catch (error) {

            ticketMessage.textContent = error.message;

        }

    }


    // =====================================
    // LOAD ANNOUNCEMENTS
    // =====================================

    async function loadAnnouncements() {

        announcementMessage.textContent = "Loading announcements...";

        try {

            const announcements = await apiRequest("/announcements");

            currentAnnouncements = announcements;

            renderAnnouncements();
            updateStatistics();

            announcementMessage.textContent = "";

        } catch (error) {

            announcementMessage.textContent = error.message;

        }

    }


    // =====================================
    // DISPLAY ANNOUNCEMENTS
    // =====================================

    function renderAnnouncements() {

        announcementList.replaceChildren();

        if (!currentAnnouncements.length) {

            const message = document.createElement("p");

            message.textContent = "No announcements published yet.";

            announcementList.appendChild(message);

            return;
        }

        currentAnnouncements.forEach(function (announcement) {

            const card = document.createElement("article");

            card.className = "announcement-admin-card";

            const title = document.createElement("h4");
            title.textContent = announcement.title;

            const content = document.createElement("p");
            content.textContent = announcement.content;

            const date = document.createElement("small");
            date.textContent = announcement.created_at || "";

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", function () {
                editAnnouncement(announcement);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {
                removeAnnouncement(announcement.id);
            });

            card.appendChild(title);
            card.appendChild(content);
            card.appendChild(date);
            card.appendChild(editButton);
            card.appendChild(deleteButton);

            announcementList.appendChild(card);

        });

    }


    // =====================================
    // CREATE OR UPDATE ANNOUNCEMENT
    // =====================================

    announcementForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const announcementId =
            document.querySelector("#announcement-id").value;

        const title =
            document.querySelector("#announcement-title").value.trim();

        const content =
            document.querySelector("#announcement-content").value.trim();

        if (!title || !content) {

            announcementMessage.textContent =
                "Please complete all announcement fields.";

            return;
        }

        const announcementData = {
            title: title,
            content: content
        };

        try {

            if (announcementId) {

                await apiRequest(`/announcements/${announcementId}`, {
                    method: "PUT",
                    body: JSON.stringify(announcementData)
                });

                announcementMessage.textContent =
                    "Announcement updated successfully!";

            } else {

                await apiRequest("/announcements", {
                    method: "POST",
                    body: JSON.stringify(announcementData)
                });

                announcementMessage.textContent =
                    "Announcement published successfully!";

            }

            resetAnnouncementForm();

            await loadAnnouncements();

        } catch (error) {

            announcementMessage.textContent = error.message;

        }

    });


    // =====================================
    // EDIT ANNOUNCEMENT
    // =====================================

    function editAnnouncement(announcement) {

        document.querySelector("#announcement-id").value =
            announcement.id;

        document.querySelector("#announcement-title").value =
            announcement.title;

        document.querySelector("#announcement-content").value =
            announcement.content;

        document.querySelector("#announcement-form-title").textContent =
            "Edit Announcement";

        document.querySelector("#save-announcement-button").textContent =
            "Save Changes →";

        document.querySelector("#cancel-edit-button").hidden = false;

        announcementMessage.textContent =
            "You are editing announcement #" + announcement.id;

        document.querySelector("#announcements").scrollIntoView({
            behavior: "smooth"
        });

    }


    // =====================================
    // DELETE ANNOUNCEMENT
    // =====================================

    async function removeAnnouncement(announcementId) {

        if (!confirm("Are you sure you want to delete this announcement?")) {
            return;
        }

        try {

            await apiRequest(`/announcements/${announcementId}`, {
                method: "DELETE"
            });

            announcementMessage.textContent =
                "Announcement deleted successfully!";

            resetAnnouncementForm();

            await loadAnnouncements();

        } catch (error) {

            announcementMessage.textContent = error.message;

        }

    }


    // =====================================
    // RESET ANNOUNCEMENT FORM
    // =====================================

    function resetAnnouncementForm() {

        announcementForm.reset();

        document.querySelector("#announcement-id").value = "";

        document.querySelector("#announcement-form-title").textContent =
            "Create Announcement";

        document.querySelector("#save-announcement-button").textContent =
            "Publish Announcement →";

        document.querySelector("#cancel-edit-button").hidden = true;

    }


    document.querySelector("#cancel-edit-button").addEventListener(
        "click",
        function () {

            resetAnnouncementForm();
            announcementMessage.textContent = "";

        }
    );


    // =====================================
    // DASHBOARD STATISTICS
    // =====================================

    function updateStatistics() {

        const total = currentTickets.length;

        const pending = currentTickets.filter(function (ticket) {
            return ticket.status === "Pending";
        }).length;

        const resolved = currentTickets.filter(function (ticket) {
            return ticket.status === "Resolved";
        }).length;

        document.querySelector("#total-tickets").textContent = total;
        document.querySelector("#pending-tickets").textContent = pending;
        document.querySelector("#resolved-tickets").textContent = resolved;

        document.querySelector("#total-announcements").textContent =
            currentAnnouncements.length;

    }


    // =====================================
    // REFRESH BUTTONS
    // =====================================

    document.querySelector("#refresh-tickets").addEventListener(
        "click",
        loadTickets
    );

    document.querySelector("#refresh-announcements").addEventListener(
        "click",
        loadAnnouncements
    );


    // =====================================
    // SIDEBAR NAVIGATION
    // =====================================

    document.querySelectorAll(".sidebar-nav a").forEach(function (link) {

        link.addEventListener("click", function () {

            document.querySelectorAll(".sidebar-nav a").forEach(function (item) {
                item.classList.remove("active");
            });

            link.classList.add("active");

        });

    });


    // =====================================
    // CHECK EXISTING ADMIN SESSION
    // =====================================

    showLogin();

    if (sessionStorage.getItem(TOKEN_KEY)) {

        apiRequest("/tickets")
            .then(function (tickets) {

                currentTickets = tickets;
                showDashboard();

            })
            .catch(function () {

                sessionStorage.removeItem(TOKEN_KEY);
                showLogin();

            });

    }

});
