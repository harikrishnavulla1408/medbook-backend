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
         p.phone_number AS patient_phone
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