const pool = require("../config/db");

async function createDoctor(req, res, next) {
  const {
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
        req.hospital.id,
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

async function searchDoctors(req, res, next) {
  const { location, specialty } = req.query;

  try {
    const result = await pool.query(
      `SELECT
         d.id,
         d.hospital_id,
         d.doctor_name,
         d.specialty,
         d.consultation_fee,
         d.available_days,
         d.available_time_slots,
         h.hospital_name,
         h.location,
         h.phone_number AS hospital_phone
       FROM doctors d
       JOIN hospitals h ON d.hospital_id = h.id
      WHERE LOWER(h.location) = LOWER($1)
         AND LOWER(d.specialty) LIKE LOWER($2)
       ORDER BY d.doctor_name ASC`,
      [location, `%${specialty}%`]
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

async function getDoctorsByHospital(req, res, next) {
  const { hospitalId } = req.params;

  try {
    const hospitalCheck = await pool.query(
      "SELECT id, hospital_name, location FROM hospitals WHERE id = $1",
      [hospitalId]
    );
    if (hospitalCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found."
      });
    }

    const result = await pool.query(
      `SELECT * FROM doctors WHERE hospital_id = $1 ORDER BY doctor_name ASC`,
      [hospitalId]
    );

    res.json({
      success: true,
      hospital: hospitalCheck.rows[0],
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createDoctor, searchDoctors, getDoctorsByHospital };
