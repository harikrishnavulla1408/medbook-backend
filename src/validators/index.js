const { body, param, query } = require("express-validator");

const VALID_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const VALID_STATUSES = ["confirmed", "completed", "cancelled"];

const hospitalSignupRules = [
  body("hospital_name").trim().notEmpty().withMessage("Hospital name is required."),
  body("email").trim().isEmail().withMessage("A valid email is required."),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters."),
  body("phone_number")
    .trim()
    .matches(/^[\d+\-\s()]{7,20}$/)
    .withMessage("A valid phone number is required."),
  body("location").trim().notEmpty().withMessage("Location (city) is required.")
];

const hospitalLoginRules = [
  body("email").trim().isEmail().withMessage("A valid email is required."),
  body("password").notEmpty().withMessage("Password is required.")
];

const patientSignupRules = [
  body("name").trim().notEmpty().withMessage("Patient name is required."),
  body("phone_number")
    .trim()
    .matches(/^[\d+\-\s()]{7,20}$/)
    .withMessage("A valid phone number is required."),
  body("email")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Email must be valid if provided.")
];

const patientLoginRules = [
  body("phone_number")
    .trim()
    .matches(/^[\d+\-\s()]{7,20}$/)
    .withMessage("A valid phone number is required.")
];

const createDoctorRules = [
  body("doctor_name").trim().notEmpty().withMessage("Doctor name is required."),
  body("specialty").trim().notEmpty().withMessage("Specialty is required."),
  body("consultation_fee")
    .isFloat({ min: 0 })
    .withMessage("Consultation fee must be a non-negative number."),
  body("available_days")
    .isArray({ min: 1 })
    .withMessage("At least one available day is required."),
  body("available_days.*")
    .isIn(VALID_DAYS)
    .withMessage(`Each day must be one of: ${VALID_DAYS.join(", ")}`),
  body("available_time_slots")
    .isArray({ min: 1 })
    .withMessage("At least one time slot is required."),
  body("available_time_slots.*")
    .trim()
    .notEmpty()
    .withMessage("Time slots cannot be empty.")
];

const searchDoctorsRules = [
  query("location").trim().notEmpty().withMessage("Location query param is required."),
  query("specialty").trim().notEmpty().withMessage("Specialty query param is required.")
];

const hospitalIdParamRules = [
  param("hospitalId").isInt({ min: 1 }).withMessage("Invalid hospital ID.")
];

const createAppointmentRules = [
  body("patient_id").isInt({ min: 1 }).withMessage("Valid patient_id is required."),
  body("doctor_id").isInt({ min: 1 }).withMessage("Valid doctor_id is required."),
  body("appointment_date")
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage("appointment_date must be YYYY-MM-DD."),
  body("appointment_time")
    .trim()
    .notEmpty()
    .withMessage("appointment_time is required.")
];

const patientIdParamRules = [
  param("patientId").isInt({ min: 1 }).withMessage("Invalid patient ID.")
];

const appointmentIdParamRules = [
  param("id").isInt({ min: 1 }).withMessage("Invalid appointment ID.")
];

const updateStatusRules = [
  body("status")
    .isIn(VALID_STATUSES)
    .withMessage(`Status must be one of: ${VALID_STATUSES.join(", ")}`)
];

module.exports = {
  hospitalSignupRules,
  hospitalLoginRules,
  patientSignupRules,
  patientLoginRules,
  createDoctorRules,
  searchDoctorsRules,
  hospitalIdParamRules,
  createAppointmentRules,
  patientIdParamRules,
  appointmentIdParamRules,
  updateStatusRules
};
