const express = require("express");
const path = require("path");
const fs = require("fs");

//Φάκελος όπου αποθηκεύονται τα μεταφορτωμένα συνημμένα στον δίσκο.
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
//Δημιουργία κατά την εκκίνηση ώστε το multer να μην αποτύχει στην πρώτη μεταφόρτωση.
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const authRoutes = require("./routes/authRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const userRoutes = require("./routes/userRoutes");
const { authenticate } = require("./middleware/auth");
const { findAttachmentByFilename } = require("./models/ticketModel");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
//Παροχή των στατικών αρχείων του frontend (HTML/CSS/JS) από τον φάκελο /frontend.
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

//Παροχή αρχείων συνημμένων πίσω από login ώστε ένας χρήστης να μην μπορεί απλά να μαντέψει ένα URL.
//Οι αντιπρόσωποι μπορούν να δουν οποιοδήποτε συνημμένο· οι απλοί χρήστες μόνο τα αρχεία των δικών τους αιτημάτων.
app.get("/api/uploads/:filename", authenticate, async (req, res, next) => {
  try {
    //Το path.basename αφαιρεί τυχόν "../" κ.λπ. ώστε κανείς να μην μπορεί να διαβάσει αρχεία εκτός UPLOAD_DIR.
    const filename = path.basename(req.params.filename);
    const attachment = await findAttachmentByFilename(filename);
    if (!attachment) {
      return res.status(404).json({ error: "Not found" });
    }

    const isAgent = req.user.role === "admin" || req.user.role === "technician";
    //Το attachment.created_by είναι το id χρήστη του δημιουργού του αιτήματος, οπότε συγκρίνε με το req.user.id.
    if (!isAgent && attachment.created_by !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const filePath = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

//Όλα τα API routers βρίσκονται κάτω από το /api.
app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/users", userRoutes);

//Οτιδήποτε δεν ταίριαξε σε κάποιο route παραπάνω είναι 404.
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

//Χειριστής σφαλμάτων τελευταίου σταδίου: καταγράφει το πραγματικό σφάλμα αλλά επιστρέφει ένα γενικό μήνυμα
//ώστε ο πελάτης να μην δει ποτέ ένα internal stack trace.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
