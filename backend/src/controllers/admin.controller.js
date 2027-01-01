const prisma = require("../config/prisma");

const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "Get users successfully",
      data: users,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Lỗi server",
    });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { status } = req.body;

    if (!["active", "blocked"].includes(status)) {
      return res.status(400).json({
        message: "Status không hợp lệ",
      });
    }

    if (userId === req.user.id && status === "blocked") {
      return res.status(403).json({
        message: "Bạn không thể tự khóa tài khoản của mình.",
      });
    }

    const user = await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        status,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "User status updated successfully",
      user,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Lỗi server",
    });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { role } = req.body;

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Role không hợp lệ",
      });
    }

    if (userId === req.user.id && role === "user") {
      return res.status(403).json({
        message: "Bạn không thể tự hạ quyền Admin của mình.",
      });
    }

    const user = await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "User role updated successfully",
      user,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Lỗi server",
    });
  }
};
const updateUserProfile = async (req, res, next) => {
  const userId = Number(req.params.id);
  const { name, avatar } = req.body ?? {};

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: "ID người dùng không hợp lệ." });
  }

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      message: "Tên hiển thị không được để trống.",
    });
  }

  if (avatar !== null && typeof avatar !== "string") {
    return res.status(400).json({ message: "URL ảnh đại diện không hợp lệ." });
  }

  const avatarUrl = avatar?.trim() || null;

  if (avatarUrl) {
    try {
      const url = new URL(avatarUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        return res.status(400).json({
          message: "URL ảnh đại diện phải dùng HTTP hoặc HTTPS.",
        });
      }
    } catch {
      return res.status(400).json({ message: "URL ảnh đại diện không hợp lệ." });
    }
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { name: name.trim(), avatar: avatarUrl },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({ message: "Đã cập nhật hồ sơ người dùng.", user });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }

    return next(error);
  }
};
module.exports = {
  getUsers,
  updateUserStatus,
  updateUserRole,
  updateUserProfile
};
