const express = require("express");
const { validate } = require("../middleware/validate");
const { authenticateHospital } = require("../middleware/auth");
const {
  createAppointmentRules,
  patientIdParamRules,
  hospitalIdParamRules,
  appointmentIdParamRules,
  updateStatusRules
} = require("../validators");
const {
  createAppointment,
  getPatientAppointments,
  getHospitalAppointments,
  updateStatus
} = require("../controllers/appointmentsController");

const router = express.Router();

router.post("/", createAppointmentRules, validate, createAppointment);
router.get(
  "/patient/:patientId",
  patientIdParamRules,
  validate,
  getPatientAppointments
);
router.get(
  "/hospital/:hospitalId",
  hospitalIdParamRules,
  validate,
  getHospitalAppointments
);
router.patch(
  "/:id/status",
  authenticateHospital,
  appointmentIdParamRules,
  updateStatusRules,
  validate,
  updateStatus
);

module.exports = router;
