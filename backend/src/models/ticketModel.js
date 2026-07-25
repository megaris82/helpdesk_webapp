const { pool } = require("../db");

//Το SELECT που χρησιμοποιείται για τη λίστα/ανάγνωση αιτημάτων. Ενώνει την κατηγορία και τα
//ονόματα χρήστη δημιουργού/αποδέκτη ώστε το API να μπορεί να εμφανίζει αναγνώσιμες ετικέτες αντί για id.
const COLUMNS = `
  SELECT
    t.id,
    t.status,
    t.description,
    t.resolution,
    t.created_at,
    t.updated_at,
    c.name AS category,
    c.priority AS priority,
    creator.username AS created_by_name,
    creator.id       AS created_by_id,
    assignee.username AS assigned_to_name,
    assignee.id       AS assigned_to_id
  FROM tickets t
  LEFT JOIN categories c ON t.category_id = c.id
  LEFT JOIN users creator ON t.created_by = creator.id
  LEFT JOIN users assignee ON t.assigned_to = assignee.id
`;

//Όλα τα αιτήματα, νεότερα πρώτα (χρησιμοποιείται από αντιπροσώπους).
async function findAll() {
  const [rows] = await pool.query(
    COLUMNS + " ORDER BY t.created_at DESC"
  );
  return rows;
}

//Αιτήματα που δημιουργήθηκαν από έναν χρήστη (χρησιμοποιείται από απλούς χρήστες).
async function findMine(createdBy) {
  const [rows] = await pool.query(
    COLUMNS + " WHERE t.created_by = ? ORDER BY t.created_at DESC",
    [createdBy]
  );
  return rows;
}

//Ένα αίτημα βάσει id.
async function findById(id) {
  const [rows] = await pool.query(COLUMNS + " WHERE t.id = ?", [id]);
  return rows[0] || null;
}

//Εισαγωγή νέου αιτήματος. Η κατάσταση προεπιλέγεται σε "open" στη βάση δεδομένων.
async function create({ created_by, category_id, description }) {
  const [result] = await pool.query(
    `INSERT INTO tickets (created_by, category_id, description)
     VALUES (?, ?, ?)`,
    [created_by, category_id, description]
  );
  return result.insertId;
}

async function updateStatus(id, status) {
  await pool.query("UPDATE tickets SET status = ? WHERE id = ?", [status, id]);
}

//Ανάθεση ενός αιτήματος σε έναν τεχνικό, ή δώστε null για να αφαιρεθεί η ανάθεση.
async function assign(id, assigned_to) {
  await pool.query("UPDATE tickets SET assigned_to = ? WHERE id = ?", [
    assigned_to,
    id,
  ]);
}

async function setResolution(id, resolution) {
  await pool.query("UPDATE tickets SET resolution = ? WHERE id = ?", [
    resolution,
    id,
  ]);
}

//Αποθήκευση της διαδρομής ενός ανεβασμένου αρχείου σε ένα αίτημα.
async function addAttachment({ ticket_id, uploaded_by, file_path }) {
  const [result] = await pool.query(
    `INSERT INTO attachments (ticket_id, uploaded_by, file_path)
     VALUES (?, ?, ?)`,
    [ticket_id, uploaded_by, file_path]
  );
  return result.insertId;
}

//Όλες οι γραμμές συνημμένων για τα δοθέντα id αιτημάτων. Χρησιμοποιείται για τη συγχώνευση των διαδρομών αρχείων
//μέσα στα αντικείμενα αιτημάτων στον controller.
async function findAttachmentsByTickets(ids) {
  if (!ids.length) {
    return [];
  }
  const [rows] = await pool.query(
    `SELECT ticket_id, file_path
     FROM attachments
     WHERE ticket_id IN (?)`,
    [ids]
  );
  return rows;
}

//Εύρεση ενός συνημμένου βάσει του αποθηκευμένου ονόματος αρχείου. Επιστρέφει το id του αιτήματος και το
//id του δημιουργού του αιτήματος ώστε το /api/uploads να μπορεί να ελέγχει ποιος επιτρέπεται να το δει.
async function findAttachmentByFilename(filename) {
  const [rows] = await pool.query(
    `SELECT a.ticket_id AS ticket_id, t.created_by AS created_by
     FROM attachments a
     JOIN tickets t ON a.ticket_id = t.id
     WHERE a.file_path = ?`,
    ["/api/uploads/" + filename]
  );
  return rows[0] || null;
}

module.exports = {
  findAll,
  findMine,
  findById,
  create,
  updateStatus,
  assign,
  setResolution,
  addAttachment,
  findAttachmentsByTickets,
  findAttachmentByFilename,
};
