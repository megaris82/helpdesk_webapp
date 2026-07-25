const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/auth");

//Λίστα χρηστών (αντιπρόσωποι). Υποστηρίζει φίλτρα ?role και ?register_status.
router.get("/", authenticate, authorize("admin", "technician"), userController.list);
//Ενημέρωση ενός χρήστη / έγκριση μιας εγγραφής / ανάθεση ρόλου (διαχειριστής).
router.put("/:id", authenticate, authorize("admin"), userController.updateUser);
//Διαγραφή ενός χρήστη (διαχειριστής).
router.delete("/:id", authenticate, authorize("admin"), userController.deleteUser);

module.exports = router;
