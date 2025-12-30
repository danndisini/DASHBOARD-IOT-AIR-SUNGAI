// ================== 1. IMPORT LIBRARY ==================
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// Import Model Database
const Sensor = require("./models/Sensor");

// ================== 2. INIT APLIKASI ==================
const app = express();
const PORT = process.env.PORT || 3000; 

// ================== 3. MIDDLEWARE ==================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "dist")));

// ================== 4. KONEKSI MONGODB ==================
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error("❌ FATAL ERROR: Variabel MONGO_URI tidak ditemukan");
  process.exit(1);
}

mongoose.connect(mongoURI)
  .then(() => console.log("✅ Berhasil terhubung ke MongoDB Atlas"))
  .catch((err) => console.error("❌ Gagal konek ke MongoDB:", err));

// ================== 5. API ROUTES ==================

// --- A. POST: Menerima Data ---
app.post("/api/sensor", async (req, res) => {
  try {
    const { ntu, suhu, ph } = req.body;
    
    // Validasi data
    if (ntu === undefined || suhu === undefined || ph === undefined) {
      return res.status(400).json({ message: "Data tidak lengkap" });
    }

    let kategori = "Aman";
    let status = "Normal";

    if (ph < 6 || ph > 8 || ntu > 25) {
      kategori = "Tercemar";
      status = "Waspada";
    }

    const dataBaru = new Sensor({
      ntu: Number(ntu),
      suhu: Number(suhu),
      ph: Number(ph),
      kategori: req.body.kategori || kategori,
      status: req.body.status || status,
    });

    await dataBaru.save();
    console.log("📥 Data masuk:", req.body);
    res.status(201).json({ message: "Data tersimpan", data: dataBaru });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// --- B. GET: Mengambil Data TERBARU ---
app.get("/api/sensor", async (req, res) => {
  try {
    // 🔥 ANTI-CACHE HEADER (WAJIB) 🔥
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    // 👇 PERBAIKAN DISINI: Ganti 'waktu' jadi 'createdAt' 👇
    const dataTerbaru = await Sensor.findOne().sort({ createdAt: -1 });

    if (!dataTerbaru) {
      return res.json({
        ntu: 0, suhu: 0, ph: 0,
        kategori: "Menunggu Data...", status: "Kosong"
      });
    }

    res.json(dataTerbaru);
  } catch (error) {
    res.status(500).json({ message: "Error ambil data", error: error.message });
  }
});

// ================== 6. ROUTER SPA ==================
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

// ================== 7. START SERVER ==================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server berjalan di port ${PORT}`);
});

module.exports = app;