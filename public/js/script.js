/* MESSMATE_SECTION public/js/script.js */

import { auth } from "./firebase-client.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// Current logged-in profile
let currentProfile = null;

// ======================================
// DATE, TIME AND MEAL STATUS
// ======================================

function updateDashboard() {

    const now = new Date();

    const indiaTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).format(now);

    const [hour, minute] =
        indiaTime.split(":").map(Number);

    const totalMinutes = hour * 60 + minute;

    let greeting;
    let meal;

    // Time-based greeting
    if (hour >= 7 && hour < 12) {

        greeting = "Good Morning";

    } else if (hour >= 12 && hour < 17) {

        greeting = "Good Afternoon";

    } else if (hour >= 17 && hour < 22) {

        greeting = "Good Evening";

    } else {

        greeting = "Good Night";
    }

    // Personalized greeting
    if (currentProfile) {

        greeting += `, ${currentProfile.name}!`;

    } else {

        greeting += "!";
    }

    // Time-based meal availability
    if (totalMinutes >= 420 && totalMinutes < 660) {

        meal = "Breakfast Time";

    } else if (totalMinutes >= 720 && totalMinutes < 900) {

        meal = "Lunch Time";

    } else if (totalMinutes >= 1080 && totalMinutes < 1170) {

        meal = "Snacks Time";

    } else if (totalMinutes >= 1260 && totalMinutes < 1380) {

        meal = "Dinner Time";

    } else {

        meal = "Food is not available at this time.";
    }

    document.getElementById("greeting").textContent =
        greeting;

    document.getElementById("currentTime").textContent =
        now.toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata"
        }) + " IST";

    document.getElementById("currentMeal").textContent =
        meal;
}

// ======================================
// NAVIGATION AND SERVICE ELEMENTS
// ======================================

const loginLink =
    document.getElementById("loginLink");

const registerLink =
    document.getElementById("registerLink");

const weeklyMenuLink =
    document.getElementById("weeklyMenuLink");

const profileLink =
    document.getElementById("profileLink");

const adminPanelLink =
    document.getElementById("adminPanelLink");

const logoutButton =
    document.getElementById("logoutButton");

const menuServiceLink =
    document.getElementById("menuServiceLink");

const accountServiceLink =
    document.getElementById("accountServiceLink");

const adminServiceLink =
    document.getElementById("adminServiceLink");

const adminServiceCard =
    document.getElementById("adminServiceCard");

const feedbackServiceLink =
    document.getElementById("feedbackServiceLink");

const downloadServiceLink =
    document.getElementById("downloadServiceLink");

const downloadServiceCard =
    document.getElementById("downloadServiceCard");

const accountServiceCard =
    document.getElementById("accountServiceCard");

// ======================================
// ERROR MESSAGE
// ======================================

function showHomeMessage(message) {

    const element =
        document.getElementById("homeMessage");

    element.textContent = message;
    element.hidden = !message;
}

// ======================================
// GUEST NAVIGATION
// ======================================

function showGuestNavigation() {

    currentProfile = null;

    loginLink.hidden = false;
    registerLink.hidden = false;

    weeklyMenuLink.hidden = true;
    profileLink.hidden = true;
    adminPanelLink.hidden = true;
    logoutButton.hidden = true;

    adminServiceCard.hidden = false;
    downloadServiceCard.hidden = false;
    accountServiceCard.hidden = false;

    menuServiceLink.href = "/login.html";
    menuServiceLink.textContent = "View Menu";

    feedbackServiceLink.href = "/login.html";
    feedbackServiceLink.textContent = "Give Feedback";

    downloadServiceLink.href = "/login.html";

    accountServiceLink.href = "/login.html";

    adminServiceLink.href = "/login.html?role=admin";
    adminServiceLink.textContent = "Admin Login";

    updateDashboard();
}

// ======================================
// LOGGED-IN USER NAVIGATION
// ======================================

function showUserNavigation(profile) {

    currentProfile = profile;

    loginLink.hidden = true;
    registerLink.hidden = true;
    logoutButton.hidden = false;

    // Student navigation
    if (profile.role === "student") {

        weeklyMenuLink.hidden = false;
        profileLink.hidden = false;

        adminPanelLink.hidden = true;
        adminServiceCard.hidden = true;

        downloadServiceCard.hidden = false;
        accountServiceCard.hidden = false;

        menuServiceLink.href = "/weekly-menu.html";
        menuServiceLink.textContent = "View Menu";

        feedbackServiceLink.href = "/weekly-menu.html";
        feedbackServiceLink.textContent = "Give Feedback";

        downloadServiceLink.href =
            "/weekly-menu.html#downloadMenu";

        accountServiceLink.href = "/dashboard.html";

    // Admin navigation
    } else if (profile.role === "admin") {

        weeklyMenuLink.hidden = true;
        profileLink.hidden = true;

        adminPanelLink.hidden = false;
        adminServiceCard.hidden = false;

        downloadServiceCard.hidden = true;
        accountServiceCard.hidden = true;

        menuServiceLink.href = "/admin.html";
        menuServiceLink.textContent = "Manage Menu";

        feedbackServiceLink.href = "/admin.html";
        feedbackServiceLink.textContent = "View Feedback";

        adminServiceLink.href = "/admin.html";
        adminServiceLink.textContent = "Admin Panel";
    }

    updateDashboard();
}

