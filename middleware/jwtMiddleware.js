//middleware/jwtMiddleware.js


const jwt = require("jsonwebtoken");
const { StatusCodes } = require("http-status-codes");
const prisma = require("../db/prisma");

const send401 = (res) => {
  return res
    .status(StatusCodes.UNAUTHORIZED)
    .json({ message: "No user is authenticated." });
};

module.exports = async (req, res, next) => {
  const token = req?.cookies?.jwt;

  if (!token) {
    return send401(res);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!Number.isInteger(decoded.id)) {
      return send401(res);
    }

    // Verify that the user still exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        role: true
      }
    });

    if (!user) {
      return send401(res);
    }

    // Attach authenticated user to request
    req.user = {
      id: user.id,
      role: user.role
    };

    // CSRF protection for state-changing requests
    if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
      const csrfHeader = req.get("X-CSRF-TOKEN");

      if (
        typeof decoded.csrfToken !== "string" ||
        typeof csrfHeader !== "string" ||
        csrfHeader !== decoded.csrfToken
      ) {
        return res.status(StatusCodes.FORBIDDEN).json({
          message: "Invalid CSRF token."
        });
      }
    }

    return next();

  } catch (err) {
    if (
      err.name === "JsonWebTokenError" ||
      err.name === "TokenExpiredError"
    ) {
      return send401(res);
    }

    return next(err);
  }
};
