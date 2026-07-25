//Φορτώνει το αρχείο .env ώστε τα διαπιστευτήρια της DB και το JWT secret να είναι διαθέσιμα.
require("dotenv").config();

const mysql = require("mysql2/promise");

//Ένα κοινόχρηστο pool κρατάει μερικές συνδέσεις DB ανοιχτές και τις επαναχρησιμοποιεί, κάτι που είναι
//πιο γρήγορο από το να ανοίγει μια νέα σύνδεση για κάθε ερώτημα.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
//Επιστροφή ημερομηνιών ως strings αντί για JS Date objects, ώστε η τιμή που αποθηκεύει η DB
//(σε ώρα Europe/Athens) να περνάει αμετάβλητη.
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = { pool };