// ======================================
// FIREBASE AUTHENTICATION SESSION
// ======================================

onAuthStateChanged(auth, async user => {

    showHomeMessage("");

    if (!user) {

        showGuestNavigation();
        return;
    }

    try {

        const token = await user.getIdToken();

        const response = await fetch(
            "/api/auth/profile",
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load profile"
            );
        }

        // Ignore outdated session requests
        if (auth.currentUser?.uid !== user.uid) {
            return;
        }

        if (
            !data.student ||
            !["student", "admin"].includes(data.student.role)
        ) {

            throw new Error("Invalid account role");
        }

        showUserNavigation(data.student);

    } catch (error) {

        console.error("Session error:", error);

        if (auth.currentUser?.uid !== user.uid) {
            return;
        }

        showGuestNavigation();

        logoutButton.hidden = false;

        showHomeMessage(
            "Unable to load your account. Please logout and try again."
        );
    }
});

// ======================================
// LOGOUT
// ======================================

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    try {

        await signOut(auth);

        showGuestNavigation();

        window.location.replace("/");

    } catch (error) {

        console.error("Logout error:", error);

        showHomeMessage(
            "Logout failed. Please try again."
        );

    } finally {

        logoutButton.disabled = false;
    }
});

// ======================================
// MOBILE NAVIGATION
// ======================================

const navToggle =
    document.getElementById("navToggle");

const navLinks =
    document.getElementById("navLinks");

navToggle.addEventListener("click", () => {

    const isOpen =
        navLinks.classList.toggle("active");

    navToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );
});

// Close mobile navigation after clicking a link
navLinks.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

        navLinks.classList.remove("active");

        navToggle.setAttribute(
            "aria-expanded",
            "false"
        );
    });
});

// ======================================
// FOOTER YEAR AND LIVE CLOCK
// ======================================

document.getElementById("year").textContent =
    new Date().getFullYear();

updateDashboard();

setInterval(updateDashboard, 1000);

// ======================================
// EXTERNAL WEATHER API
// ======================================

