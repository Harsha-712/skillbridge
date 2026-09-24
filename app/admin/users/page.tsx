"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  ArrowLeft,
  Search,
  X,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  School,
  Trash2,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  college: string;
  degree: string;
  department: string;
  graduationYear: number | null;
  createdAt: string;
};

type FilterRole =
  | "all"
  | "student"
  | "recruiter"
  | "faculty"
  | "admin";

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] =
    useState<User[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] =
    useState<FilterRole>("all");

  const [selectedUser, setSelectedUser] =
    useState<User | null>(null);

  const [updatingUser, setUpdatingUser] =
    useState<string | null>(null);

  const [deletingUser, setDeletingUser] =
    useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    let result = [...users];

    if (roleFilter !== "all") {
      result = result.filter(
        (user) => user.role === roleFilter
      );
    }

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter(
        (user) =>
          user.fullName
            .toLowerCase()
            .includes(query) ||
          user.email
            .toLowerCase()
            .includes(query) ||
          user.department
            .toLowerCase()
            .includes(query) ||
          user.college
            .toLowerCase()
            .includes(query)
      );
    }

    setFilteredUsers(result);
  }, [users, search, roleFilter]);

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        "/api/admin/analytics",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setError(
          result.error ||
            "Unable to load users."
        );
        return;
      }

      setUsers(result.users || []);
    } catch (error) {
      console.error(error);

      setError(
        "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateRole(
    userId: string,
    newRole: string
  ) {
    try {
      setUpdatingUser(userId);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        "/api/admin/users",
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            role: newRole,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        alert(
          result.error ||
            "Unable to update user role."
        );
        return;
      }

      setUsers((current) =>
        current.map((user) =>
          user.id === userId
            ? {
                ...user,
                role: newRole,
              }
            : user
        )
      );

      if (
        selectedUser &&
        selectedUser.id === userId
      ) {
        setSelectedUser({
          ...selectedUser,
          role: newRole,
        });
      }
    } catch (error) {
      console.error(error);

      alert(
        "Unable to update the user role."
      );
    } finally {
      setUpdatingUser(null);
    }
  }

  async function deleteUser(user: User) {
    if (
      !confirm(
        `Are you sure you want to delete ${user.fullName || user.email}?`
      )
    ) {
      return;
    }

    if (user.role === "admin") {
      alert(
        "Admin accounts cannot be deleted from this page."
      );
      return;
    }

    try {
      setDeletingUser(user.id);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        "/api/admin/users",
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: user.id,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        alert(
          result.error ||
            "Unable to delete user."
        );
        return;
      }

      setUsers((current) =>
        current.filter(
          (item) => item.id !== user.id
        )
      );

      setSelectedUser(null);
    } catch (error) {
      console.error(error);

      alert("Unable to delete user.");
    } finally {
      setDeletingUser(null);
    }
  }

  function roleLabel(role: string) {
    return (
      role.charAt(0).toUpperCase() +
      role.slice(1)
    );
  }

  function roleBadge(role: string) {
    if (role === "student") {
      return "bg-blue-100 text-blue-700";
    }

    if (role === "recruiter") {
      return "bg-purple-100 text-purple-700";
    }

    if (role === "faculty") {
      return "bg-green-100 text-green-700";
    }

    if (role === "admin") {
      return "bg-red-100 text-red-700";
    }

    return "bg-slate-100 text-slate-700";
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto" />

          <p className="mt-4 text-slate-600">
            Loading users...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md w-full">
          <ShieldCheck
            size={48}
            className="mx-auto text-red-500"
          />

          <h1 className="text-xl font-bold mt-4">
            Unable to Load Users
          </h1>

          <p className="text-slate-500 mt-2">
            {error}
          </p>

          <button
            onClick={() =>
              router.push("/admin/dashboard")
            }
            className="mt-6 px-5 py-2.5 bg-blue-600 text-white rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <button
            onClick={() =>
              router.push("/admin/dashboard")
            }
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 mb-4"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Users
                size={25}
                className="text-blue-600"
              />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                User Management
              </h1>

              <p className="text-sm text-slate-500">
                View and manage SkillBridge users
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* FILTERS */}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search by name, email, college or department..."
                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(
                  e.target.value as FilterRole
                )
              }
              className="px-4 py-3 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">
                All Roles
              </option>

              <option value="student">
                Students
              </option>

              <option value="recruiter">
                Recruiters
              </option>

              <option value="faculty">
                Faculty
              </option>

              <option value="admin">
                Admins
              </option>
            </select>
          </div>
        </div>

        {/* SUMMARY */}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <SummaryCard
            title="Total"
            value={users.length}
            icon={<Users size={20} />}
          />

          <SummaryCard
            title="Students"
            value={
              users.filter(
                (u) => u.role === "student"
              ).length
            }
            icon={
              <GraduationCap size={20} />
            }
          />

          <SummaryCard
            title="Recruiters"
            value={
              users.filter(
                (u) => u.role === "recruiter"
              ).length
            }
            icon={
              <Briefcase size={20} />
            }
          />

          <SummaryCard
            title="Faculty"
            value={
              users.filter(
                (u) => u.role === "faculty"
              ).length
            }
            icon={<School size={20} />}
          />
        </div>

        {/* TABLE */}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200">
            <h2 className="font-semibold">
              Platform Users
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Showing {filteredUsers.length} of{" "}
              {users.length} users
            </p>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              No users found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-semibold text-slate-600">
                      User
                    </th>

                    <th className="text-left px-6 py-4 text-sm font-semibold text-slate-600">
                      Role
                    </th>

                    <th className="text-left px-6 py-4 text-sm font-semibold text-slate-600">
                      Department
                    </th>

                    <th className="text-left px-6 py-4 text-sm font-semibold text-slate-600">
                      College
                    </th>

                    <th className="text-left px-6 py-4 text-sm font-semibold text-slate-600">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <p className="font-medium">
                          {user.fullName ||
                            "Unnamed User"}
                        </p>

                        <p className="text-sm text-slate-500">
                          {user.email}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${roleBadge(
                            user.role
                          )}`}
                        >
                          {roleLabel(user.role)}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {user.department}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {user.college}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              setSelectedUser(user)
                            }
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            View
                          </button>

                          {user.role !==
                            "admin" && (
                            <button
                              onClick={() =>
                                deleteUser(user)
                              }
                              disabled={
                                deletingUser ===
                                user.id
                              }
                              className="text-red-500 hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2
                                size={18}
                              />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* USER DETAILS MODAL */}

      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">
                  User Details
                </h2>

                <p className="text-sm text-slate-500">
                  Manage account information
                </p>
              </div>

              <button
                onClick={() =>
                  setSelectedUser(null)
                }
                className="p-2 hover:bg-slate-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <Detail
                label="Name"
                value={
                  selectedUser.fullName ||
                  "Unnamed User"
                }
              />

              <Detail
                label="Email"
                value={selectedUser.email}
              />

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Role
                </p>

                <select
                  value={selectedUser.role}
                  disabled={
                    selectedUser.role ===
                      "admin" ||
                    updatingUser ===
                      selectedUser.id
                  }
                  onChange={(e) =>
                    updateRole(
                      selectedUser.id,
                      e.target.value
                    )
                  }
                  className="mt-2 w-full px-4 py-3 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="student">
                    Student
                  </option>

                  <option value="recruiter">
                    Recruiter
                  </option>

                  <option value="faculty">
                    Faculty
                  </option>

                  <option value="admin">
                    Admin
                  </option>
                </select>

                {selectedUser.role ===
                  "admin" && (
                  <p className="text-xs text-slate-500 mt-2">
                    Admin accounts cannot be changed
                    from this page.
                  </p>
                )}
              </div>

              <Detail
                label="College"
                value={selectedUser.college}
              />

              <Detail
                label="Degree"
                value={selectedUser.degree}
              />

              <Detail
                label="Department"
                value={selectedUser.department}
              />

              <Detail
                label="Graduation Year"
                value={
                  selectedUser.graduationYear
                    ? String(
                        selectedUser.graduationYear
                      )
                    : "Not Specified"
                }
              />

              <button
                onClick={() =>
                  setSelectedUser(null)
                }
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <p className="text-2xl font-bold mt-1">
            {value}
          </p>
        </div>

        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
          {icon}
        </div>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium text-slate-800">
        {value || "Not Specified"}
      </p>
    </div>
  );
}