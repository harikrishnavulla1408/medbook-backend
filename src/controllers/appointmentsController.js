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

// Normalizes any day format ("Mon", "monday", "WED", "Wednesday") to a 3-letter lowercase code
function normalizeDay(day) {
  return String(day).trim().slice(0, 3).toLowerCase();
}

function isDoctorAvailableOnDay(availableDays, dayName) {
  const target = normalizeDay(dayName);
  return (availableDays || []).some((d) => normalizeDay(d) === target);
}

async function createAppointment(req, res, next) {
  const {
    patient_name,
    patient_phone,
    doctor_id,
    appointment_date,
    appointment_time
  } = req.body;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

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

    if (!isDoctorAvailableOnDay(doctor.available_days, dayName)) {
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

    // Find existing patient by phone number, or create a new one
    let patientResult = await client.query(
      "SELECT * FROM patients WHERE phone_number = $1",
      [patient_phone]
    );

    let patient;
    if (patientResult.rows.length > 0) {
      patient = patientResult.rows[0];
      if (patient.name !== patient_name) {
        const updated = await client.query(
          "UPDATE patients SET name = $1 WHERE id = $2 RETURNING *",
          [patient_name, patient.id]
        );
        patient = updated.rows[0];
      }
    } else {
      const newPatient = await client.query(
        "INSERT INTO patients (name, phone_number) VALUES ($1, $2) RETURNING *",
        [patient_name, patient_phone]
      );
      patient = newPatient.rows[0];
    }

    const result = await client.query(
      `INSERT INTO appointments
         (patient_id, doctor_id, hospital_id, appointment_date, appointment_time, fee)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        patient.id,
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
      data: { ...result.rows[0], patient_name: patient.name, patient_phone: patient.phone_number }
    });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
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
         d.specialty
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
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
  getHospitalAppointments,
  updateStatus
};