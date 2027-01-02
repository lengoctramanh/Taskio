import { useId, useState } from "react";

function PasswordField({ autoComplete, value, onChange }) {
  const inputId = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-semibold text-slate-800">
        Mật khẩu
      </label>
      <div className="relative">
        <input
          id={inputId}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder="Nhập mật khẩu"
          value={value}
          onChange={onChange}
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-14 pl-3.5 text-base text-slate-950 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 [&::-ms-reveal]:hidden"
        />
        <button
          type="button"
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-controls={inputId}
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0.5 right-0.5 grid w-11 cursor-pointer place-items-center rounded-lg text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
          >
            {visible ? (
              <>
                <path d="m3 3 18 18M10.7 10.7a1.8 1.8 0 0 0 2.6 2.6" />
                <path d="M6.3 6.3A13.9 13.9 0 0 0 2 12s3.6 6 10 6a10 10 0 0 0 5.7-1.7M9.8 6.2A10.6 10.6 0 0 1 12 6c6.4 0 10 6 10 6a13 13 0 0 1-2.3 2.8" />
              </>
            ) : (
              <>
                <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
                <circle cx="12" cy="12" r="2.5" />
              </>
            )}
          </svg>
        </button>
      </div>
    </div>
  );
}

export default PasswordField;
