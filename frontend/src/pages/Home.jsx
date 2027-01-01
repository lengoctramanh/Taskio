import { Link } from 'react-router-dom'

function Home() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 py-4">
          <Link to="/" className="mr-auto text-xl font-bold">Taskio</Link>
          <a href="#doi-ngu">Đội ngũ</a>
          <a href="#lien-he">Liên hệ</a>
          <Link to="/login">Đăng nhập</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-6 py-12">
        <section>
          <h1 className="text-4xl font-bold">Quản lý công việc với Taskio</h1>
          <p className="mt-4 max-w-xl text-slate-600">
            Tạo bảng công việc và theo dõi các nhiệm vụ theo từng cột Kanban.
          </p>
          <Link
            to="/register"
            className="mt-6 inline-block rounded bg-slate-900 px-4 py-2 text-white"
          >
            Đăng ký
          </Link>
        </section>

        <section id="doi-ngu">
          <h2 className="text-2xl font-semibold">Đội ngũ phát triển</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            <li>[LE NGOC TRAM ANH] · [LEADER+DEV]</li>
            <li>[VO NGOC BAO AN] · [DEV+TEST]</li>
          </ul>
        </section>

        <section id="lien-he">
          <h2 className="text-2xl font-semibold">Liên hệ</h2>
          <p className="mt-4">
            Gửi câu hỏi hoặc góp ý cho nhóm qua{' '}
            <a href="mailto:letramanh2182005@gmail.com" className="underline">
              letramanh2182005@gmail.com
            </a>.
          </p>
        </section>
      </main>
    </div>
  )
}

export default Home