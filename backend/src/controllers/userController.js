const { findAll, findById, update, remove, countAdmins } = require("../models/userModel");
const { ROLES, REGISTER_STATUSES } = require("../utils/constants");
const { EMAIL_REGEX } = require("../utils/validation");

//GET /api/users — προβολή χρηστών, προαιρετικά φιλτραρισμένων κατά ?role και/ή ?register_status.
async function list(req, res, next) {
  try {
    const filters = {};
    if (req.query.role) {
      if (!ROLES.includes(req.query.role)) {
        return res.status(400).json({ error: "Invalid role filter" });
      }
      filters.role = req.query.role;
    }
    if (req.query.register_status) {
      if (!REGISTER_STATUSES.includes(req.query.register_status)) {
        return res.status(400).json({ error: "Invalid register_status filter" });
      }
      filters.register_status = req.query.register_status;
    }
    const users = await findAll(filters);
    return res.json({ users });
  } catch (err) {
    next(err);
  }
}

//PUT /api/users/:id — ενημέρωση του προφίλ, του ρόλου, και της κατάστασης εγγραφής ενός χρήστη.
//Οι διαχειριστές το χρησιμοποιούν επίσης για να εγκρίνουν ή να απορρίπτουν εκκρεμείς εγγραφές.
async function updateUser(req, res, next) {
  try {
    const existing = await findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "User not found" });
    }

    const errors = [];
    //Αν ένα πεδίο δεν αποσταλεί, διατήρησε την τρέχουσα τιμή.
    const role = req.body.role || existing.role;
    const register_status = req.body.register_status || existing.register_status;

    //Ένας διαχειριστής δεν μπορεί να υποβιβάσει τον εαυτό του (θα τον άφηνε ανίκανο να διαχειριστεί τα πράγματα).
    if (Number(req.params.id) === req.user.id && role !== "admin") {
      return res.status(400).json({ error: "You cannot remove your own admin role" });
    }
//Ένας διαχειριστής δεν μπορεί να ορίσει τη δική του κατάσταση σε pending/denied, γιατί τότε δεν
//θα μπορούσε να συνδεθεί ξανά για να το διορθώσει.
    if (
      Number(req.params.id) === req.user.id &&
      register_status !== "accepted"
    ) {
      return res.status(400).json({ error: "You cannot disable your own account" });
    }
    //Μην αφήνεις τον τελευταίο διαχειριστή να υποβιβαστεί, αλλιώς κανείς δεν μπορεί να διαχειρίζεται το σύστημα.
    if (existing.role === "admin" && role !== "admin" && (await countAdmins()) <= 1) {
      return res.status(400).json({ error: "Cannot demote the last administrator" });
    }

    if (!ROLES.includes(role)) {
      errors.push("role must be one of user, technician, admin");
    }
    if (!REGISTER_STATUSES.includes(register_status)) {
      errors.push("register_status must be one of pending, denied, accepted");
    }

    //Διατήρησε την υπάρχουσα τιμή όταν ένα πεδίο παραλείπεται από το σώμα του request.
    const firstName = req.body.firstName !== undefined ? req.body.firstName : existing.firstName;
    const lastName = req.body.lastName !== undefined ? req.body.lastName : existing.lastName;
    const address = req.body.address !== undefined ? req.body.address : existing.address;
    const country = req.body.country !== undefined ? req.body.country : existing.country;
    const city = req.body.city !== undefined ? req.body.city : existing.city;
    const email = req.body.email !== undefined ? req.body.email : existing.email;

    if (email && !EMAIL_REGEX.test(email)) {
      errors.push("email must be a valid address");
    }

    if (errors.length) {
      return res.status(400).json({ error: "Validation failed", details: errors });
    }

    const user = await update(req.params.id, {
      firstName,
      lastName,
      email,
      country,
      city,
      address,
      role,
      register_status,
    });
    return res.json({ user });
  } catch (err) {
    next(err);
  }
}

//DELETE /api/users/:id — αφαίρεση ενός χρήστη. Ένας διαχειριστής δεν μπορεί να διαγράψει τον εαυτό του ή
//τον τελευταίο εναπομείναντα διαχειριστή.
async function deleteUser(req, res, next) {
  try {
    const existing = await findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "User not found" });
    }
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: "You cannot delete your own account" });
    }
    if (existing.role === "admin" && (await countAdmins()) <= 1) {
      return res.status(400).json({ error: "Cannot delete the last administrator" });
    }
    const ok = await remove(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.json({ message: "User deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, updateUser, deleteUser };
