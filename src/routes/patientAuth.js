const express = require("express");
const { validate } = require("../middleware/validate");
const {
  patientSignupRules,
  patientLoginRules
} = require("../validators");
const { signup, login } = require("../controllers/patientAuthController");

const router = express.Router();

router.post("/signup", patientSignupRules, validate, signup);
router.post("/login", patientLoginRules, validate, login);

module.exports = router;