async function loadCampusWeather() {

    const button =
        document.getElementById("refreshWeather");

    const message =
        document.getElementById("weatherMessage");

    button.disabled = true;

    message.textContent = "Loading weather...";

    try {

        const url =
            "https://api.open-meteo.com/v1/forecast" +
            "?latitude=19.076" +
            "&longitude=72.8777" +
            "&current=temperature_2m,relative_humidity_2m,wind_speed_10m" +
            "&timezone=Asia%2FKolkata";

        const response = await fetch(url, {
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {

            throw new Error(
                "Weather API request failed."
            );
        }

        const data = await response.json();

        const weather = data.current;

        if (!weather) {

            throw new Error(
                "Weather data not available."
            );
        }

        document.getElementById("weatherTemperature")
            .textContent =
            `${weather.temperature_2m} °C`;

        document.getElementById("weatherHumidity")
            .textContent =
            `Humidity: ${weather.relative_humidity_2m}%`;

        document.getElementById("weatherWind")
            .textContent =
            `Wind Speed: ${weather.wind_speed_10m} km/h`;

        message.textContent =
            "Weather updated successfully.";

    } catch (error) {

        console.error("Weather API Error:", error);

        message.textContent =
            "Unable to load weather. Please try again.";

    } finally {

        button.disabled = false;
    }
}

const refreshWeatherButton =
    document.getElementById("refreshWeather");

if (refreshWeatherButton) {

    refreshWeatherButton.addEventListener(
        "click",
        loadCampusWeather
    );

    loadCampusWeather();
}

/* MESSMATE_SECTION public/js/auth.js */

import { auth } from "./firebase-client.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const showPassword = document.getElementById("showPassword");
const logoutButton = document.getElementById("logoutButton");
const forgotPassword = document.getElementById("forgotPassword");
const roleSelect = document.getElementById("role");

// Display messages
function showMessage(message, type) {

    const element = document.getElementById("message");

    if (element) {
        element.textContent = message;
        element.className = type;
    }
}

// Firebase error handling
function getErrorMessage(error) {

    const errors = {

        "auth/email-already-in-use":
            "This email is already registered.",

        "auth/invalid-email":
            "Enter a valid email address.",

        "auth/weak-password":
            "Please enter a stronger password.",

        "auth/invalid-credential":
            "Incorrect email or password.",

        "auth/network-request-failed":
            "Network error. Check your internet connection.",

        "auth/too-many-requests":
            "Too many attempts. Try again later.",

        "auth/operation-not-allowed":
            "Email/password authentication is not enabled."
    };

    return errors[error.code] ||
        error.message ||
        "Something went wrong.";
}

// Backend API request
async function profileRequest(user, method, body) {

    const token = await user.getIdToken();

    const options = {

        method,

        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(
        "/api/auth/profile",
        options
    );

    const data = await response.json();

    if (!response.ok || data.success === false) {

        const error = new Error(
            data.message || "Request failed"
        );

        error.status = response.status;

        throw error;
    }

    return data;
}

// Student / Admin registration fields
function updateRegistrationFields() {

    if (!registerForm) return;

    const isAdmin = roleSelect.value === "admin";

    const rollNumber =
        document.getElementById("rollNumber");

    const adminCode =
        document.getElementById("adminCode");

    document.getElementById("studentFields").hidden =
        isAdmin;

    document.getElementById("adminFields").hidden =
        !isAdmin;

    rollNumber.required = !isAdmin;
    rollNumber.disabled = isAdmin;

    adminCode.required = isAdmin;
    adminCode.disabled = !isAdmin;

    if (!isAdmin) {
        adminCode.value = "";
    }
}

if (registerForm && roleSelect) {

    roleSelect.addEventListener(
        "change",
        updateRegistrationFields
    );

    updateRegistrationFields();
}

// Show / Hide password
if (showPassword) {

    showPassword.addEventListener("change", () => {

        const type = showPassword.checked
            ? "text"
            : "password";

        document.getElementById("password").type = type;

        const confirm =
            document.getElementById("confirmPassword");

        if (confirm) {
            confirm.type = type;
        }
    });
}

// Common Registration
if (registerForm) {

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        const role = roleSelect.value;

        const name =
            document.getElementById("name").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const rollNumber =
            document.getElementById("rollNumber").value.trim();

        const adminCode =
            document.getElementById("adminCode").value;

        const password =
            document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (!name) {

            showMessage("Enter your full name.", "error");
            return;
        }

        if (role === "student" && !rollNumber) {

            showMessage("Enter your roll number.", "error");
            return;
        }

        if (role === "admin" && !adminCode) {

            showMessage("Enter the admin registration code.", "error");
            return;
        }

        if (password.length < 8) {

            showMessage(
                "Password must contain at least 8 characters.",
                "error"
            );

            return;
        }

        if (password !== confirmPassword) {

            showMessage("Passwords do not match.", "error");
            return;
        }

        const button =
            registerForm.querySelector("button[type='submit']");

        button.disabled = true;
        button.textContent = "Registering...";

        let user;

        try {

            try {

                const credential =
                    await createUserWithEmailAndPassword(
                        auth, email, password
                    );

                user = credential.user;

            } catch (error) {

                // Recover incomplete registrations
                if (error.code !== "auth/email-already-in-use") {
                    throw error;
                }

                const credential =
                    await signInWithEmailAndPassword(
                        auth, email, password
                    );

                user = credential.user;
            }

            await profileRequest(user, "POST", {

                name,
                role,

                rollNumber:
                    role === "student" ? rollNumber : "",

                adminCode:
                    role === "admin" ? adminCode : ""
            });

            await signOut(auth);

            showMessage(
                "Registration successful. Please login.",
                "success"
            );

            registerForm.reset();

            updateRegistrationFields();

            window.location.href =
                `/login.html?role=${encodeURIComponent(role)}`;

        } catch (error) {

            console.error(error);

            if (user) {
                await signOut(auth).catch(console.error);
            }

            showMessage(getErrorMessage(error), "error");

        } finally {

            button.disabled = false;
            button.textContent = "Register";
        }
    });
}

// Common Student / Admin Login
if (loginForm) {

    const requestedRole =
        new URLSearchParams(window.location.search).get("role");

    if (requestedRole === "admin") {
        roleSelect.value = "admin";
    }

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        const selectedRole = roleSelect.value;

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const button =
            loginForm.querySelector("button[type='submit']");

        button.disabled = true;
        button.textContent = "Logging in...";

        try {

            const credential =
                await signInWithEmailAndPassword(
                    auth, email, password
                );

            const data = await profileRequest(
                credential.user, "GET"
            );

            const actualRole = data.student.role;

            if (actualRole !== selectedRole) {

                throw new Error(
                    "Access denied. Select the correct account type."
                );
            }

            if (actualRole === "admin") {

                window.location.replace("/admin.html");

            } else if (actualRole === "student") {

                window.location.replace("/");

            } else {

                throw new Error("Invalid account role.");
            }

        } catch (error) {

            await signOut(auth).catch(console.error);

            if (error.status === 404) {

                showMessage(
                    "Profile incomplete. Complete registration first.",
                    "error"
                );

            } else {

                showMessage(getErrorMessage(error), "error");
            }

        } finally {

            button.disabled = false;
            button.textContent = "Login";
        }
    });
}

