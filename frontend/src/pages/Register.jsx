import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import AuthForm from "../components/AuthForm";
import OAuthButtons from "../components/OAuthButtons";
import PasswordField from "../components/PasswordField";

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setSubmitting(true);
    try {
      await axiosClient.post("/api/auth/register", form);
      navigate("/login");
    } catch (error) {
      setError(
        error.response?.data?.message || "Không thể đăng ký. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthForm title="Tạo tài khoản" onSubmit={handleSubmit}>
      <div className="mb-4 grid gap-3.5">
        <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
          Họ tên
          <input
            name="name"
            autoComplete="name"
            placeholder="Tên của bạn"
            value={form.name}
            onChange={handleChange}
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            value={form.email}
            onChange={handleChange}
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-950 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <PasswordField
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
        />
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="min-h-12 w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default disabled:opacity-50"
      >
        {submitting ? "Đang đăng ký…" : "Đăng ký"}
      </button>

      <OAuthButtons />

      <p className="mt-5 text-center text-sm text-slate-600">
        Đã có tài khoản?{" "}
        <Link to="/login" className="rounded-sm font-semibold text-indigo-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
          Đăng nhập
        </Link>
      </p>
    </AuthForm>
  );
}

export default Register;
