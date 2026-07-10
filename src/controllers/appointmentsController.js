const pool = require("../config/db");

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

function getDayName(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return DAY_NAMES[date.getDay()];
}

async function createAppointment(req, res, next) {
  const { patient_id, doctor_id, appointment_date, appointment_time } = req.body;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const patientResult = await client.query(
      "SELECT id FROM patients WHERE id = $1",
      [patient_id]
    );
    if (patientResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Patient not found."
      });
    }

    const doctorResult = await client.query(
      "SELECT * FROM doctors WHERE id = $1",
      [doctor_id]
    );
    if (doctorResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Doctor not found."
      });
    }

    const doctor = doctorResult.rows[0];
    const dayName = getDayName(appointment_date);

    if (!doctor.available_days.includes(dayName)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: `Doctor is not available on ${dayName}. Available days: ${doctor.available_days.join(", ")}`
      });
    }

    if (!doctor.available_time_slots.includes(appointment_time)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: `Time slot "${appointment_time}" is not available. Available slots: ${doctor.available_time_slots.join(", ")}`
      });
    }

    const conflict = await client.query(
      `SELECT id FROM appointments
       WHERE doctor_id = $1 AND appointment_date = $2 AND appointment_time = $3
         AND status != 'cancelled'`,
      [doctor_id, appointment_date, appointment_time]
    );
    if (conflict.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked."
      });
    }

    const result = await client.query(
      `INSERT INTO appointments
         (patient_id, doctor_id, hospital_id, appointment_date, appointment_time, fee)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        patient_id,
        doctor_id,
        doctor.hospital_id,
        appointment_date,
        appointment_time,
        doctor.consultation_fee
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully.",
      data: result.rows[0]
    });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
  }
}

async function getPatientAppointments(req, res, next) {
  const { patientId } = req.params;

  try {
    const patientCheck = await pool.query(
      "SELECT id, name FROM patients WHERE id = $1",
      [patientId]
    );
    if (patientCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Patient not found."
      });
    }

    const result = await pool.query(
      `SELECT
         a.*,
         d.doctor_name,
         d.specialty,
         h.hospital_name,
         h.location
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN hospitals h ON a.hospital_id = h.id
       WHERE a.patient_id = $1
       ORDER BY a.appointment_date DESC, a.appointment_time ASC`,
      [patientId]
    );

    res.json({
      success: true,
      patient: patientCheck.rows[0],
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
}

async function getHospitalAppointments(req, res, next) {
  const { hospitalId } = req.params;

  try {
    const hospitalCheck = await pool.query(
      "SELECT id, hospital_name FROM hospitals WHERE id = $1",
      [hospitalId]
    );
    if (hospitalCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found."
      });
    }

    const result = await pool.query(
      `SELECT
         a.*,
         d.doctor_name,
         d.specialty,
         p.name AS patient_name,
         p.phone_number AS patient_phone,
         p.email AS patient_email
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN patients p ON a.patient_id = p.id
       WHERE a.hospital_id = $1
       ORDER BY a.appointment_date DESC, a.appointment_time ASC`,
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

async function updateStatus(req, res, next) {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const existing = await pool.query(
      "SELECT * FROM appointments WHERE id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    if (existing.rows[0].hospital_id !== req.hospital.id) {
      return res.status(403).json({
        success: false,
        message: "You can only update appointments for your own hospital."
      });
    }

    const result = await pool.query(
      `UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );

    res.json({
      success: true,
      message: `Appointment status updated to "${status}".`,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createAppointment,
  getPatientAppointments,
  getHospitalAppointments,
  updateStatus
};
