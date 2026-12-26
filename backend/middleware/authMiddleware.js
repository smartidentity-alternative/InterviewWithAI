
import jwt from "jsonwebtoken";
import User from "../models/Users.js";

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        status: "error",
        message: "Access denied. Please login first."
      });
    }

    const token = authHeader.split(" ")[1];

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "User not found."
      });
    }

    // Attach user to request
    req.user = user;

    next();

 } catch (error) {
  console.error("JWT Middleware Error:", error);

  return res.status(401).json({
    status: "error",
    message: "Invalid or expired token."
  });
}
}

export default authMiddleware;
