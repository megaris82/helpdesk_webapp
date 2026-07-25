const { pool } = require("../db");

//Όλες οι κατηγορίες, ταξινομημένες βάσει ονόματος.
async function findAll() {
  const [rows] = await pool.query("SELECT * FROM categories ORDER BY name");
  return rows;
}

//Μία κατηγορία βάσει id.
async function findById(id) {
  const [rows] = await pool.query("SELECT * FROM categories WHERE id = ?", [id]);
  return rows[0] || null;
}

//Δημιουργία μιας κατηγορίας.
async function create(category) {
  const [result] = await pool.query(
    "INSERT INTO categories (name, priority) VALUES (?, ?)",
    [category.name, category.priority]
  );
  return findById(result.insertId);
}

//Ενημέρωση του ονόματος και της προτεραιότητας μιας κατηγορίας.
async function update(id, category) {
  await pool.query("UPDATE categories SET name = ?, priority = ? WHERE id = ?", [
    category.name,
    category.priority,
    id,
  ]);
  return findById(id);
}

//Διαγραφή μιας κατηγορίας. Επιστρέφει true αν αφαιρέθηκε γραμμή.
async function remove(id) {
  const [result] = await pool.query("DELETE FROM categories WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, create, update, remove };
