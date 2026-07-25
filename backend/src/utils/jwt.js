require("dotenv").config();
const jwt = require("jsonwebtoken");

//Secret που χρησιμοποιείται για υπογραφή/επαλήθευση των tokens. Προέρχεται από το .env.
const JWT_SECRET = process.env.JWT_KEY;
//Πόσο καιρό παραμένει έγκυρο ένα token login.
const JWT_EXPIRES_IN = "12h";

//Δημιουργεί ένα υπογεγραμμένο JWT για το δοθέν payload χρήστη (id, username, role).
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

//Ελέγχει ότι ένα token είναι έγκυρο και επιστρέφει το payload του. Πετά σφάλμα αν έχει
//λήξει ή παραβιαστεί.
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signToken, verifyToken, JWT_EXPIRES_IN };
