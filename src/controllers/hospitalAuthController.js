const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const { signToken } = require("../middleware/auth");

async function signup(req, res, next) {
  const { hospital_name, email, password, phone_number, location } = req.body;

  try {
    const existing = await pool.query(
      "SELECT id FROM hospitals WHERE email = $1",
      [email.toLowerCase()]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "A hospital with this email already exists."
      });
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO hospitals (hospital_name, email, password, phone_number, location)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, hospital_name, email, phone_number, location, created_at`,
      [hospital_name, email.toLowerCase(), hashed, phone_number, location]
    );

    const hospital = result.rows[0];
    const token = signToken({
      role: "hospital",
      id: hospital.id,
      email: hospital.email
    });

    res.status(201).json({
      success: true,
      message: "Hospital registered successfully.",
      data: { hospital, token }
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM hospitals WHERE email = $1",
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const hospital = result.rows[0];
    const match = await bcrypt.compare(password, hospital.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = signToken({
      role: "hospital",
      id: hospital.id,
      email: hospital.email
    });

    const { password: _, ...safeHospital } = hospital;

    res.json({
      success: true,
      message: "Login successful.",
      data: { hospital: safeHospital, token }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login };
