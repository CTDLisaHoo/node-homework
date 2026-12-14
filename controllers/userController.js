//controllers/userController.js

const { userSchema } = require("../validation/userSchema");
const crypto = require("crypto");
const util = require("util");
const prisma = require("../db/prisma");
const { randomUUID } = require("crypto");
const jwt = require("jsonwebtoken");
const { StatusCodes } = require("http-status-codes");
const { OAuth2Client } = require("google-auth-library");

const scrypt = util.promisify(crypto.scrypt);

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "postmessage"
);

const cookieFlags = (req) => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "None" : "Lax",
  };
};

const setJwtCookie = (req, res, user) => {
  // Sign JWT
  const payload = { id: user.id, role: user.role, csrfToken: randomUUID() };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" }); // 1 hour expiration
  // Set cookie.  Note that the cookie flags have to be different in production and in test.
  res.cookie("jwt", token, { ...cookieFlags(req), maxAge: 3600000 }); // 1 hour expiration
  return payload.csrfToken; // this is needed in the body returned by logon() or register()
};

const hashPassword = async (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
};

const comparePassword = async (inputPassword, storedHash) => {
  if (typeof storedHash !== "string") {
    return false;
  }

  const [salt, key] = storedHash.split(":");

  if (!salt || !key || !/^[a-f0-9]{128}$/i.test(key)) {
    return false;
  }

  const keyBuffer = Buffer.from(key, "hex");
  const derivedKey = await scrypt(inputPassword, salt, 64);
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
};

const register = async (req, res, next) => {
  if (!req.body) req.body = {};

  let isPerson = false;

  // 1. Development bypass for Swagger/Postman
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.RECAPTCHA_BYPASS &&
    req.get("X-Recaptcha-Test") === process.env.RECAPTCHA_BYPASS
  ) {
    isPerson = true;
  }

  // 2. Google reCAPTCHA for frontend
  else if (req.body.recaptchaToken) {
    const token = req.body.recaptchaToken;

    const params = new URLSearchParams();
    params.append("secret", process.env.RECAPTCHA_SECRET);
    params.append("response", token);
    params.append("remoteip", req.ip);

    const response = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        body: params.toString(),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    const data = await response.json();

    //Test
    console.log("reCAPTCHA DEBUG:", {
      success: data.success,
      errorCodes: data["error-codes"],
      hostname: data.hostname,
      secretExists: !!process.env.RECAPTCHA_SECRET,
      tokenReceived: !!req.body.recaptchaToken,
      environment: process.env.NODE_ENV
    });

    console.log("reCAPTCHA verification:", {
      success: data.success,
      errorCodes: data["error-codes"],
      hostname: data.hostname
    });

    if (data.success === true) {
      isPerson = true;
    }
  }
  console.log("IS PERSON:", isPerson); //test

  // 3. Reject failed verification
  if (!isPerson) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      message: "Bot verification failed. Please complete the reCAPTCHA."
    });
  }

  // 4. Remove token before Joi validation
  delete req.body.recaptchaToken;

  const { error, value } = userSchema.validate(req.body, { abortEarly: false });
  console.log("VALIDATION ERROR:", error?.details); //test

  if (error) {
    return res.status(400).json({
      message: "Validation failed",
      details: error.details,
    });
  }

  value.hashedPassword = await hashPassword(value.password);

  delete value.password;

  const { name, hashedPassword } = value;
  const email = value.email.toLowerCase().trim();

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Create user account (similar to Assignment 6, but using tx instead of prisma)
      const newUser = await tx.user.create({
        data: { email, name, hashedPassword },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true
        }
      });

      // Create 3 welcome tasks using createMany
      const welcomeTaskData = [
        { title: "Complete your profile", userId: newUser.id, priority: "medium" },
        { title: "Add your first task", userId: newUser.id, priority: "high" },
        { title: "Explore the app", userId: newUser.id, priority: "low" }
      ];
      await tx.task.createMany({ data: welcomeTaskData });

      // Fetch the created tasks to return them
      const welcomeTasks = await tx.task.findMany({
        where: {
          userId: newUser.id,
          title: { in: welcomeTaskData.map(t => t.title) }
        },
        select: {
          id: true,
          title: true,
          isCompleted: true,
          userId: true,
          priority: true
        }
      });

      return { user: newUser, welcomeTasks };
    });

    // Set JWT cookie and generate CSRF token
    const csrfToken = setJwtCookie(req, res, result.user);

    // Send response with status 201
    return res.status(201).json({
      user: {
        name: result.user.name,
        email: result.user.email,
        role: result.user.role
      },
      csrfToken,
      welcomeTasks: result.welcomeTasks,
      transactionStatus: "success",
    });
  } catch (err) {
    if (err.code === "P2002") {
      // send the appropriate error back -- the email was already registered
      return res.status(400).json({ error: "Email already registered" });
    } else {
      return next(err); // the error handler takes care of other errors
    }
  }
};

