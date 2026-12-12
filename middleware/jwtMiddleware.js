//middleware/jwtMiddleware.js

const jwt = require("jsonwebtoken");
const { StatusCodes } = require("http-status-codes");
const prisma = require("../db/prisma");

const send401 = (res) => {
  res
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

    // Check the current user and role in the database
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

    req.user = {
      id: user.id,
      role: user.role
    };

    // this is where the id is kept for subsequent use in access control.  We
    // don't use global.user_id any more!  
    if (["POST", "PATCH", "PUT", "DELETE", "CONNECT"].includes(req.method)) {
      // for these operations we have to check for cross site request forgery
      if (req.get("X-CSRF-TOKEN") != decoded.csrfToken) {
        return send401(res);
      }
    }
    next(); // if the token is good
  } catch (err) {
    if (err.name === "JsonWebTokenError" ||
      err.name === "TokenExpiredError") {
      return send401(res);
    }

    return next(err);
  }
};