// Forgot Password
if (forgotPassword) {

    forgotPassword.addEventListener("click", async () => {

        const emailInput =
            document.getElementById("email");

        if (!emailInput.reportValidity()) {
            return;
        }

        try {

            await sendPasswordResetEmail(
                auth,
                emailInput.value.trim()
            );

            showMessage(
                "If the account exists, a password reset email will be sent.",
                "success"
            );

        } catch (error) {

            showMessage(getErrorMessage(error), "error");
        }
    });
}

// Protected student dashboard
if (logoutButton && document.getElementById("profileDetails")) {

    onAuthStateChanged(auth, async user => {

        if (!user) {

            window.location.replace("/login.html");
            return;
        }

        try {

            const data = await profileRequest(user, "GET");

            if (data.student.role === "admin") {

                window.location.replace("/admin.html");
                return;
            }

            if (data.student.role !== "student") {

                throw new Error("Access denied.");
            }

            document.getElementById("studentName").textContent =
                data.student.name;

            document.getElementById("studentEmail").textContent =
                data.student.email;

            document.getElementById("studentRoll").textContent =
                data.student.rollNumber;

            document.getElementById("studentRole").textContent =
                data.student.role;

            document.getElementById("profileDetails").hidden =
                false;

        } catch (error) {

            showMessage(getErrorMessage(error), "error");
        }
    });

    logoutButton.addEventListener("click", async () => {

        try {

            await signOut(auth);

            window.location.replace("/login.html");

        } catch (error) {

            showMessage(getErrorMessage(error), "error");
        }
    });
}

/* MESSMATE_SECTION public/js/admin.js */

import { auth } from "./firebase-client.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const $ = id => document.getElementById(id);

const menuForm = $("menuForm");
const tableBody = $("menuTableBody");

let currentUser = null;
let isAdmin = false;
let requestNumber = 0;

// Display messages
function showMessage(id, message, type = "") {

    $(id).textContent = message;
    $(id).className = type;
}

// Get today's date in India
function todayDate() {

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

// Backend API request
async function apiRequest(url, method = "GET", body) {

    if (!currentUser) {
        throw new Error("Please login first");
    }

    const token = await currentUser.getIdToken();

    const options = {
        method,
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok || data.success === false) {

        throw new Error(
            data.message || "Request failed"
        );
    }

    return data;
}

// Verify admin access
onAuthStateChanged(auth, async user => {

    currentUser = user;
    isAdmin = false;

    $("adminContent").hidden = true;

    if (!user) {

        window.location.replace("/login.html");
        return;
    }

    try {

        const data = await apiRequest(
            "/api/auth/profile"
        );

        if (data.student.role !== "admin") {

            showMessage(
                "accessMessage",
                "Access denied. Admin account required.",
                "error"
            );

            return;
        }

        isAdmin = true;

        $("adminName").textContent =
            data.student.name;

        $("accessMessage").hidden = true;
        $("adminContent").hidden = false;

        resetForm();

        await loadMenus();

    } catch (error) {

        showMessage(
            "accessMessage",
            error.message,
            "error"
        );
    }
});

// Reset form
function resetForm() {

    menuForm.reset();

    $("menuId").value = "";
    $("date").value = todayDate();

    $("formTitle").textContent = "Add New Menu";
    $("saveButton").textContent = "Add Menu";
}

// Update dashboard statistics
function updateStatistics(menus) {

    $("totalMenus").textContent = menus.length;

    $("todayMenus").textContent = menus.filter(
        menu => menu.date === todayDate()
    ).length;

    $("mealTypes").textContent = new Set(
        menus.map(menu => menu.mealType)
    ).size;
}

// Create table cell safely
function createCell(row, value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "";

    row.appendChild(cell);
}

// Display menus in table
function renderMenus(menus) {

    tableBody.replaceChildren();

    $("resultCount").textContent =
        `${menus.length} menu(s) found`;

    if (menus.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "No menus found.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;
    }

    menus.forEach(menu => {

        const row = document.createElement("tr");

        createCell(row, menu.date);
        createCell(row, menu.day);
        createCell(row, menu.mealType);
        createCell(row, menu.foodItems);
        createCell(row, menu.description);

        createCell(
            row,
            `₹${Number(menu.price).toFixed(2)}`
        );

        const actionCell = document.createElement("td");

        const actions = document.createElement("div");
        actions.className = "actions";

        // Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {
            editMenu(menu);
        });

        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteMenu(menu.id, deleteButton);
        });

        // Feedback button
        const feedbackButton = document.createElement("button");

        feedbackButton.type = "button";
        feedbackButton.textContent = "Feedback";
        feedbackButton.className = "edit-button";

        feedbackButton.addEventListener("click", () => {
            viewMealFeedback(menu.id, menu.mealType);
    });

    actions.append(editButton, deleteButton, feedbackButton);
        actionCell.appendChild(actions);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

