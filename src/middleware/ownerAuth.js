function authenticateOwner(req, res, next) {
  const { owner_password } = req.body;

  if (!owner_password || owner_password !== process.env.OWNER_PASSWORD) {
    return res.status(401).json({
      success: false,
      message: "Incorrect password."
    });
  }

  next();
}

module.exports = { authenticateOwner };




