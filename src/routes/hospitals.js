const express = require("express");
const pool = require("../config/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, hospital_name FROM hospitals ORDER BY hospital_name ASC"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;