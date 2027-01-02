const prisma = require("../config/prisma");

function validateData(body) {
  const data = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      throw new Error("Title phải là chuỗi không rỗng");
    }
    data.title = body.title.trim();
  }

  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== "string") {
      throw new Error("Description phải là chuỗi hoặc null");
    }
    data.description = body.description;
  }

  if (body.status !== undefined) {
    if (!["todo", "doing", "done"].includes(body.status)) {
      throw new Error("Status phải là todo, doing hoặc done");
    }
    data.status = body.status;
  }

  if (body.position !== undefined) {
    if (!Number.isSafeInteger(body.position) || body.position < 0) {
      throw new Error("Position phải là số nguyên không âm");
    }
    data.position = body.position;
  }

  if (body.listId !== undefined) {
    if (!Number.isSafeInteger(body.listId) || body.listId <= 0) {
      throw new Error("ListId phải là số nguyên dương");
    }
    data.listId = body.listId;
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null) {
      data.dueDate = null;
    } else {
      if (
        typeof body.dueDate !== "string" ||
        !body.dueDate.trim() ||
        Number.isNaN(Date.parse(body.dueDate))
      ) {
        throw new Error("DueDate phải là chuỗi ngày giờ hợp lệ hoặc null");
      }
      data.dueDate = new Date(body.dueDate);
    }
  }

  return data;
}

function ownedCard(id, ownerId) {
  return {
    id,
    list: {
      board: { ownerId },
    },
  };
}

async function createCard(req, res, next) {
  let data;

  try {
    data = validateData(req.body || {});

    if (!data.title || !data.listId) {
      return res.status(400).json({
        message: "Title và listId là bắt buộc",
      });
    }
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  try {
    const card = await prisma.$transaction(async (tx) => {
      const list = await tx.list.findFirst({
        where: {
          id: data.listId,
          board: { ownerId: req.user.id },
        },
        select: { id: true },
      });

      if (!list) return null;

      return tx.card.create({ data });
    });

    if (!card) {
      return res.status(404).json({ message: "Không tìm thấy list" });
    }

    return res.status(201).json({ data: card });
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(404).json({ message: "Không tìm thấy list" });
    }

    next(error);
  }
}

async function getCardById(req, res, next) {
  try {
    const card = await prisma.card.findFirst({
      where: ownedCard(req.cardId, req.user.id),
    });

    if (!card) {
      return res.status(404).json({ message: "Không tìm thấy card" });
    }

    return res.json({ data: card });
  } catch (error) {
    next(error);
  }
}

async function updateCard(req, res, next) {
  let data;

  try {
    data = validateData(req.body || {});

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        message: "Cần gửi ít nhất một trường hợp lệ để cập nhật",
      });
    }
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Kiểm tra quyền sở hữu card hiện tại trước khi chuyển list.
      const current = await tx.card.findFirst({
        where: ownedCard(req.cardId, req.user.id),
        select: { id: true },
      });

      if (!current) {
        return { error: "Không tìm thấy card" };
      }

      if (data.listId !== undefined) {
        const targetList = await tx.list.findFirst({
          where: {
            id: data.listId,
            board: { ownerId: req.user.id },
          },
          select: { id: true },
        });

        if (!targetList) {
          return { error: "Không tìm thấy list đích" };
        }
      }

      const card = await tx.card.update({
        where: ownedCard(req.cardId, req.user.id),
        data,
      });

      return { card };
    });

    if (result.error) {
      return res.status(404).json({ message: result.error });
    }

    return res.json({
      message: "Cập nhật card thành công",
      data: result.card,
    });
  } catch (error) {
    if (error.code === "P2025" || error.code === "P2003") {
      return res.status(404).json({
        message: "Không tìm thấy card hoặc list đích",
      });
    }

    next(error);
  }
}

async function moveCard(req, res, next) {
  const { targetListId, anchorCardId = null, placement = "after" } = req.body ?? {};
  const cardId = req.cardId;

  if (
    !Number.isSafeInteger(targetListId) || targetListId <= 0 ||
    (anchorCardId !== null && (!Number.isSafeInteger(anchorCardId) || anchorCardId <= 0 || anchorCardId === cardId)) ||
    !["before", "after"].includes(placement)
  ) {
    return res.status(400).json({ message: "Vị trí thả thẻ không hợp lệ." });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const source = await tx.card.findFirst({
        where: ownedCard(cardId, req.user.id),
        include: { list: { select: { boardId: true } } },
      });
      if (!source) return null;

      const destination = await tx.list.findFirst({
        where: { id: targetListId, boardId: source.list.boardId },
        select: { id: true },
      });
      if (!destination) return null;

      const listIds = [...new Set([source.listId, targetListId])];
      const existingCards = await tx.card.findMany({
        where: { listId: { in: listIds } },
        orderBy: [{ position: "asc" }, { id: "asc" }],
      });

      const lists = listIds.map((id) => ({
        id,
        cards: existingCards.filter((card) => card.listId === id && card.id !== cardId),
      }));
      const targetCards = lists.find((list) => list.id === targetListId).cards;
      const anchorIndex = targetCards.findIndex((card) => card.id === anchorCardId);
      if (anchorCardId !== null && anchorIndex === -1) return null;

      const insertAt = anchorCardId === null
        ? targetCards.length
        : anchorIndex + (placement === "after" ? 1 : 0);
      targetCards.splice(insertAt, 0, existingCards.find((card) => card.id === cardId));

      return Promise.all(lists.map(async ({ id, cards }) => ({
        id,
        cards: await Promise.all(cards.map((card, position) => {
          if (card.listId === id && card.position === position) return card;
          return tx.card.update({
            where: { id: card.id },
            data: { listId: id, position },
          });
        })),
      })));
    }, { isolationLevel: "Serializable" });

    if (!result) {
      return res.status(404).json({ message: "Không tìm thấy thẻ hoặc vị trí đích." });
    }

    return res.json({ data: result });
  } catch (error) {
    if (error.code === "P2034" || error.code === "P2025" || error.code === "P2003") {
      return res.status(409).json({ message: "Bảng vừa thay đổi. Vui lòng tải lại rồi thử chuyển thẻ." });
    }
    return next(error);
  }
}

async function deleteCard(req, res, next) {
  try {
    await prisma.card.delete({
      where: ownedCard(req.cardId, req.user.id),
    });

    return res.json({ message: "Đã xóa card" });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Không tìm thấy card" });
    }

    next(error);
  }
}

module.exports = {
  createCard,
  getCardById,
  updateCard,
  moveCard,
  deleteCard,
};
