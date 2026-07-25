const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

//Υποβολή μιας νέας (σε εκκρεμότητα) εγγραφής.
router.post("/register", authController.register);
//Σύνδεση και λήψη ενός JWT.
router.post("/login", authController.login);
//Λήψη του προφίλ του συνδεδεμένου χρήστη.
router.get("/me", authenticate, authController.me);

module.exports = router;