// READ and SEARCH menus
async function loadMenus() {

    if (!isAdmin) return;

    const currentRequest = ++requestNumber;

    try {

        showMessage("tableMessage", "Loading menus...");

        const allData = await apiRequest("/api/menus");

        const params = new URLSearchParams();

        const search = $("searchInput").value.trim();
        const mealType = $("filterMeal").value;
        const date = $("filterDate").value;

        if (search) params.set("search", search);
        if (mealType) params.set("mealType", mealType);
        if (date) params.set("date", date);

        let filteredData = allData;

        if (params.toString()) {

            filteredData = await apiRequest(
                `/api/menus?${params.toString()}`
            );
        }

        if (currentRequest !== requestNumber) return;

        updateStatistics(allData.menus);
        renderMenus(filteredData.menus);

        showMessage("tableMessage", "");

    } catch (error) {

        if (currentRequest !== requestNumber) return;

        showMessage(
            "tableMessage",
            error.message,
            "error"
        );
    }
}

// CREATE and UPDATE menus
menuForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!isAdmin) return;

    const id = $("menuId").value;

    const data = {
        date: $("date").value,
        mealType: $("mealType").value,
        foodItems: $("foodItems").value.trim(),
        description: $("description").value.trim(),
        price: Number($("price").value)
    };

    const button = $("saveButton");

    button.disabled = true;
    $("resetButton").disabled = true;

    try {

        let response;

        if (id) {

            // UPDATE
            response = await apiRequest(
                `/api/menus/${encodeURIComponent(id)}`,
                "PUT",
                data
            );

        } else {

            // CREATE
            response = await apiRequest(
                "/api/menus",
                "POST",
                data
            );
        }

        resetForm();

        showMessage(
            "formMessage",
            response.message,
            "success"
        );

        await loadMenus();

    } catch (error) {

        showMessage(
            "formMessage",
            error.message,
            "error"
        );

    } finally {

        button.disabled = false;
        $("resetButton").disabled = false;
    }
});

// Load existing menu into edit form
function editMenu(menu) {

    if ($("saveButton").disabled) return;

    $("menuId").value = menu.id;
    $("date").value = menu.date;
    $("mealType").value = menu.mealType;
    $("foodItems").value = menu.foodItems;
    $("description").value = menu.description || "";
    $("price").value = menu.price;

    $("formTitle").textContent = "Update Menu";
    $("saveButton").textContent = "Update Menu";

    showMessage("formMessage", "");

    menuForm.scrollIntoView({
        behavior: "smooth"
    });
}

// DELETE menu
async function deleteMenu(id, button) {

    if (!isAdmin) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this menu?"
    );

    if (!confirmed) return;

    button.disabled = true;

    try {

        const response = await apiRequest(
            `/api/menus/${encodeURIComponent(id)}`,
            "DELETE"
        );

        if ($("menuId").value === id) {
            resetForm();
        }

        showMessage(
            "formMessage",
            response.message,
            "success"
        );

        await loadMenus();

    } catch (error) {

        showMessage(
            "tableMessage",
            error.message,
            "error"
        );

    } finally {

        button.disabled = false;
    }
}

// Reset button
$("resetButton").addEventListener("click", () => {

    resetForm();
    showMessage("formMessage", "");
});

// Search button
$("searchButton").addEventListener("click", loadMenus);

// Search using Enter key
$("searchInput").addEventListener("keydown", event => {

    if (event.key === "Enter") {

        event.preventDefault();
        loadMenus();
    }
});

// Meal type filter
$("filterMeal").addEventListener("change", loadMenus);

// Date filter
$("filterDate").addEventListener("change", loadMenus);

// Clear filters
$("clearFilters").addEventListener("click", () => {

    $("searchInput").value = "";
    $("filterMeal").value = "";
    $("filterDate").value = "";

    loadMenus();
});

// Refresh menus
$("refreshButton").addEventListener("click", loadMenus);

// Logout
$("logoutButton").addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.replace("/login.html?role=admin");
    } catch (error) {

        alert(error.message);
    }
});


// ======================================
// ADMIN FOOD FEEDBACK VIEWER
// ======================================

let feedbackRequest = 0;

