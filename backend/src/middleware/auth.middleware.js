const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.slice("Bearer ".length);
  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!Number.isSafeInteger(decoded?.id) || decoded.id <= 0) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { role: true, status: true },
    });

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (user.status === "blocked") {
      return res.status(403).json({ message: "Tài khoản đã bị khóa." });
    }

    req.user = { ...decoded, role: user.role, status: user.status };
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authMiddleware;