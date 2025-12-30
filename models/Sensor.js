const mongoose = require("mongoose")

const SensorSchema = new mongoose.Schema({
  ntu: Number,
  suhu: Number,
  ph: Number,
  kategori: String,
  status: String
}, { timestamps: true })

module.exports = mongoose.model("Sensor", SensorSchema)
