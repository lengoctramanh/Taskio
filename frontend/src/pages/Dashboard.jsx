import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { createBoard, deleteBoard, getBoards, updateBoard } from '../api/boardApi'

const emptyForm = { title: '', description: '' }

function Dashboard() {
  const [boards, setBoards] = useState([])
  const [createForm, setCreateForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pendingAction, setPendingAction] = useState(null)
  const [error, setError] = useState('')
  const titleInput = useRef(null)
  const form = editForm ?? createForm
  const busy = loading || pendingAction !== null

  const loadBoards = useCallback((signal) => getBoards({ signal })
    .then((response) => {
      if (!signal?.aborted) setBoards(response.data.data)
    })
    .catch((error) => {
      if (!signal?.aborted) {
        setError(error.response?.data?.message || 'Không thể tải danh sách board')
      }
    })
    .finally(() => {
      if (!signal?.aborted) setLoading(false)
    }), [])

  useEffect(() => {
    const controller = new AbortController()
    loadBoards(controller.signal)
    return () => controller.abort()
  }, [loadBoards])

  const handleChange = (event) => {
    const { name, value } = event.target
    const setForm = editForm ? setEditForm : setCreateForm
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleEdit = (board) => {
    setError('')
    setEditForm({
      id: board.id,
      title: board.title,
      description: board.description ?? '',
    })
    titleInput.current?.focus()
  }

  const cancelEdit = () => {
    setError('')
    setEditForm(null)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (busy) return
    const formElement = event.currentTarget

    if (!form.title.trim()) {
      setError('Tên board không được để trống')
      return
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
    }

    try {
      setPendingAction('save')
      setError('')

      if (editForm) {
        const response = await updateBoard(editForm.id, payload)
        setBoards((currentBoards) =>
          currentBoards.map((board) => board.id === editForm.id ? response.data.data : board),
        )
        setEditForm(null)
        await loadBoards()
      } else {
        const response = await createBoard(payload)
        setBoards((currentBoards) => [response.data.data, ...currentBoards])
        setCreateForm(emptyForm)
        if (formElement.contains(document.activeElement)) {
          titleInput.current?.focus()
        }
      }
    } catch (error) {
      const fallback = editForm ? 'Không thể cập nhật board' : 'Không thể tạo board'
      setError(error.response?.data?.message || fallback)
    } finally {
      setPendingAction(null)
    }
  }

  const handleDelete = async (board) => {
    if (busy) return

    const confirmed = window.confirm(
      `Bạn muốn xóa board “${board.title}”? Tất cả cột và thẻ trong board cũng sẽ bị xóa. Thao tác này không thể hoàn tác.`,
    )
    if (!confirmed) return

    try {
      setPendingAction('delete')
      setError('')
      await deleteBoard(board.id)
      setBoards((currentBoards) => currentBoards.filter((item) => item.id !== board.id))
      if (editForm?.id === board.id) setEditForm(null)
      await loadBoards()
    } catch (error) {
      setError(error.response?.data?.message || 'Không thể xóa board')
    } finally {
      setPendingAction(null)
    }
  }

  const saveLabel = editForm ? 'Lưu thay đổi' : 'Tạo board'

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-slate-600">
          Quản lý các board công việc của bạn
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="mb-8 rounded-lg bg-white p-5 shadow"
      >
        <h2 className="mb-4 text-lg font-semibold">
          {editForm ? 'Sửa board' : 'Tạo board mới'}
        </h2>

        <fieldset className="flex flex-wrap items-center gap-3">
          <div className="grid w-full min-w-0 gap-3 sm:grid-cols-2 md:w-auto md:flex-1">
            <input
              ref={titleInput}
              name="title"
              aria-label="Tên board"
              value={form.title}
              onChange={handleChange}
              readOnly={pendingAction !== null}
              placeholder="Tên board"
              className="min-w-0 rounded border px-3 py-2"
            />

            <input
              name="description"
              aria-label="Mô tả"
              value={form.description}
              onChange={handleChange}
              readOnly={pendingAction !== null}
              placeholder="Mô tả"
              className="min-w-0 rounded border px-3 py-2"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {pendingAction === 'save' ? 'Đang lưu...' : saveLabel}
          </button>
          {editForm && (
            <button
              type="button"
              onClick={cancelEdit}
              disabled={busy}
              className="rounded border px-4 py-2 disabled:opacity-50"
            >
              Hủy
            </button>
          )}
        </fieldset>
      </form>

      {error && (
        <div role="alert" className="mb-4 rounded bg-red-100 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-slate-600">
          Đang tải danh sách board...
        </p>
      ) : boards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((board) => (
            <article key={board.id} className="rounded-lg bg-white shadow">
              <Link
                to={`/boards/${board.id}`}
                aria-label={`Mở board ${board.title}`}
                className="block break-words rounded-t-lg p-5 hover:bg-slate-50"
              >
                <h2 className="text-lg font-semibold">{board.title}</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {board.description || 'Không có mô tả'}
                </p>
              </Link>
              <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 px-5 py-3">
                <button
                  type="button"
                  onClick={() => handleEdit(board)}
                  disabled={busy}
                  aria-label={`Sửa board ${board.title}`}
                  className="rounded px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(board)}
                  disabled={busy}
                  aria-label={`Xóa board ${board.title}`}
                  className="rounded px-3 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  Xóa
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default Dashboard
