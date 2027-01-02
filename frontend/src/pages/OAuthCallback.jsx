import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { saveToken } from "../utils/token";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const request = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    // Dùng lại cùng request khi StrictMode chạy effect lần thứ hai.
    if (!request.current) {
      request.current = axiosClient.post(
        "/api/auth/oauth/complete",
        {},
        {
          withCredentials: true,
        },
      );
    }

    request.current
      .then(({ data }) => {
        if (!active) return;

        saveToken(data.token);
        navigate(data.user.role === "admin" ? "/admin" : "/dashboard", {
          replace: true,
        });
      })
      .catch((err) => {
        if (!active) return;

        setError(err.response?.data?.message || "Đăng nhập Google thất bại.");
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div>
      <p>{error || "Đang hoàn tất đăng nhập Google…"}</p>
      {error && <Link to="/login">Quay lại đăng nhập</Link>}
    </div>
  );
}
