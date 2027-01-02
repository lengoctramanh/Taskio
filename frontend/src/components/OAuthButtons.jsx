const providers = [
  {
    id: "google",
    name: "Google",
    logo: "oauth-google.png",
  },
  {
    id: "github",
    name: "GitHub",
    logo: "oauth-github.svg",
  },
];

function OAuthButtons() {
  return (
    <div className="mt-4 grid gap-2.5">
      <div className="mb-1 flex items-center gap-3 text-xs font-medium text-slate-500">
        <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
        hoặc
        <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
      </div>
      {providers.map(({ id, name, logo }) => (
        <button
          key={id}
          type="button"
          className="grid min-h-12 w-full cursor-pointer grid-cols-[1.5rem_1fr_1.5rem] items-center gap-2.5 rounded-xl border border-slate-400 bg-white px-3 py-2 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:bg-slate-100"
          onClick={() => {
            const url = new URL(`/api/auth/${id}/start`, import.meta.env.VITE_API_URL);
            window.location.assign(url.href);
          }}
        >
          <img
            src={`${import.meta.env.BASE_URL}${logo}`}
            alt=""
            width="22"
            height="22"
            className="size-[22px] justify-self-center object-contain"
          />
          <span>Tiếp tục với {name}</span>
        </button>
      ))}
    </div>
  );
}

export default OAuthButtons;
