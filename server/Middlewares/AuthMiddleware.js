const jwt = require("jsonwebtoken");
const User = require("../Models/UserModel");

module.exports.userVerification = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ status: false, message: "Not authenticated." });
    const payload = jwt.verify(token, process.env.TOKEN_KEY);
    const user = await User.findById(payload.id).select("username email");
    if (!user) return res.status(401).json({ status: false, message: "User no longer exists." });
    req.user = user;
    next();
  } catch (_error) {
    return res.status(401).json({ status: false, message: "Invalid or expired session." });
  }
};
