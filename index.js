// ================== 1. IMPORT LIBRARY ==================
require("dotenv").config(); // <--- WAJIB ADA DI BARIS PERTAMA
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

// [PENTING] SERVING STATIC FILES
app.use(express.static(path.join(__dirname, "dist")));

// ================== 4. KONEKSI MONGODB (CLOUD/ATLAS) ==================
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error("❌ FATAL ERROR: Variabel MONGO_URI tidak ditemukan di .env");
  process.exit(1);
}

mongoose
  .connect(mongoURI)
  .then(() => {
    console.log("✅ Berhasil terhubung ke MongoDB Atlas (Cloud)");
    console.log("--------------------------------------------------");
  })
  .catch((err) => {
    console.error("❌ Gagal konek ke MongoDB Atlas:");
    console.error(err);
  });

// ================== 5. API ROUTES ==================

// --- A. POST: Menerima Data dari ESP32 ---
app.post("/api/sensor", async (req, res) => {
  try {
    const { ntu, suhu, ph } = req.body;

    // Validasi data sederhana
    if (ntu === undefined || suhu === undefined || ph === undefined) {
      return res.status(400).json({ message: "Data sensor tidak lengkap" });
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
    console.error("Error saving data:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// --- B. GET: Frontend Mengambil Data Terbaru ---
app.get("/api/sensor", async (req, res) => {
  try {
    // ============================================================
    // 🔥 HEADER ANTI-CACHE (WAJIB UTK VERCEL) 🔥
    // Memaksa server untuk tidak menyimpan data lama
    // ============================================================
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    // ============================================================

    const dataTerbaru = await Sensor.findOne().sort({ waktu: -1 });

    if (!dataTerbaru) {
      return res.json({
        ntu: 0,
        suhu: 0,
        ph: 0,
        kategori: "Percobaan Cloud",
        status: "Data Dummy (DB Cloud Kosong)",
      });
    }

    res.json(dataTerbaru);
  } catch (error) {
    res.status(500).json({ message: "Error mengambil data", error: error.message });
  }
});

// ================== 6. HANDLE VUE ROUTER (SPA) ==================
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

// ================== 7. JALANKAN SERVER ==================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server berjalan di port ${PORT}`);
});

// PENTING UTK VERCEL SERVERLESS FUNCTION
module.exports = app;