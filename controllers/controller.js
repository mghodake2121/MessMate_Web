// auth controller
const authController = (() => {
const module = { exports: {} };

const { db } = require("../config/firebase");

const { FieldValue } =
    require("firebase-admin/firestore");

const {
    createHash,
    timingSafeEqual
} = require("node:crypto");

// Verify secret admin registration code
function verifyAdminCode(code) {

    const secret = process.env.ADMIN_REGISTRATION_CODE;

    if (!secret || typeof code !== "string") {
        return false;
    }

    const suppliedHash = createHash("sha256")
        .update(code)
        .digest();

    const expectedHash = createHash("sha256")
        .update(secret)
        .digest();

    return timingSafeEqual(
        suppliedHash,
        expectedHash
    );
}

// Create Student / Admin profile
async function createProfile(req, res) {

    try {

        const {
            name,
            rollNumber,
            role = "student",
            adminCode
        } = req.body;

        const { uid, email } = req.user;

        // Validate common fields
        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 100 ||
            !email ||
            !["student", "admin"].includes(role)
        ) {

            return res.status(400).json({
                success: false,
                message: "Enter valid account details"
            });
        }

        // Student validation
        if (role === "student") {

            if (
                typeof rollNumber !== "string" ||
                !rollNumber.trim() ||
                rollNumber.trim().length > 30
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Enter a valid roll number"
                });
            }
        }

        // Admin validation
        if (role === "admin") {

            if (!process.env.ADMIN_REGISTRATION_CODE) {

                return res.status(503).json({
                    success: false,
                    message: "Admin registration is disabled"
                });
            }

            if (!verifyAdminCode(adminCode)) {

                return res.status(403).json({
                    success: false,
                    message: "Invalid admin registration code"
                });
            }
        }

        const studentRef =
            db.collection("students").doc(uid);

        const result = await db.runTransaction(
            async transaction => {

                const existing =
                    await transaction.get(studentRef);

                // Do not allow existing role changes
                if (existing.exists) {

                    if (existing.data().role !== role) {
                        return "role-conflict";
                    }

                    return "exists";
                }

                transaction.set(studentRef, {

                    uid,

                    name: name.trim(),

                    email,

                    rollNumber:
                        role === "student"
                            ? rollNumber.trim()
                            : "",

                    role,

                    createdAt: FieldValue.serverTimestamp()
                });

                return "created";
            }
        );

        if (result === "role-conflict") {

            return res.status(409).json({
                success: false,
                message: "Account already exists with a different role"
            });
        }

        return res.status(
            result === "created" ? 201 : 200
        ).json({

            success: true,

            message:
                result === "created"
                    ? "Account created successfully"
                    : "Account already exists",

            role
        });

    } catch (error) {

        console.error("Profile creation:", error.message);

        return res.status(500).json({

            success: false,

            message: "Unable to create account"
        });
    }
}

// Read Student / Admin profile
async function getProfile(req, res) {

    try {

        const student = await db
            .collection("students")
            .doc(req.user.uid)
            .get();

        if (!student.exists) {

            return res.status(404).json({

                success: false,

                message: "Account profile not found"
            });
        }

        return res.json({

            success: true,

            student: student.data()
        });

    } catch (error) {

        console.error("Profile retrieval:", error.message);

        return res.status(500).json({

            success: false,

            message: "Unable to retrieve account profile"
        });
    }
}

module.exports = {
    createProfile,
    getProfile
};

return module.exports;
})();

// menu controller
const menuController = (() => {
const module = { exports: {} };

const { db } = require("../config/firebase");

const menus = db.collection("menus");

// ======================================
// CURRENT TIME - INDIAN TIME FORMAT
// ======================================

function getCurrentTime() {

    return new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    }).toUpperCase();
}

// ======================================
// VALIDATE MENU DATA
// ======================================

