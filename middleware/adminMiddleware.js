const { StatusCodes } = require("http-status-codes");

module.exports = (req, res, next) => {
  if (!req.user) {
    return res.status(StatusCodes.UNAUTHORIZED).json({
      message: "Authentication required."
    });
  }

  if (req.user.role !== "ADMIN") {
    return res.status(StatusCodes.FORBIDDEN).json({
      message: "Access denied. Admin privileges required."
    });
  }

  next();
};
