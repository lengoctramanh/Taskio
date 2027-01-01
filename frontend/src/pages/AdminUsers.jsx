import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";

import {
  getAdminUsers,
  updateUserStatus,
  updateUserRole,
  updateUserProfile,
} from "../api/adminApi";
export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  useEffect(() => {
    let active = true;

    Promise.all([getAdminUsers(), axiosClient.get("/api/auth/me")])
      .then(([usersResponse, meResponse]) => {
        if (active) {
          setUsers(usersResponse.data.data);
          setCurrentUserId(meResponse.data.user.id);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.status === 403
              ? "Bạn không có quyền quản trị."
              : "Không thể tải danh sách người dùng.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);
  const filteredUsers =
    roleFilter === "all"
      ? users
      : users.filter((user) => user.role === roleFilter);
  async function handleToggleStatus(user) {
    if (updatingUserId !== null) return;

    const nextStatus = user.status === "blocked" ? "active" : "blocked";

    setActionError("");
    setUpdatingUserId(user.id);

    try {
      const response = await updateUserStatus(user.id, nextStatus);
      const updatedUser = response.data.user;

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === updatedUser.id ? updatedUser : item,
        ),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Không thể cập nhật trạng thái người dùng.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }
  async function handleToggleRole(user) {
    if (updatingUserId !== null) return;

    const nextRole = user.role === "admin" ? "user" : "admin";
    const confirmed = window.confirm(
      `Bạn muốn đổi quyền của ${user.email} thành ${nextRole}?`,
    );
    if (!confirmed) return;

    setActionError("");
    setUpdatingUserId(user.id);

    try {
      const response = await updateUserRole(user.id, nextRole);
      const updatedUser = response.data.user;

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === updatedUser.id ? updatedUser : item,
        ),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Không thể đổi quyền người dùng.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }
  function handleStartEdit(user) {
    setActionError("");
    setEditForm({
      id: user.id,
      name: user.name,
      avatar: user.avatar ?? "",
    });
  }

  function handleEditChange(event) {
    const { name, value } = event.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    if (!editForm || updatingUserId !== null) return;

    const name = editForm.name.trim();
    if (!name) {
      setActionError("Tên hiển thị không được để trống.");
      return;
    }

    setActionError("");
    setUpdatingUserId(editForm.id);

    try {
      const response = await updateUserProfile(editForm.id, {
        name,
        avatar: editForm.avatar.trim() || null,
      });

      const updatedUser = response.data.user;
      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === updatedUser.id ? updatedUser : user,
        ),
      );
      setEditForm(null);
    } catch (error) {
      setActionError(
        error.response?.data?.message || "Không thể cập nhật hồ sơ người dùng.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }
  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Quản lý người dùng</h1>

      {loading && <p role="status">Đang tải danh sách…</p>}
      {error && <p role="alert">{error}</p>}
      <label htmlFor="role-filter" className="mr-2 font-medium">
        Lọc theo quyền
      </label>

      <select
        id="role-filter"
        value={roleFilter}
        onChange={(event) => setRoleFilter(event.target.value)}
        className="mb-4 rounded border px-3 py-2"
      >
        <option value="all">Tất cả</option>
        <option value="user">Users</option>
        <option value="admin">Admin</option>
      </select>
      {actionError && (
        <p role="alert" className="mb-3 text-red-700">
          {actionError}
        </p>
      )}
      {editForm && (
  <form
    onSubmit={handleSaveProfile}
    className="mb-4 space-y-3 rounded border bg-white p-4"
  >
    <h2 className="font-semibold">Sửa hồ sơ người dùng</h2>

    <label className="block">
      Tên hiển thị
      <input
        name="name"
        value={editForm.name}
        onChange={handleEditChange}
        required
        className="mt-1 block w-full rounded border px-3 py-2"
      />
    </label>

    <label className="block">
      URL ảnh đại diện
      <input
        type="url"
        name="avatar"
        value={editForm.avatar}
        onChange={handleEditChange}
        className="mt-1 block w-full rounded border px-3 py-2"
      />
    </label>

    <div className="flex gap-2">
      <button
        type="submit"
        disabled={updatingUserId !== null}
        className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
      >
        {updatingUserId === editForm.id ? "Đang lưu…" : "Lưu"}
      </button>
      <button
        type="button"
        disabled={updatingUserId !== null}
        onClick={() => {
          setEditForm(null);
          setActionError("");
        }}
        className="rounded border px-3 py-2"
      >
        Hủy
      </button>
    </div>
  </form>
)}
      {!loading && !error && (
        
        <table className="w-full text-left [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
          <thead>
            <tr>
              <th>Tên</th>
              <th>Email</th>
              <th>Quyền</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              const isUpdating = updatingUserId === user.id;

              return (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.status}</td>
                  <td>
                    {isCurrentUser ? (
                      <span className="text-sm font-medium text-slate-600">
                        Tài khoản của bạn
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          disabled={updatingUserId !== null}
                          className="rounded border px-3 py-1 disabled:opacity-50"
                        >
                          {user.status === "blocked" ? "Mở khóa" : "Khóa"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleRole(user)}
                          disabled={updatingUserId !== null}
                          className="rounded border px-3 py-1 disabled:opacity-50"
                        >
                          {user.role === "admin"
                            ? "Hạ quyền về User"
                            : "Cấp quyền Admin"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(user)}
                          disabled={updatingUserId !== null}
                          className="rounded border px-3 py-1 disabled:opacity-50"
                        >
                          Sửa
                        </button>

                        {isUpdating && (
                          <span
                            role="status"
                            className="text-sm text-slate-600"
                          >
                            Đang cập nhật…
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        
      )}
    </section>
    
  );
}