async function viewMealFeedback(menuId, mealType) {

    const request = ++feedbackRequest;

    const section =
        document.getElementById("feedbackSection");

    const list =
        document.getElementById("feedbackList");

    const message =
        document.getElementById("adminFeedbackMessage");

    section.hidden = false;

    document.getElementById("feedbackMealTitle")
        .textContent = mealType;

    document.getElementById("averageRating")
        .textContent = "";

    document.getElementById("feedbackCount")
        .textContent = "";

    list.replaceChildren();

    message.textContent = "Loading feedback...";

    section.scrollIntoView({ behavior: "smooth" });

    try {

        const user = auth.currentUser;

        if (!user) {
            throw new Error("Please login again.");
        }

        const token = await user.getIdToken();

        const response = await fetch(
            `/api/menus/${encodeURIComponent(menuId)}/feedback`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (request !== feedbackRequest) return;

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Unable to load feedback."
            );
        }

        document.getElementById("averageRating")
            .textContent =
            `Average Rating: ${data.averageRating} / 5`;

        document.getElementById("feedbackCount")
            .textContent =
            `Total Feedback: ${data.count}`;

        message.textContent = "";

        if (data.feedback.length === 0) {

            message.textContent =
                "No feedback available for this meal.";

            return;
        }

        data.feedback.forEach(item => {

            const card = document.createElement("div");

            card.style.padding = "15px";
            card.style.marginTop = "15px";
            card.style.background = "#edf7ef";
            card.style.borderRadius = "8px";
            card.style.overflowWrap = "anywhere";

            const name = document.createElement("h3");

            name.textContent = item.studentName;

            const rating = document.createElement("p");

            rating.textContent =
                `Rating: ${item.rating} / 5`;

            const comment = document.createElement("p");

            comment.textContent = item.comment;

            card.append(name, rating, comment);

            list.appendChild(card);
        });

    } catch (error) {

        if (request !== feedbackRequest) return;

        message.textContent = error.message;
    }
}

document.getElementById("closeFeedback")
    .addEventListener("click", () => {

        feedbackRequest++;

        document.getElementById("feedbackSection")
            .hidden = true;
    });

/* MESSMATE_SECTION public/js/menu.js */

import { auth } from "./firebase-client.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

const menuList = document.getElementById("menuList");
const mealDetails = document.getElementById("mealDetails");
const menuMessage = document.getElementById("menuMessage");

let allMenus = [];
let weekStart;
let requestVersion = 0;

// Display messages
function showMessage(message, type = "") {

    menuMessage.textContent = message;
    menuMessage.className = type;
}

// Format date as YYYY-MM-DD
function dateKey(date) {

    return date.toISOString().slice(0, 10);
}

// Current date according to IST
function todayIST() {

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"

    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return new Date(Date.UTC(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day)
    ));
}

// Add days without modifying original date
function addDays(date, days) {

    const result = new Date(date);

    result.setUTCDate(result.getUTCDate() + days);

    return result;
}

// Find Monday of selected week
function getWeekStart(date) {

    const day = date.getUTCDay();

    const difference = (day + 6) % 7;

    return addDays(date, -difference);
}

// Readable date
function formatDate(date) {

    return new Date(date).toLocaleDateString("en-IN", {

        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
    });
}

// Indian currency formatting
function formatPrice(price) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",
        currency: "INR"

    }).format(price);
}

// Meal icons
function getMealIcon(type) {

    const icons = {

        Breakfast: "☕",
        Lunch: "🍛",
        Snacks: "🥪",
        Dinner: "🍽️"
    };

    return icons[type] || "🍽️";
}