function validateMenu(body) {

    const {
        date,
        mealType,
        foodItems,
        description,
        price
    } = body;

    const allowedMeals = [
        "Breakfast",
        "Lunch",
        "Snacks",
        "Dinner"
    ];

    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        throw new Error("Select a valid date");
    }

    const menuDate = new Date(date + "T00:00:00Z");

    if (
        isNaN(menuDate.getTime()) ||
        menuDate.toISOString().slice(0, 10) !== date
    ) {
        throw new Error("Invalid date");
    }

    if (!allowedMeals.includes(mealType)) {
        throw new Error("Select a valid meal type");
    }

    if (
        typeof foodItems !== "string" ||
        !foodItems.trim() ||
        foodItems.length > 1000
    ) {
        throw new Error("Enter valid food items");
    }

    if (
        description !== undefined &&
        (typeof description !== "string" ||
        description.length > 2000)
    ) {
        throw new Error("Invalid description");
    }

    if (
        (typeof price !== "number" &&
        typeof price !== "string") ||
        String(price).trim() === "" ||
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0
    ) {
        throw new Error("Enter a valid meal price");
    }

    const day = menuDate.toLocaleDateString("en-IN", {
        weekday: "long",
        timeZone: "UTC"
    });

    return {
        date,
        day,
        mealType,
        foodItems: foodItems.trim(),
        description: (description || "").trim(),
        price: Number(price)
    };
}

// ======================================
// CREATE MENU
// ======================================

async function createMenu(req, res) {

    let data;

    try {

        data = validateMenu(req.body);

    } catch (error) {

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    try {

        const currentTime = getCurrentTime();

        const menu = await menus.add({
            ...data,
            createdBy: req.user.uid,
            createdAt: currentTime,
            updatedAt: currentTime
        });

        return res.status(201).json({
            success: true,
            message: "Menu added successfully",
            id: menu.id
        });

    } catch (error) {

        console.error("Create menu:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to add menu"
        });
    }
}

// ======================================
// READ AND SEARCH MENUS
// ======================================

async function getMenus(req, res) {

    try {

        const search = String(
            req.query.search || ""
        ).trim().toLowerCase();

        const mealType = String(
            req.query.mealType || ""
        );

        const date = String(req.query.date || "");

        const snapshot = await menus
            .orderBy("date", "asc")
            .get();

        let result = snapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id
        }));

        if (search) {

            result = result.filter(menu => {

                const text = [
                    menu.foodItems,
                    menu.mealType,
                    menu.day,
                    menu.description,
                    menu.date
                ].join(" ").toLowerCase();

                return text.includes(search);
            });
        }

        if (mealType) {

            result = result.filter(
                menu => menu.mealType === mealType
            );
        }

        if (date) {

            result = result.filter(
                menu => menu.date === date
            );
        }

        return res.json({
            success: true,
            count: result.length,
            menus: result
        });

    } catch (error) {

        console.error("Read menus:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve menus"
        });
    }
}

// ======================================
// READ SINGLE MENU
// ======================================

async function getMenuById(req, res) {

    try {

        const menu = await menus
            .doc(req.params.id)
            .get();

        if (!menu.exists) {

            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        return res.json({
            success: true,
            menu: {
                ...menu.data(),
                id: menu.id
            }
        });

    } catch (error) {

        console.error("Menu details:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve menu"
        });
    }
}

// ======================================
// UPDATE MENU
// ======================================

async function updateMenu(req, res) {

    let data;

    try {

        data = validateMenu(req.body);

    } catch (error) {

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    try {

        const menuRef = menus.doc(req.params.id);

        const updated = await db.runTransaction(
            async transaction => {

                const menu = await transaction.get(menuRef);

                if (!menu.exists) {
                    return false;
                }

                transaction.update(menuRef, {
                    ...data,
                    updatedAt: getCurrentTime()
                });

                return true;
            }
        );

        if (!updated) {

            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        return res.json({
            success: true,
            message: "Menu updated successfully"
        });

    } catch (error) {

        console.error("Update menu:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update menu"
        });
    }
}

// ======================================
// DELETE MENU
// ======================================

async function deleteMenu(req, res) {

    try {

        const menuRef = menus.doc(req.params.id);

        const deleted = await db.runTransaction(
            async transaction => {

                const menu = await transaction.get(menuRef);

                if (!menu.exists) {
                    return false;
                }

                transaction.delete(menuRef);

                return true;
            }
        );

        if (!deleted) {

            return res.status(404).json({
                success: false,
                message: "Menu not found"
            });
        }

        return res.json({
            success: true,
            message: "Menu deleted successfully"
        });

    } catch (error) {

        console.error("Delete menu:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete menu"
        });
    }
}

// ======================================
// EXPORT MENU FUNCTIONS
// ======================================

module.exports = {
    createMenu,
    getMenus,
    getMenuById,
    updateMenu,
    deleteMenu
};

// ======================================
// FOOD FEEDBACK SYSTEM
// ======================================

const feedbackDB = db;

// Submit or update student feedback