const logon = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const normalizedEmail = email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        name: true,
        email: true,
        hashedPassword: true,
        role: true
      }
    });

    const goodCredentials =
      user && await comparePassword(password, user.hashedPassword);

    if (!goodCredentials) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Set JWT cookie and generate CSRF token
    const csrfToken = setJwtCookie(req, res, user);

    // Send response with status 201
    return res.status(200).json({
      name: user.name,
      email: user.email,
      role: user.role,
      csrfToken,
    });

  } catch (err) {
    next(err);
  }
};

const googleLogon = async (req, res, next) => {
  try {
    const { code } = req.body || {};

    if (!code) {
      return res.status(400).json({
        message: "Google authorization code is required"
      });
    }

    // Exchange authorization code with Google
    const { tokens } = await googleClient.getToken(code);

    if (!tokens.id_token) {
      return res.status(401).json({
        message: "Google ID token not received"
      });
    }

    // Verify Google identity
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload?.email || payload.email_verified !== true) {
      return res.status(401).json({
        message: "Google email is not verified"
      });
    }

    const email = payload.email.toLowerCase().trim();
    const name = (payload.name || email.split("@")[0]).slice(0, 30);

    // Find existing user
    let user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    // Create new user if necessary
    if (!user) {
      try {
        user = await prisma.user.create({
          data: {
            email,
            name,
            hashedPassword: await hashPassword(randomUUID())
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        });
      } catch (err) {
        if (err.code !== "P2002") throw err;

        user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        });

        if (!user) throw err;
      }
    }

    // Set JWT cookie
    const csrfToken = setJwtCookie(req, res, user);

    return res.status(200).json({
      name: user.name,
      email: user.email,
      role: user.role,
      csrfToken
    });

  } catch (err) {
    console.error("Google login error:", err.message);
    return next(err);
  }
};

const logoff = (req, res) => {
  res.clearCookie("jwt", cookieFlags(req));

  res.status(200).json({ message: 'User logged off successfully' });
};


const getCsrfToken = (req, res) => {
  const token = req.cookies?.jwt;

  if (!token) {
    return res.status(401).json({
      message: "No user is authenticated."
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (
      !Number.isInteger(decoded.id) ||
      typeof decoded.csrfToken !== "string"
    ) {
      return res.status(401).json({
        message: "Invalid authentication token."
      });
    }

    return res.status(200).json({
      csrfToken: decoded.csrfToken
    });

  } catch (err) {
    return res.status(401).json({
      message: "Invalid or expired authentication."
    });
  }
};

const show = async (req, res, next) => {
  try {
    const userId = req.user.id;

    if (!Number.isInteger(userId)) {
      return res.status(400).json({
        error: "Invalid user ID"
      });
    }

    const allowedFields = ["id", "name", "email", "createdAt"];

    let selectedFields = allowedFields;

    if (req.query.fields) {
      selectedFields = req.query.fields
        .split(",")
        .map(field => field.trim())
        .filter(field => allowedFields.includes(field));

      if (selectedFields.length === 0) {
        return res.status(400).json({
          error: "Invalid fields requested"
        });
      }
    }

    const select = {};

    selectedFields.forEach(field => {
      select[field] = true;
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select
    });


    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json(user);

  } catch (err) {
    next(err);
  }
};

const adminShow = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        message: "Invalid user ID"
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json(user);

  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  logon,
  googleLogon,
  logoff,
  show,
  adminShow,
  cookieFlags,
  setJwtCookie,
  getCsrfToken
};