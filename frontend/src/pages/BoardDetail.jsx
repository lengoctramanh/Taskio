import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getBoard } from '../api/boardApi'

const dueDateFormatter = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' })

function BoardContent({ id }) {
  const [board, setBoard] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    getBoard(id, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setBoard(response.data.data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error.response?.data?.message || 'Không thể tải board.')
        }
      })

    return () => controller.abort()
  }, [id])

  if (error) {
    return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">{error}</p>
  }

  if (!board) {
    return <p role="status" className="text-slate-600">Đang tải board…</p>
  }

  return (
    <>
      <header className="mb-6">
        <h1 className="break-words text-2xl font-bold text-slate-900">{board.title}</h1>
        {board.description && (
          <p className="mt-2 whitespace-pre-wrap break-words text-slate-600">{board.description}</p>
        )}
      </header>

      {board.lists.length === 0 ? (
        <p className="rounded-lg bg-white p-5 text-slate-600 shadow-sm">
          Board này chưa có cột.
        </p>
      ) : (
        <div
          role="region"
          aria-label="Các cột Kanban"
          tabIndex={0}
          className="flex items-start gap-4 overflow-x-auto pb-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
        >
          {board.lists.map((list) => (
            <section
              key={list.id}
              aria-labelledby={`list-${list.id}-title`}
              className="w-64 max-w-full shrink-0 rounded-lg bg-slate-200/70 p-3 sm:w-72"
            >
              <h2 id={`list-${list.id}-title`} className="mb-3 break-words font-semibold text-slate-900">
                {list.title}
              </h2>
              {list.cards.length === 0 ? (
                <p className="rounded-md border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600">
                  Chưa có thẻ.
                </p>
              ) : (
                <ul className="space-y-2">
                  {list.cards.map((card) => (
                    <li key={card.id} className="rounded-md bg-white p-3 shadow-sm">
                      <h3 className="break-words text-sm font-medium text-slate-900">
                        {card.title}
                      </h3>
                      {card.description && (
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">
                          {card.description}
                        </p>
                      )}
                      {card.dueDate && (
                        <p className="mt-2 text-xs text-slate-600">
                          Hạn chót{' '}
                          <time dateTime={card.dueDate}>
                            {dueDateFormatter.format(new Date(card.dueDate))}
                          </time>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  )
}

function BoardDetail() {
  const { id } = useParams()

  return (
    <div>
      <Link
        to="/dashboard"
        className="mb-4 inline-block text-sm font-medium text-slate-700 hover:underline"
      >
        Quay lại Dashboard
      </Link>
      <BoardContent key={id} id={id} />
    </div>
  )
}

export default BoardDetail
