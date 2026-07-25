const express = require("express");
const multer = require("multer");
const router = express.Router();
const ticketController = require("../controllers/ticketController");
const commentController = require("../controllers/commentController");
const { authenticate, authorize } = require("../middleware/auth");
const { upload } = require("../utils/multer");

//Περιτυλίγει το multer ώστε τα σφάλματα μεταφόρτωσης να επιστρέφονται ως JSON αντί για την
//προεπιλεγμένη σελίδα σφάλματος HTML του Express.
function handleUpload(req, res, next) {
  upload(req, res, function (err) {
    if (err) {
      if (err instanceof multer.MulterError) {
        const message =
          err.code === "LIMIT_FILE_SIZE"
            ? "Το αρχείο υπερβαίνει το μέγιστο μέγεθος (5MB)."
            : "Σφάλμα μεταφόρτωσης αρχείου.";
        return res.status(400).json({ error: message });
      }
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

//Λίστα αιτημάτων (οι αντιπρόσωποι βλέπουν όλα, οι χρήστες τα δικά τους).
router.get("/", authenticate, ticketController.list);
//Δημιουργία ενός αιτήματος με προαιρετικό συνημμένο.
router.post("/", authenticate, authorize("user"), handleUpload, ticketController.createTicket);

//Λίστα σχολίων σε ένα αίτημα.
router.get("/:id/comments", authenticate, commentController.list);
//Προσθήκη ενός σχολίου σε ένα αίτημα (μόνο αντιπρόσωποι).
router.post(
  "/:id/comments",
  authenticate,
  authorize("technician", "admin"),
  commentController.addComment
);

//Ενημέρωση κατάστασης / αποδέκτη / επίλυσης ενός αιτήματος (μόνο αντιπρόσωποι).
router.patch("/:id", authenticate, authorize("technician", "admin"), ticketController.updateTicket);

module.exports = router;
