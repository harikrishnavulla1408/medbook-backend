const express = require("express");
const { authenticateOwner } = require("../middleware/ownerAuth");
const {
  verifyOwnerPassword,
  addHospitalAsOwner,
  addDoctorAsOwner
} = require("../controllers/ownerController");

const router = express.Router();

router.post("/verify", authenticateOwner, verifyOwnerPassword);
router.post("/add-hospital", authenticateOwner, addHospitalAsOwner);
router.post("/add-doctor", authenticateOwner, addDoctorAsOwner);

module.exports = router;