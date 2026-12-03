
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.MYSQLHOST,
  port: Number(process.env.MYSQLPORT || 3306),
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  waitForConnections: true,
  connectionLimit: 10
});

// Buat tabel ucapan otomatis
async function initDatabase() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS ucapan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      pesan TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// Tes API
app.get("/", (req, res) => {
  res.json({ status: "online", message: "API Undangan aktif!" });
});

// Ambil riwayat ucapan
app.get("/api/ucapan", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, nama, pesan, created_at FROM ucapan ORDER BY id DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengambil ucapan" });
  }
});

// Simpan ucapan baru
app.post("/api/ucapan", async (req, res) => {
  try {
    const nama = String(req.body.nama || "").trim();
    const pesan = String(req.body.pesan || "").trim();

    if (!nama || !pesan) {
      return res.status(400).json({
        message: "Nama dan ucapan wajib diisi"
      });
    }

    if (nama.length > 100 || pesan.length > 2000) {
      return res.status(400).json({
        message: "Nama atau ucapan terlalu panjang"
      });
    }

    const [result] = await db.query(
      "INSERT INTO ucapan (nama, pesan) VALUES (?, ?)",
      [nama, pesan]
    );

    res.status(201).json({
      message: "Ucapan berhasil disimpan",
      id: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal menyimpan ucapan" });
  }
});

const PORT = process.env.PORT || 3000;

initDatabase()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`API berjalan di port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database gagal terhubung:", error);
    process.exit(1);
  });
