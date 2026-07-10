const pool = require("../config/db");
const { signToken } = require("../middleware/auth");

async function signup(req, res, next) {
  const { name, phone_number, email } = req.body;

  try {
    const existing = await pool.query(
      "SELECT id FROM patients WHERE phone_number = $1",
      [phone_number]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "A patient with this phone number already exists."
      });
    }

    const result = await pool.query(
      `INSERT INTO patients (name, phone_number, email)
       VALUES ($1, $2, $3)
       RETURNING id, name, phone_number, email, created_at`,
      [name, phone_number, email || null]
    );

    const patient = result.rows[0];
    const token = signToken({
      role: "patient",
      id: patient.id,
      phone_number: patient.phone_number
    });

    res.status(201).json({
      success: true,
      message: "Patient registered successfully.",
      data: { patient, token }
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  const { phone_number } = req.body;

  try {
    const result = await pool.query(
      "SELECT id, name, phone_number, email, created_at FROM patients WHERE phone_number = $1",
      [phone_number]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No patient found with this phone number. Please sign up first."
      });
    }

    const patient = result.rows[0];
    const token = signToken({
      role: "patient",
      id: patient.id,
      phone_number: patient.phone_number
    });

    res.json({
      success: true,
      message: "Login successful.",
      data: { patient, token }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login };