module.exports.submitFeedback = async (req, res) => {

    try {

        const menuId = req.params.id;
        const uid = req.user.uid;

        const { rating, comment } = req.body;

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {

            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5."
            });
        }

        if (
            typeof comment !== "string" ||
            !comment.trim() ||
            comment.length > 500
        ) {

            return res.status(400).json({
                success: false,
                message: "Enter feedback within 500 characters."
            });
        }

        const studentRef = feedbackDB
            .collection("students").doc(uid);

        const menuRef = feedbackDB
            .collection("menus").doc(menuId);

        const feedbackRef = menuRef
            .collection("feedback").doc(uid);

        await feedbackDB.runTransaction(async transaction => {

            const student = await transaction.get(studentRef);
            const menu = await transaction.get(menuRef);
            const previous = await transaction.get(feedbackRef);

            if (
                !student.exists ||
                student.data().role !== "student"
            ) {

                const error = new Error(
                    "Only students can submit feedback."
                );

                error.status = 403;
                throw error;
            }

            if (!menu.exists) {

                const error = new Error("Meal not found.");

                error.status = 404;
                throw error;
            }

            transaction.set(feedbackRef, {

                studentId: uid,
                studentName: student.data().name,

                menuId: menuId,
                mealType: menu.data().mealType,

                rating: rating,
                comment: comment.trim(),

                createdAt: previous.exists
                    ? previous.data().createdAt
                    : new Date(),

                updatedAt: new Date()
            });
        });

        res.json({
            success: true,
            message: "Feedback saved successfully."
        });

    } catch (error) {

        console.error("Feedback error:", error);

        res.status(error.status || 500).json({
            success: false,
            message: error.status
                ? error.message
                : "Unable to save feedback."
        });
    }
};

// ======================================
// ADMIN VIEW FOOD FEEDBACK
// ======================================

module.exports.getMealFeedback = async (req, res) => {

    try {

        const menuRef = feedbackDB
            .collection("menus").doc(req.params.id);

        const menu = await menuRef.get();

        if (!menu.exists) {

            return res.status(404).json({
                success: false,
                message: "Meal not found."
            });
        }

        const snapshot = await menuRef
            .collection("feedback")
            .orderBy("updatedAt", "desc")
            .get();

        const feedback = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        const averageRating = feedback.length
            ? feedback.reduce(
                (total, item) => total + item.rating, 0
            ) / feedback.length
            : 0;

        res.json({
            success: true,
            count: feedback.length,
            averageRating: Number(averageRating.toFixed(1)),
            feedback: feedback
        });

    } catch (error) {

        console.error("Feedback retrieval error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve feedback."
        });
    }
};

// ======================================
// DEMO MEAL PAYMENT
// ======================================

module.exports.createPayment = async (req, res) => {

    try {

        const uid = req.user.uid;
        const menuId = req.params.id;

        const { paymentMethod } = req.body;

        const allowedMethods = [
            "UPI",
            "Card",
            "Cash"
        ];

        if (!allowedMethods.includes(paymentMethod)) {

            return res.status(400).json({
                success: false,
                message: "Invalid payment method."
            });
        }

        const studentRef = feedbackDB
            .collection("students").doc(uid);

        const menuRef = feedbackDB
            .collection("menus").doc(menuId);

        const paymentRef = menuRef
            .collection("payments").doc(uid);

        await feedbackDB.runTransaction(async transaction => {

            const student = await transaction.get(studentRef);
            const menu = await transaction.get(menuRef);
            const payment = await transaction.get(paymentRef);

            if (
                !student.exists ||
                student.data().role !== "student"
            ) {

                const error = new Error(
                    "Only students can create payments."
                );

                error.status = 403;
                throw error;
            }

            if (!menu.exists) {

                const error = new Error("Meal not found.");

                error.status = 404;
                throw error;
            }

            if (payment.exists) {

                const error = new Error(
                    "Payment record already exists."
                );

                error.status = 409;
                throw error;
            }

            transaction.set(paymentRef, {

                studentId: uid,
                studentName: student.data().name,

                menuId: menuId,
                mealType: menu.data().mealType,
                mealDate: menu.data().date,

                amount: menu.data().price,
                paymentMethod: paymentMethod,

                status: "Pending",
                paymentMode: "Demo",

                createdAt: new Date()
            });
        });

        res.status(201).json({
            success: true,
            message: "Demo payment recorded successfully."
        });

    } catch (error) {

        console.error("Payment error:", error);

        res.status(error.status || 500).json({
            success: false,
            message: error.status
                ? error.message
                : "Unable to create payment."
        });
    }
};

return module.exports;
})();

module.exports = { ...authController, ...menuController };
