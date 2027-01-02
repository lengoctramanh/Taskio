import { Link } from "react-router-dom";

function AuthForm({ title, onSubmit, children }) {
  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-[30rem] rounded-3xl border border-indigo-100 bg-white p-6 shadow-[0_20px_70px_-24px_#312e8140] sm:p-9"
    >
      <header className="mb-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-2.5 rounded-md text-lg font-bold tracking-tight text-indigo-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        >
          <span aria-hidden="true" className="flex size-9 items-start justify-center gap-0.5 rounded-xl bg-indigo-600 pt-2.5">
            <span className="h-4 w-1 rounded-full bg-white" />
            <span className="h-2.5 w-1 rounded-full bg-indigo-200" />
            <span className="h-3.5 w-1 rounded-full bg-white" />
          </span>
          Taskio
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">{title}</h1>
      </header>
      {children}
    </form>
  );
}

export default AuthForm;
