const jwt = require("jsonwebtoken");

module.exports.createSecretToken = (id) => jwt.sign(
  { id },
  process.env.TOKEN_KEY,
  { expiresIn: "1d" }
);
