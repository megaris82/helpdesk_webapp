const { verifyToken } = require("../utils/jwt");

//Διαβάζει την κεφαλίδα "Authorization: Bearer <token>", ελέγχει το token, και
//βάζει τον αποκωδικοποιημένο χρήστη (id, username, role) στο req.user για τους επόμενους handlers.
function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or invalid token" });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

//Επιστρέφει ένα middleware που αφήνει να περάσουν μόνο οι δοσμένοι ρόλοι.
//Παράδειγμα: authorize("admin") ή authorize("technician", "admin").
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthenticated" });
    }
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
