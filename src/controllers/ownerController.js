const bcrypt = require("bcryptjs");
const pool = require("../config/db");

async function verifyOwnerPassword(req, res) {
  res.json({ success: true, message: "Password correct." });
}

async function addHospitalAsOwner(req, res, next) {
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

    res.status(201).json({
      success: true,
      message: "Hospital added successfully.",
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

async function addDoctorAsOwner(req, res, next) {
  const {
    hospital_id,
    doctor_name,
    specialty,
    consultation_fee,
    available_days,
    available_time_slots
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO doctors
         (hospital_id, doctor_name, specialty, consultation_fee, available_days, available_time_slots)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        hospital_id,
        doctor_name,
        specialty,
        consultation_fee,
        available_days,
        available_time_slots
      ]
    );

    res.status(201).json({
      success: true,
      message: "Doctor added successfully.",
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { verifyOwnerPassword, addHospitalAsOwner, addDoctorAsOwner };