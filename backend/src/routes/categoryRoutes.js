const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { authenticate, authorize } = require("../middleware/auth");

//Λίστα κατηγοριών (οποιοσδήποτε είναι συνδεδεμένος).
router.get("/", authenticate, categoryController.list);
//Δημιουργία / ενημέρωση / διαγραφή μιας κατηγορίας (μόνο διαχειριστής).
router.post("/", authenticate, authorize("admin"), categoryController.createCategory);
router.put("/:id", authenticate, authorize("admin"), categoryController.updateCategory);
router.delete("/:id", authenticate, authorize("admin"), categoryController.deleteCategory);

module.exports = router;
