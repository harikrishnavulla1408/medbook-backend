const express = require("express");
const { validate } = require("../middleware/validate");
const { authenticateHospital } = require("../middleware/auth");
const {
  createDoctorRules,
  searchDoctorsRules,
  hospitalIdParamRules
} = require("../validators");
const {
  createDoctor,
  searchDoctors,
  getDoctorsByHospital
} = require("../controllers/doctorsController");

const router = express.Router();

router.post("/", authenticateHospital, createDoctorRules, validate, createDoctor);
router.get("/", searchDoctorsRules, validate, searchDoctors);
router.get("/:hospitalId", hospitalIdParamRules, validate, getDoctorsByHospital);

module.exports = router;
