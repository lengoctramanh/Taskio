import { Outlet } from 'react-router-dom'

function AuthLayout() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-linear-to-br from-indigo-100 via-slate-50 to-violet-100 px-4 py-6 sm:py-10">
      <Outlet />
    </div>
  )
}

export default AuthLayout
