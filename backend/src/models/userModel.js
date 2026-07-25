const { pool } = require("../db");
const bcrypt = require("bcryptjs");

//Εύρεση ενός χρήστη βάσει ονόματος χρήστη (χρησιμοποιείται από τη σύνδεση και για έλεγχο διπλοτύπων).
async function findByUsername(username) {
  const [rows] = await pool.query("SELECT * FROM users WHERE username = ?", [
    username,
  ]);
  return rows[0] || null;
}

//Εύρεση ενός χρήστη βάσει id, χωρίς επιστροφή του hash του κωδικού.
async function findById(id) {
  const [rows] = await pool.query(
    "SELECT id, username, firstName, lastName, email, country, city, address, role, register_status, created_at FROM users WHERE id = ?",
    [id]
  );
  return rows[0] || null;
}

//Δημιουργία νέου χρήστη. Ο κωδικός περνάει από hash με bcrypt πριν την αποθήκευση.
async function create(user) {
  const hashed = await bcrypt.hash(user.password, 10);
  const [result] = await pool.query(
    `INSERT INTO users
       (username, password, firstName, lastName, email, country, city, address, role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.username,
      hashed,
      user.firstName,
      user.lastName,
      user.email,
      user.country,
      user.city,
      user.address,
      user.role,
    ]
  );
  return findById(result.insertId);
}

//Σύγκριση ενός κωδικού απλού κειμένου από τη φόρμα σύνδεσης με το αποθηκευμένο hash.
async function verifyPassword(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

//Λίστα χρηστών, προαιρετικά φιλτραρισμένη βάσει ρόλου και/ή κατάστασης εγγραφής.
async function findAll(filters = {}) {
  const where = [];
  const params = [];
  if (filters.role) {
    where.push("role = ?");
    params.push(filters.role);
  }
  if (filters.register_status) {
    where.push("register_status = ?");
    params.push(filters.register_status);
  }
  const sql =
    "SELECT id, username, firstName, lastName, email, country, city, address, role, register_status, created_at FROM users" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY id ASC";
  const [rows] = await pool.query(sql, params);
  return rows;
}

//Ενημέρωση των επεξεργάσιμων πεδίων ενός χρήστη (στοιχεία προφίλ, ρόλος, κατάσταση εγγραφής).
async function update(id, fields) {
  await pool.query(
    `UPDATE users
        SET firstName = ?, lastName = ?, email = ?, country = ?, city = ?, address = ?, role = ?, register_status = ?
      WHERE id = ?`,
    [
      fields.firstName,
      fields.lastName,
      fields.email,
      fields.country,
      fields.city,
      fields.address,
      fields.role,
      fields.register_status,
      id,
    ]
  );
  return findById(id);
}

//Διαγραφή ενός χρήστη. Επιστρέφει true αν αφαιρέθηκε όντως γραμμή.
async function remove(id) {
  const [result] = await pool.query("DELETE FROM users WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

//Καταμέτρηση του πλήθους των διαχειριστών. Χρησιμοποιείται για να αποτραπεί η αφαίρεση του τελευταίου διαχειριστή.
async function countAdmins() {
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS n FROM users WHERE role = ?",
    ["admin"]
  );
  return rows[0].n;
}

module.exports = {
  findByUsername,
  findById,
  create,
  verifyPassword,
  findAll,
  update,
  remove,
  countAdmins,
};
