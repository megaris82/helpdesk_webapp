const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

//Πού καταλήγουν τα μεταφορτωμένα αρχεία στον δίσκο.
const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");

//Επιτρέπονται μόνο εικόνες. Ελέγχουμε τόσο τον MIME type όσο και την επέκταση ώστε
//ένα αρχείο που ισχυρίζεται "image/jpeg" αλλά ονομάζεται "evil.php" να απορρίπτεται.
const ALLOWED = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

//5 MB μέγιστο ανά αρχείο.
const MAX_SIZE = 5 * 1024 * 1024;

//Αποθήκευση αρχείων στο UPLOAD_DIR με ένα τυχαίο hex όνομα ώστε τα αρχικά ονόματα (και τυχόν
//περίεργοι χαρακτήρες σε αυτά) να μην μπορούν να συγκρουστούν ή να μαντευτούν.
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = crypto.randomBytes(16).toString("hex") + ext;
    cb(null, name);
  },
});

//Απόρριψη οτιδήποτε δεν βρίσκεται στις επιτρεπόμενες λίστες παραπάνω.
const fileFilter = function (req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED.includes(file.mimetype) && ALLOWED_EXT.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Μόνο αρχεία εικόνας επιτρέπονται (jpeg, png, gif, webp)."));
  }
};

//Ένα αρχείο ανά αίτημα, κάτω από το όνομα πεδίου της φόρμας "attachment".
const upload = multer({
  storage: storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: fileFilter,
}).single("attachment");

module.exports = { upload, UPLOAD_DIR };
