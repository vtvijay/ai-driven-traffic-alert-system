const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const {
  findUserByEmail,
  findUserById,
  createUser,
} = require("../services/auth.service");


// ---------------------------------------------------------
// Authentication settings
// ---------------------------------------------------------
const BCRYPT_SALT_ROUNDS = 12;


// ---------------------------------------------------------
// Create JWT token
// ---------------------------------------------------------
const createToken = (user) => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn:
        process.env.JWT_EXPIRES_IN ||
        "1h",
    }
  );
};


// ---------------------------------------------------------
// POST /api/auth/register
// ---------------------------------------------------------
const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
    } = req.body;


    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email, and password are required",
      });
    }


    const normalizedName =
      name.trim();

    const normalizedEmail =
      email.trim().toLowerCase();


    if (
      !normalizedName ||
      !normalizedEmail ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email, and password are required",
      });
    }


    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if (
      !emailPattern.test(
        normalizedEmail
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid email address",
      });
    }


    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least 8 characters",
      });
    }


    const existingUser =
      await findUserByEmail(
        normalizedEmail
      );


    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          "An account with this email already exists",
      });
    }


    const passwordHash =
      await bcrypt.hash(
        password,
        BCRYPT_SALT_ROUNDS
      );


    const user =
      await createUser({
        name:
          normalizedName,

        email:
          normalizedEmail,

        passwordHash,
      });


    const token =
      createToken(user);


    return res.status(201).json({
      success: true,

      message:
        "Account created successfully",

      user: {
        id:
          user.id,

        name:
          user.name,

        email:
          user.email,

        created_at:
          user.created_at,
      },

      token,
    });

  } catch (error) {
    console.error(
      "Registration Error:",
      error
    );


    return res.status(500).json({
      success: false,
      message:
        "Unable to create account",
    });
  }
};


// ---------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------
const login = async (req, res) => {
  try {
    const {
      email,
      password,
    } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email and password are required",
      });
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    if (
      !normalizedEmail ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email and password are required",
      });
    }

    const user =
      await findUserByEmail(
        normalizedEmail
      );

    if (!user) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid email or password",
      });
    }

    const passwordMatches =
      await bcrypt.compare(
        password,
        user.password_hash
      );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid email or password",
      });
    }

    const token =
      createToken(user);

    return res.status(200).json({
      success: true,
      message:
        "Login successful",

      user: {
        id:
          user.id,
        name:
          user.name,
        email:
          user.email,
        created_at:
          user.created_at,
      },

      token,
    });

  } catch (error) {
    console.error(
      "Login Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to log in",
    });
  }
};


// ---------------------------------------------------------
// GET /api/auth/me
// ---------------------------------------------------------
const getCurrentUser = async (
  req,
  res
) => {
  try {
    const user =
      await findUserById(
        req.user.id
      );


    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "User account not found",
      });
    }


    return res.status(200).json({
      success: true,
      user,
    });

  } catch (error) {
    console.error(
      "Get Current User Error:",
      error
    );


    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve current user",
    });
  }
};


module.exports = {
  register,
  login,
  getCurrentUser,
};
