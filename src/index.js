require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const hospitalAuthRoutes = require("./routes/hospitalAuth");
const patientAuthRoutes = require("./routes/patientAuth");
const doctorsRoutes = require("./routes/doctors");
const appointmentsRoutes = require("./routes/appointments");
const ownerRoutes = require("./routes/owner");
const hospitalsRoutes = require("./routes/hospitals");

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5500"
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MedBook API is running.",
    version: "1.0.0"
  });
});

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ success: true, message: "Database connected." });
  } catch {
    res.status(503).json({ success: false, message: "Database unavailable." });
  }
});

app.use("/api/hospital", hospitalAuthRoutes);
app.use("/api/patient", patientAuthRoutes);
app.use("/api/doctors", doctorsRoutes);
app.use("/api/appointments", appointmentsRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/hospitals", hospitalsRoutes);

app.use(notFound);
app.use(errorHandler);

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is not set.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("FATAL: DATABASE_URL environment variable is not set.");
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`MedBook API listening on port ${PORT}`);
});

module.exports = app;
