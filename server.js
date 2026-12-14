
const express = require("express");
const path = require("path");

// Consolidated middleware and routes
const fs = require("fs");
const controller = require("./controllers/controller");


const verifyToken = (() => {
const module = { exports: {} };

const { getAuth } = require("firebase-admin/auth");
const { app } = require("./config/firebase");

async function verifyToken(req, res, next) {

    const authorization = req.headers.authorization;

    if (!authorization ||
        !authorization.startsWith("Bearer ")) {

        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const token = authorization.slice(7).trim();

    try {

        const decodedToken =
            await getAuth(app).verifyIdToken(token, true);

        req.user = decodedToken;

        next();

    } catch (error) {

        console.error("Token verification:", error.code);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired authentication token"
        });
    }
}

module.exports = verifyToken;

return module.exports;
})();

const verifyAdmin = (() => {
const module = { exports: {} };

const { db } = require("./config/firebase");

async function verifyAdmin(req, res, next) {

    try {

        if (!req.user || !req.user.uid) {

            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const userDoc = await db
            .collection("students")
            .doc(req.user.uid)
            .get();

        if (!userDoc.exists ||
            userDoc.data().role !== "admin") {

            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        next();

    } catch (error) {

        console.error(
            "Admin authorization error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to verify admin access"
        });
    }
}

module.exports = verifyAdmin;

return module.exports;
})();

const authRoutes = (() => {




const {
    createProfile,
    getProfile
} = controller;

const router = express.Router();

router.post("/profile", verifyToken, createProfile);

router.get("/profile", verifyToken, getProfile);

return router;
})();

const menuRoutes = (() => {







const {
    createMenu,
    getMenus,
    getMenuById,
    updateMenu,
    deleteMenu
} = controller;

const router = express.Router();

// Read and Search
router.get("/", getMenus);

// Read single menu
router.get("/:id", getMenuById);

// Create - Admin only
router.post(
    "/",
    verifyToken,
    verifyAdmin,
    createMenu
);

// Update - Admin only
router.put(
    "/:id",
    verifyToken,
    verifyAdmin,
    updateMenu
);

// Delete - Admin only
router.delete(
    "/:id",
    verifyToken,
    verifyAdmin,
    deleteMenu
);
// Food Feedback Routes

router.post(
    "/:id/feedback",
    verifyToken,
    controller.submitFeedback
);

router.get(
    "/:id/feedback",
    verifyToken,
    verifyAdmin,
    controller.getMealFeedback
);
// Meal payment route
router.post(
    "/:id/payment",
    verifyToken,
    controller.createPayment
);
return router;

})();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Original URLs are preserved; merged files are split into their original sections.
const mergedAssets = new Map();
function loadSections(file) {
    const source = fs.readFileSync(path.join(__dirname, file), "utf8");
    const marker = /^(?:<!--|\/\*) MESSMATE_SECTION (public\/[^\s]+) (?:-->|\*\/)\r?\n/gm;
    const sections = [...source.matchAll(marker)];
    for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const end = i + 1 < sections.length ? sections[i + 1].index : source.length;
        const url = section[1].slice("public".length);
        mergedAssets.set(url, source.slice(section.index + section[0].length, end).slice(0, -1));
    }
}
loadSections("public/index.html");
loadSections("public/student.html");
loadSections("public/css/style.css");
loadSections("public/js/script.js");
app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const url = req.path === "/" ? "/index.html" : req.path;
    if (mergedAssets.has(url)) return res.type(path.extname(url)).send(mergedAssets.get(url));
    // student.html is a source bundle, not an additional public page.
    if (url === "/student.html") return res.redirect("/dashboard.html");
    next();
});

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Authentication API routes
app.use("/api/auth", authRoutes);

// Menu CRUD API routes
app.use("/api/menus", menuRoutes);

// Home page route
app.get("/", (req, res) => {
    res.type("html").send(mergedAssets.get("/index.html"));
});

// Backend health check API
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "MessMate backend is working"
    });
});

// Handle invalid routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Page not found"
    });
});

// Global error handling
app.use((err, req, res, next) => {

    console.error(err);

    const status = err.status === 400 ? 400 : 500;

    res.status(status).json({
        success: false,
        message: status === 400
            ? "Invalid request data"
            : "Internal server error"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(
        `MessMate server running at http://localhost:${PORT}`
    );

    console.log("Authentication routes loaded");
    console.log("Menu CRUD routes loaded");
});
