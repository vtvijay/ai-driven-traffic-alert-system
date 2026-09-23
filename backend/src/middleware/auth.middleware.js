const jwt = require("jsonwebtoken");


// ---------------------------------------------------------
// Require valid JWT authentication
// ---------------------------------------------------------
const requireAuth = (
  req,
  res,
  next
) => {
  try {
    const authHeader =
      req.headers.authorization;


    if (
      typeof authHeader !== "string" ||
      !authHeader.startsWith(
        "Bearer "
      )
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Authentication token is required",
      });
    }


    const token =
      authHeader
        .slice(7)
        .trim();


    if (!token) {
      return res.status(401).json({
        success: false,
        message:
          "Authentication token is required",
      });
    }


    const decoded =
      jwt.verify(
        token,
        process.env.JWT_SECRET
      );


    req.user = {
      id:
        decoded.userId,

      email:
        decoded.email,
    };


    return next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        "Invalid or expired authentication token",
    });
  }
};


module.exports = {
  requireAuth,
};
