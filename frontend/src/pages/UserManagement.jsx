import { useEffect, useState } from "react";
import { Search, Trash2, Users } from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import DashboardLayout from "../components/DashboardLayout";
import EmptyState from "../components/EmptyState";
import SkeletonCard from "../components/SkeletonCard";
import { useAuth } from "../context/AuthContext";
import {
  deleteAdminUser,
  fetchAdminUsers,
  updateAdminUserRole,
} from "../services/adminService";

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        const data = await fetchAdminUsers();
        setUsers(data.users || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load users.");
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setError("");
    setMessage("");
    try {
      const data = await updateAdminUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? data.user : u))
      );
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError("");
    setMessage("");
    try {
      setDeleting(true);
      const data = await deleteAdminUser(deleteTarget._id);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      setMessage(data.message);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      role="admin"
      title="Users"
      subtitle="View all registered accounts, adjust roles, or remove users."
    >
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card table-section-card">
        <div className="table-toolbar">
          <h2>All users ({filteredUsers.length})</h2>
          <div className="table-search-box">
            <Search size={15} className="navbar-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search users"
              placeholder="Search name, email or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonCard count={2} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try clearing your search query."
            icon={Users}
          />
        ) : (
          <div className="table-scroll">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Sign-in method</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = u._id === currentUser?.id;

                  return (
                    <tr key={u._id}>
                      <td>
                        <strong>{u.name}</strong>
                      </td>
                      <td>{u.email}</td>
                      <td>{u.githubId ? "GitHub OAuth" : "Email & password"}</td>
                      <td>
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            handleRoleChange(u._id, e.target.value)
                          }
                          className="inline-role-select"
                        >
                          <option value="user">User</option>
                          <option value="organizer">Organizer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteTarget(u)}
                          className="btn btn-danger btn-sm"
                          aria-label={isSelf ? "Current admin" : `Delete ${u.name}`}
                        >
                          {isSelf ? (
                            "Current admin"
                          ) : (
                            <>
                              <Trash2 size={14} aria-hidden="true" /> Delete
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user?"
        message={`Remove "${deleteTarget?.name}" (${deleteTarget?.email}) and all their bookings?`}
        confirmLabel="Delete user"
        cancelLabel="Cancel"
        danger={true}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
