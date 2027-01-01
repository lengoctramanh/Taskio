const adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Bạn không có quyền quản trị.",
    });
  }

  return next();
};

module.exports = adminMiddleware;