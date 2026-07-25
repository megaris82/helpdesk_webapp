const { pool } = require("../db");

//Όλες οι ανακοινώσεις, νεότερες πρώτα, με το όνομα χρήστη του συγγραφέα ενωμένο.
async function findAll() {
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.body, a.created_at, u.username AS created_by
     FROM announcements a
     LEFT JOIN users u ON a.created_by = u.id
     ORDER BY a.created_at DESC`
  );
  return rows;
}

//Μία ανακοίνωση βάσει id.
async function findById(id) {
  const [rows] = await pool.query("SELECT * FROM announcements WHERE id = ?", [id]);
  return rows[0] || null;
}

//Δημιουργία μιας ανακοίνωσης. Το created_by είναι το id χρήστη του διαχειριστή.
async function create(announcement) {
  const [result] = await pool.query(
    "INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)",
    [announcement.title, announcement.body, announcement.created_by]
  );
  return findById(result.insertId);
}

//Ενημέρωση του τίτλου και του σώματος μιας ανακοίνωσης.
async function update(id, announcement) {
  await pool.query("UPDATE announcements SET title = ?, body = ? WHERE id = ?", [
    announcement.title,
    announcement.body,
    id,
  ]);
  return findById(id);
}

//Διαγραφή μιας ανακοίνωσης. Επιστρέφει true αν αφαιρέθηκε γραμμή.
async function remove(id) {
  const [result] = await pool.query("DELETE FROM announcements WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, create, update, remove };
