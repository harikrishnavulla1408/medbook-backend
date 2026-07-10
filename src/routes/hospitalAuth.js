const express = require("express");
const { validate } = require("../middleware/validate");
const {
  hospitalSignupRules,
  hospitalLoginRules
} = require("../validators");
const { signup, login } = require("../controllers/hospitalAuthController");

const router = express.Router();

router.post("/signup", hospitalSignupRules, validate, signup);
router.post("/login", hospitalLoginRules, validate, login);

module.exports = router;
