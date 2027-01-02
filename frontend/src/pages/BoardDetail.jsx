import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createCard,
  createList,
  deleteCard,
  deleteList,
  getBoard,
  moveCard,
  updateCard,
  updateList,
} from "../api/boardApi";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
const dueDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
});
const buttonBase =
  "inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50";
const primaryButton = `${buttonBase} border-indigo-700 bg-indigo-700 text-white hover:border-indigo-800 hover:bg-indigo-800`;
const secondaryButton = `${buttonBase} border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100`;
const dangerButton = `${buttonBase} border-red-200 bg-white text-red-700 hover:border-red-300 hover:bg-red-50`;
const inputBase =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-200";

function AddCardForm({ list, onCardAdded }) {
  const titleInput = useRef(null);
  const addButton = useRef(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (showAddForm) titleInput.current?.focus();
  }, [showAddForm]);

  const cancelAdd = () => {
    setShowAddForm(false);
    setTitle("");
    setError("");
    requestAnimationFrame(() => addButton.current?.focus());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (adding) return;
    const formElement = event.currentTarget;

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Tên thẻ không được để trống.");
      return;
    }

    const lastPosition = list.cards.reduce(
      (max, card) => Math.max(max, card.position),
      -1,
    );

    setError("");
    setAdding(true);

    try {
      const response = await createCard({
        listId: list.id,
        title: cleanTitle,
        position: lastPosition + 1,
      });

      onCardAdded(list.id, response.data.data);
      setTitle("");
      requestAnimationFrame(() => {
        if (formElement.contains(document.activeElement)) {
          titleInput.current?.focus();
          titleInput.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      });
    } catch (err) {
      setError(err.response?.data?.message || "Không thể thêm thẻ.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={list.cards.length > 0 ? "space-y-2.5 pt-3" : "space-y-2.5"}>
      {showAddForm ? (
        <form
          aria-label={`Thêm thẻ trong cột ${list.title}`}
          onSubmit={handleSubmit}
          className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50 p-2.5"
        >
          <input
            ref={titleInput}
            aria-label={`Tên thẻ mới trong cột ${list.title}`}
            placeholder="Nhập tiêu đề thẻ"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !adding) {
                event.preventDefault();
                cancelAdd();
              }
            }}
            readOnly={adding}
            className={`w-full ${inputBase}`}
          />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={adding} className={primaryButton}>
              {adding ? "Đang thêm…" : "Thêm thẻ"}
            </button>
            <button type="button" disabled={adding} onClick={cancelAdd} className={secondaryButton}>
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <button
          ref={addButton}
          type="button"
          onClick={() => setShowAddForm(true)}
          className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-indigo-700 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          <span aria-hidden="true" className="text-xl leading-none">+</span>
          Thêm thẻ
        </button>
      )}
    </div>
  );
}
function DraggableCard({ cardId, listId, disabled, onMoveCard, children }) {
  const cardRef = useRef(null);
  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: "CARD",
      item: { cardId },
      canDrag: !disabled,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [cardId, disabled],
  );

  const [{ overCard }, drop] = useDrop(
    () => ({
      accept: "CARD",
      canDrop: () => !disabled,
      drop: (item, monitor) => {
        if (item.cardId === cardId) return;

        const bounds = cardRef.current.getBoundingClientRect();
        const pointer = monitor.getClientOffset();
        const placement = pointer && pointer.y > bounds.top + bounds.height / 2
          ? "after"
          : "before";
        onMoveCard(item.cardId, listId, cardId, placement);
      },
      collect: (monitor) => ({
        overCard: monitor.isOver({ shallow: true }) &&
          monitor.canDrop() && monitor.getItem()?.cardId !== cardId,
      }),
    }),
    [cardId, listId, disabled, onMoveCard],
  );

  const connectCard = useCallback((node) => {
    cardRef.current = node;
    drag(drop(node));
  }, [drag, drop]);

  return (
    <li
      ref={connectCard}
      className={isDragging ? "opacity-40" : overCard ? "rounded-xl ring-2 ring-indigo-500" : ""}
    >
      {children}
    </li>
  );
}

function DropColumn({ listId, onMoveCard, disabled, className, children, ...sectionProps }) {
  const [{ overColumn }, drop] = useDrop(
    () => ({
      accept: "CARD",
      canDrop: () => !disabled,
      drop: ({ cardId }, monitor) => {
        if (!monitor.didDrop()) onMoveCard(cardId, listId);
      },
      collect: (monitor) => ({
        overColumn: monitor.isOver({ shallow: true }) && monitor.canDrop(),
      }),
    }),
    [listId, onMoveCard, disabled],
  );

  return (
    <section
      {...sectionProps}
      ref={drop}
      className={`${className}${overColumn ? " ring-2 ring-indigo-500" : ""}`}
    >
      {children}
    </section>
  );
}