// Backend API request
async function apiRequest(url, user = null) {

    const headers = {};

    if (user) {

        headers.Authorization =
            `Bearer ${await user.getIdToken()}`;
    }

    const response = await fetch(url, {
        headers,
        cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok || !data.success) {

        throw new Error(
            data.message || "Unable to retrieve data."
        );
    }

    return data;
}

// Display current week range
function updateWeekRange() {

    const weekEnd = addDays(weekStart, 6);

    document.getElementById("weekRange").textContent =
        `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;

    const dateFilter =
        document.getElementById("dateFilter");

    dateFilter.min = dateKey(weekStart);
    dateFilter.max = dateKey(weekEnd);
}

// Create menu card safely
function createMenuCard(menu) {

    const card = document.createElement("article");

    card.className = "menu-card";

    const icon = document.createElement("div");

    icon.className = "meal-icon";
    icon.textContent = getMealIcon(menu.mealType);

    const title = document.createElement("h2");

    title.textContent = menu.mealType;

    const date = document.createElement("p");

    date.className = "menu-date";
    date.textContent = formatDate(menu.date);

    const food = document.createElement("p");

    food.textContent = menu.foodItems;

    const description = document.createElement("p");

    description.className = "menu-description";

    description.textContent =
        menu.description || "No description available.";

    const price = document.createElement("p");

    price.className = "meal-price";
    price.textContent = formatPrice(menu.price);

    const link = document.createElement("a");

    link.className = "btn";

    link.href =
        `/menu-details.html?id=${encodeURIComponent(menu.id)}`;

    link.textContent = "View Meal Details";

    card.append(
        icon,
        title,
        date,
        food,
        description,
        price,
        link
    );

    return card;
}

// Apply week, search and meal filters
function renderMenus() {

    const search = document
        .getElementById("searchInput")
        .value.trim().toLowerCase();

    const mealType =
        document.getElementById("mealFilter").value;

    const selectedDate =
        document.getElementById("dateFilter").value;

    const start = dateKey(weekStart);
    const end = dateKey(addDays(weekStart, 6));

    const mealOrder = [
        "Breakfast",
        "Lunch",
        "Snacks",
        "Dinner"
    ];

    const filteredMenus = allMenus.filter(menu => {

        const text = [

            menu.foodItems,
            menu.mealType,
            menu.description,
            menu.day

        ].join(" ").toLowerCase();

        return (

            menu.date >= start &&
            menu.date <= end &&

            (!search || text.includes(search)) &&

            (!mealType || menu.mealType === mealType) &&

            (!selectedDate || menu.date === selectedDate)
        );

    }).sort((a, b) => {

        return a.date.localeCompare(b.date) ||

            mealOrder.indexOf(a.mealType) -
            mealOrder.indexOf(b.mealType);
    });

    menuList.replaceChildren();

    document.getElementById("resultCount").textContent =
        `${filteredMenus.length} meal(s) found`;

    if (filteredMenus.length === 0) {

        showMessage("No meals found for this selection.");
        return;
    }

    showMessage("");

    filteredMenus.forEach(menu => {

        menuList.appendChild(createMenuCard(menu));
    });
}

// Retrieve menus from Firebase through backend
async function loadMenus() {

    const version = ++requestVersion;

    const refreshButton =
        document.getElementById("refreshMenu");

    refreshButton.disabled = true;

    showMessage("Loading weekly menu...");

    try {

        const data = await apiRequest("/api/menus");

        if (version !== requestVersion) return;

        allMenus = data.menus;

        renderMenus();

    } catch (error) {

        if (version !== requestVersion) return;

        console.error("Menu loading error:", error);

        showMessage(
            "Unable to load menus. Please refresh and try again.",
            "menu-error"
        );

    } finally {

        if (version === requestVersion) {
            refreshButton.disabled = false;
        }
    }
}

// Change displayed week
function changeWeek(days) {

    weekStart = addDays(weekStart, days);

    document.getElementById("dateFilter").value = "";

    updateWeekRange();

    renderMenus();
}

// Weekly Menu initialization
function initializeWeeklyMenu() {

    weekStart = getWeekStart(todayIST());

    updateWeekRange();

    document.getElementById("previousWeek")
        .addEventListener("click", () => changeWeek(-7));

    document.getElementById("nextWeek")
        .addEventListener("click", () => changeWeek(7));

    document.getElementById("currentWeek")
        .addEventListener("click", () => {

            weekStart = getWeekStart(todayIST());

            document.getElementById("dateFilter").value = "";

            updateWeekRange();

            renderMenus();
        });

    document.getElementById("searchButton")
        .addEventListener("click", renderMenus);

    document.getElementById("searchInput")
        .addEventListener("input", renderMenus);

    document.getElementById("mealFilter")
        .addEventListener("change", renderMenus);

    document.getElementById("dateFilter")
        .addEventListener("change", renderMenus);

    document.getElementById("clearFilters")
        .addEventListener("click", () => {

            document.getElementById("searchInput").value = "";

            document.getElementById("mealFilter").value = "";

            document.getElementById("dateFilter").value = "";

            renderMenus();
        });

    document.getElementById("refreshMenu")
        .addEventListener("click", loadMenus);

    loadMenus();
}

// Individual Meal Details
async function loadMealDetails() {

    const id = new URLSearchParams(
        window.location.search
    ).get("id");

    if (!id) {

        showMessage("Invalid meal selection.", "menu-error");

        return;
    }

    showMessage("Loading meal details...");

    try {

        const data = await apiRequest(
            `/api/menus/${encodeURIComponent(id)}`
        );

        const menu = data.menu;

        document.getElementById("mealIcon").textContent =
            getMealIcon(menu.mealType);

        document.getElementById("detailMealType").textContent =
            menu.mealType;

        document.getElementById("detailDate").textContent =
            formatDate(menu.date);

        document.getElementById("detailFoodItems").textContent =
            menu.foodItems;

        document.getElementById("detailDescription").textContent =
            menu.description || "No description available.";

        document.getElementById("detailPrice").textContent =
            formatPrice(menu.price);

        mealDetails.hidden = false;

        showMessage("");

    } catch (error) {

        console.error("Meal details error:", error);

        showMessage(
            error.message || "Unable to load meal details.",
            "menu-error"
        );
    }
}

// Verify Student Login before loading pages
let initialized = false;

showMessage("Verifying your account...");

onAuthStateChanged(auth, async user => {

    if (!user) {

        window.location.replace("/login.html");
        return;
    }

    try {

        const data = await apiRequest(
            "/api/auth/profile", user
        );

        if (auth.currentUser?.uid !== user.uid) {
            return;
        }

        if (data.student.role === "admin") {

            window.location.replace("/admin.html");
            return;
        }

        if (data.student.role !== "student") {

            throw new Error("Access denied.");
        }

        if (initialized) return;

        initialized = true;

        if (menuList) {

            initializeWeeklyMenu();
            initializeFileHandling();

        } else if (mealDetails) {

            loadMealDetails();
        }

    } catch (error) {

        showMessage(
            "Unable to verify your account. Please login again.",
            "menu-error"
        );
    }
});

// ======================================
// LOCAL JAVASCRIPT FILE HANDLING
// ======================================

function initializeFileHandling() {

    const downloadButton =
        document.getElementById("downloadMenu");

    const fileInput =
        document.getElementById("menuFile");

    const readButton =
        document.getElementById("readMenuFile");

    const clearButton =
        document.getElementById("clearMenuFile");

    const fileMessage =
        document.getElementById("fileMessage");

    const filePreview =
        document.getElementById("filePreview");

    if (!downloadButton) return;

    downloadButton.disabled = false;
    fileInput.disabled = false;
    readButton.disabled = false;
    clearButton.disabled = false;

    // Download weekly menu to local computer

    downloadButton.addEventListener("click", () => {

        try {

            const start = dateKey(weekStart);

            const end = dateKey(
                addDays(weekStart, 6)
            );

            const weeklyMenus = allMenus.filter(menu =>
                menu.date >= start &&
                menu.date <= end
            );

            if (weeklyMenus.length === 0) {

                throw new Error(
                    "No meals available to download."
                );
            }

            const fileData = {

                project: "MessMate",
                weekStart: start,
                weekEnd: end,
                menus: weeklyMenus

            };

            const blob = new Blob(
                [JSON.stringify(fileData, null, 4)],
                { type: "application/json" }
            );

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download =
                `MessMate-Menu-${start}.json`;

            document.body.appendChild(link);

            link.click();

            link.remove();

            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);

            fileMessage.textContent =
                "Menu download started.";

        } catch (error) {

            fileMessage.textContent = error.message;
        }
    });

    // Read selected local JSON file

    readButton.addEventListener("click", () => {

        filePreview.hidden = true;
        filePreview.textContent = "";

        const file = fileInput.files[0];

        if (!file) {

            fileMessage.textContent =
                "Please select a menu file first.";

            return;
        }

        if (!file.name.toLowerCase().endsWith(".json")) {

            fileMessage.textContent =
                "Only JSON files are allowed.";

            return;
        }

        if (file.size > 2 * 1024 * 1024) {

            fileMessage.textContent =
                "File size must be below 2 MB.";

            return;
        }

        const reader = new FileReader();

        reader.onload = () => {

            try {

                const data = JSON.parse(reader.result);

                if (!data ||
                    data.project !== "MessMate" ||
                    !Array.isArray(data.menus)) {

                    throw new Error(
                        "Invalid MessMate menu file."
                    );
                }

                filePreview.textContent =
                    JSON.stringify(data, null, 4);

                filePreview.hidden = false;

                fileMessage.textContent =
                    "Menu file read successfully.";

            } catch (error) {

                fileMessage.textContent =
                    "Unable to read file: " + error.message;
            }
        };

        reader.onerror = () => {

            fileMessage.textContent =
                "Error reading the selected file.";
        };

        reader.readAsText(file);
    });

    // Clear selected file and preview

    clearButton.addEventListener("click", () => {

        fileInput.value = "";

        filePreview.textContent = "";

        filePreview.hidden = true;

        fileMessage.textContent = "";
    });
}


// ======================================
// STUDENT FOOD FEEDBACK
// ======================================

const feedbackForm =
    document.getElementById("feedbackForm");

if (feedbackForm) {

    feedbackForm.addEventListener("submit", async event => {

        event.preventDefault();

        const message =
            document.getElementById("feedbackMessage");

        const submitButton =
            document.getElementById("submitFeedback");

        const rating = Number(
            document.getElementById("foodRating").value
        );

        const comment = document
            .getElementById("foodComment")
            .value.trim();

        const menuId = new URLSearchParams(
            window.location.search
        ).get("id");

        if (!Number.isInteger(rating) ||
            rating < 1 || rating > 5) {

            message.textContent =
                "Please select a valid rating.";

            return;
        }

        if (!comment || comment.length > 500) {

            message.textContent =
                "Please enter valid feedback.";

            return;
        }

        submitButton.disabled = true;

        message.style.color = "#28734f";

        message.textContent = "Submitting feedback...";

        try {

            const user = auth.currentUser;

            if (!user) {

                throw new Error("Please login first.");
            }

            if (!menuId) {

                throw new Error("Invalid meal selection.");
            }

            const token = await user.getIdToken();

            const response = await fetch(
                `/api/menus/${encodeURIComponent(menuId)}/feedback`,
                {
                    method: "POST",

                    headers: {

                        "Content-Type": "application/json",

                        Authorization: `Bearer ${token}`
                    },

                    body: JSON.stringify({
                        rating,
                        comment
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Feedback submission failed."
                );
            }

            message.style.color = "#28734f";

            message.textContent =
                "Feedback saved successfully!";

            feedbackForm.reset();

        } catch (error) {

            console.error("Feedback error:", error);

            message.style.color = "#b42318";

            message.textContent = error.message;

        } finally {

            submitButton.disabled = false;
        }
    });
}