function ItemTitleForm({ item, kind, onSave, onCancel }) {
  const titleInput = useRef(null);
  const [draft, setDraft] = useState(item.title);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const label = kind === "list" ? "cột" : "thẻ";

  useEffect(() => {
    titleInput.current?.focus();
    titleInput.current?.select();
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    const title = draft.trim();
    if (!title) {
      setError(`Tên ${label} không được để trống.`);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const update = kind === "list" ? updateList : updateCard;
      const response = await update(item.id, { title });
      onSave(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || `Không thể sửa ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-2">
      <input
        ref={titleInput}
        aria-label={`Tên ${label}`}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        readOnly={saving}
        className={`w-full ${inputBase}`}
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="submit" disabled={saving} className={primaryButton}>Lưu</button>
        <button type="button" disabled={saving} className={secondaryButton} onClick={onCancel}>
          Hủy
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}

function DeleteButton({ label, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${dangerButton} size-9 shrink-0`}
    >
      <span aria-hidden="true" className="relative mt-1 h-2.5 w-2.5 rounded-b-sm border-[1.5px] border-t-0 border-current before:absolute before:-top-0.5 before:left-1/2 before:h-px before:w-3.5 before:-translate-x-1/2 before:bg-current after:absolute after:-top-1.5 after:left-1/2 after:h-1 after:w-1.5 after:-translate-x-1/2 after:rounded-t-[2px] after:border-x after:border-t after:border-current" />
    </button>
  );
}

function BoardCard({ card, disabled, onDelete, onEdit }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (busy || disabled) return;
    if (!window.confirm(`Xóa thẻ “${card.title}”?`)) return;

    setBusy(true);
    setError("");

    try {
      await deleteCard(card.id);
      onDelete();
    } catch (err) {
      setError(err.response?.data?.message || "Không thể xóa thẻ.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-14 cursor-grab space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-xs hover:border-indigo-300 active:cursor-grabbing">
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 break-words pt-2 font-medium text-slate-900">
          {card.title}
        </h3>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            disabled={busy || disabled}
            aria-label={`Sửa thẻ ${card.title}`}
            title="Sửa thẻ"
            className={`${secondaryButton} size-9`}
            onClick={onEdit}
          >
            <span aria-hidden="true" className="text-lg leading-none">✎</span>
          </button>
          <DeleteButton
            label={`Xóa thẻ ${card.title}`}
            disabled={busy || disabled}
            onClick={handleDelete}
          />
        </div>
      </div>
      {card.description && (
        <p className="whitespace-pre-wrap break-words text-slate-600">{card.description}</p>
      )}
      {card.dueDate && (
        <p className="text-xs text-slate-600">
          Hạn chót{" "}
          <time dateTime={card.dueDate}>{dueDateFormatter.format(new Date(card.dueDate))}</time>
        </p>
      )}

      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function BoardContent({ id }) {
  const listTitleInput = useRef(null);
  const addListButton = useRef(null);
  const [board, setBoard] = useState(null);
  const [error, setError] = useState("");
  const [listTitle, setListTitle] = useState("");
  const [addingList, setAddingList] = useState(false);
  const [listError, setListError] = useState("");
  const [showAddList, setShowAddList] = useState(false);
  const [editingListId, setEditingListId] = useState(null);
  const [deletingListId, setDeletingListId] = useState(null);
  const [deleteListError, setDeleteListError] = useState(null);
  const [editingCardId, setEditingCardId] = useState(null);
  const [movingCardId, setMovingCardId] = useState(null);
  const [moveError, setMoveError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getBoard(id, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setBoard(response.data.data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error.response?.data?.message || "Không thể tải board.");
        }
      });

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (showAddList) listTitleInput.current?.focus();
  }, [showAddList]);

  const cancelAddList = () => {
    setShowAddList(false);
    setListTitle("");
    setListError("");
    requestAnimationFrame(() => addListButton.current?.focus());
  };

  const handleAddList = async (event) => {
    event.preventDefault();
    if (!board || addingList) return;
    const formElement = event.currentTarget;

    const title = listTitle.trim();
    if (!title) {
      setListError("Tên cột không được để trống.");
      return;
    }

    const position =
      board.lists.reduce(
        (maxPosition, list) => Math.max(maxPosition, list.position),
        -1,
      ) + 1;

    setListError("");
    setAddingList(true);

    try {
      const response = await createList({
        boardId: board.id,
        title,
        position,
      });
      const newList = response.data.data;

      setBoard((currentBoard) => ({
        ...currentBoard,
        lists: [...currentBoard.lists, { ...newList, cards: [] }],
      }));
      setListTitle("");
      requestAnimationFrame(() => {
        if (formElement.contains(document.activeElement)) {
          listTitleInput.current?.focus();
          listTitleInput.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      });
    } catch (err) {
      setListError(err.response?.data?.message || "Không thể thêm cột.");
    } finally {
      setAddingList(false);
    }
  };
  const handleCardAdded = (listId, newCard) => {
    setBoard((currentBoard) => ({
      ...currentBoard,
      lists: currentBoard.lists.map((list) =>
        list.id === listId
          ? { ...list, cards: [...list.cards, newCard] }
          : list,
      ),
    }));
  };
  const handleListChange = (listId, updated) => {
    setBoard((current) => ({
      ...current,
      lists: current.lists.map((list) =>
        list.id === listId ? { ...list, title: updated.title } : list,
      ),
    }));
  };

  async function handleDeleteList(list) {
    if (deletingListId !== null || movingCardId !== null || editingListId === list.id) return;
    if (!window.confirm(`Xóa cột “${list.title}”? Tất cả thẻ trong cột cũng sẽ bị xóa.`)) return;

    setDeletingListId(list.id);
    setDeleteListError(null);
    try {
      await deleteList(list.id);
      setBoard((current) => ({
        ...current,
        lists: current.lists.filter((item) => item.id !== list.id),
      }));
      const removedCardIds = new Set(list.cards.map((card) => card.id));
      setEditingCardId((current) => removedCardIds.has(current) ? null : current);
    } catch (err) {
      setDeleteListError({
        listId: list.id,
        message: err.response?.data?.message || "Không thể xóa cột.",
      });
    } finally {
      setDeletingListId(null);
    }
  }

  const handleCardChange = (listId, cardId, updated) => {
    setBoard((current) => ({
      ...current,
      lists: current.lists.map((list) => {
        if (list.id !== listId) return list;

        return {
          ...list,
          cards: updated
            ? list.cards.map((card) => (card.id === cardId ? updated : card))
            : list.cards.filter((card) => card.id !== cardId),
        };
      }),
    }));

  };
  async function handleMoveCard(cardId, targetListId, anchorCardId = null, placement = "after") {
    if (movingCardId !== null || deletingListId !== null) return;

    setMoveError("");
    setMovingCardId(cardId);
    try {
      const { data } = await moveCard(cardId, { targetListId, anchorCardId, placement });
      const affectedLists = new Map(data.data.map((list) => [list.id, list.cards]));

      setBoard((current) => ({
        ...current,
        lists: current.lists.map((list) => {
          const cards = affectedLists.get(list.id);
          return cards ? { ...list, cards } : list;
        }),
      }));
    } catch (err) {
      setMoveError(err.response?.data?.message || "Không thể chuyển thẻ.");
    } finally {
      setMovingCardId(null);
    }
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
        {error}
      </p>
    );
  }

  if (!board) {
    return (
      <p role="status" className="text-slate-600">
        Đang tải board…
      </p>
    );
  }

  return (
    <>
      <header className="mb-6">
        <h1 className="break-words text-2xl font-bold text-slate-900">
          {board.title}
        </h1>
        {board.description && (
          <p className="mt-2 whitespace-pre-wrap break-words text-slate-600">
            {board.description}
          </p>
        )}
      </header>
      {moveError && <p role="alert" className="mb-3 text-sm text-red-700">{moveError}</p>}

        <div
          role="region"
          aria-label="Các cột Kanban"
          className="grid min-w-0 grid-cols-1 items-start gap-4 px-1 pt-1 pb-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        >
          {board.lists.map((list) => (
            <DropColumn
              key={list.id}
              listId={list.id}
              disabled={movingCardId !== null || editingCardId !== null || deletingListId !== null}
              onMoveCard={handleMoveCard}
              aria-labelledby={`list-${list.id}-title`}
              className="min-w-0 rounded-2xl border border-slate-200 bg-slate-200/50 p-3 shadow-sm"
            >
              <div className="mb-3 space-y-2 border-b border-slate-300/70 px-1 pb-2.5">
                <div className="flex min-h-9 items-center gap-2">
                  <h2
                    id={`list-${list.id}-title`}
                    className="min-w-0 flex-1 break-words text-base font-semibold text-slate-900"
                  >
                    {list.title}
                  </h2>
                  <span
                    aria-label={`${list.cards.length} thẻ`}
                    title={`${list.cards.length} thẻ`}
                    className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600"
                  >
                    {list.cards.length}
                  </span>
                  <button
                    type="button"
                    disabled={editingListId === list.id || deletingListId === list.id}
                    aria-label={`Sửa cột ${list.title}`}
                    title="Sửa cột"
                    onClick={() => setEditingListId(list.id)}
                    className={`${secondaryButton} size-9 shrink-0`}
                  >
                    <span aria-hidden="true" className="text-lg leading-none">✎</span>
                  </button>
                  <DeleteButton
                    label={`Xóa cột ${list.title}`}
                    disabled={deletingListId !== null || movingCardId !== null || editingListId === list.id}
                    onClick={() => handleDeleteList(list)}
                  />
                </div>
                {deleteListError?.listId === list.id && (
                  <p role="alert" className="text-sm text-red-700">{deleteListError.message}</p>
                )}
                {editingListId === list.id && (
                  <ItemTitleForm
                    item={list}
                    kind="list"
                    onSave={(updated) => {
                      handleListChange(list.id, updated);
                      setEditingListId((current) => current === list.id ? null : current);
                    }}
                    onCancel={() => setEditingListId(null)}
                  />
                )}
              </div>
              {list.cards.length > 0 && (
                <ul className="space-y-2.5">
                  {list.cards.map((card) => (
                    <DraggableCard
                      key={card.id}
                      cardId={card.id}
                      listId={list.id}
                      disabled={movingCardId !== null || editingCardId !== null || deletingListId !== null}
                      onMoveCard={handleMoveCard}
                    >
                      {card.id === editingCardId ? (
                        <div className="rounded-xl border border-indigo-500 bg-indigo-50 px-3 py-2.5 ring-1 ring-indigo-500">
                          <ItemTitleForm
                            item={card}
                            kind="card"
                            onSave={(updated) => {
                              handleCardChange(list.id, card.id, updated);
                              setEditingCardId((currentId) =>
                                currentId === card.id ? null : currentId,
                              );
                            }}
                            onCancel={() => setEditingCardId(null)}
                          />
                        </div>
                      ) : (
                        <BoardCard
                          card={card}
                          disabled={movingCardId !== null || deletingListId !== null}
                          onEdit={() => setEditingCardId(card.id)}
                          onDelete={() => handleCardChange(list.id, card.id, null)}
                        />
                      )}
                    </DraggableCard>
                  ))}
                </ul>
              )}
              <AddCardForm
                list={list}
                onCardAdded={handleCardAdded}
              />
            </DropColumn>
          ))}
          <div className="min-w-0">
            {showAddList ? (
              <form
                aria-label="Thêm cột mới"
                onSubmit={handleAddList}
                className="space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50 p-3"
              >
                <input
                  ref={listTitleInput}
                  aria-label="Tên cột"
                  value={listTitle}
                  onChange={(event) => setListTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && !addingList) {
                      event.preventDefault();
                      cancelAddList();
                    }
                  }}
                  placeholder="Nhập tên cột"
                  readOnly={addingList}
                  className={`w-full ${inputBase}`}
                />
                {listError && <p role="alert" className="text-sm text-red-700">{listError}</p>}
                <div className="flex gap-2">
                  <button type="submit" disabled={addingList} className={primaryButton}>
                    {addingList ? "Đang thêm…" : "Thêm cột"}
                  </button>
                  <button type="button" disabled={addingList} className={secondaryButton} onClick={cancelAddList}>
                    Hủy
                  </button>
                </div>
              </form>
            ) : (
              <button
                ref={addListButton}
                type="button"
                onClick={() => setShowAddList(true)}
                className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-left text-sm font-semibold text-indigo-800 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <span aria-hidden="true" className="text-xl leading-none">+</span>
                Thêm cột
              </button>
            )}
          </div>
        </div>
    </>
  );
}

function BoardDetail() {
  const { id } = useParams();

  return (
    <div>
      <Link
        to="/dashboard"
        className="mb-4 inline-block text-sm font-medium text-slate-700 hover:underline"
      >
        Quay lại Dashboard
      </Link>
      <DndProvider backend={HTML5Backend}>
        <BoardContent key={id} id={id} />
      </DndProvider>
    </div>
  );
}

export default BoardDetail;
