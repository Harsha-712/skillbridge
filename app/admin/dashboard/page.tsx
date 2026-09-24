"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  GraduationCap,
  Briefcase,
  School,
  ShieldCheck,
  Code2,
  FileText,
  BarChart3,
  LogOut,
  Activity,
  Building2,
  X,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type Summary = {
  totalUsers: number;
  totalStudents: number;
  totalRecruiters: number;
  totalFaculty: number;
  totalAdmins: number;
  totalSkills: number;
  totalJobRoles: number;
  totalResumes: number;
  totalAnalyses: number;
  totalRecruiterJobs: number;
  activeJobs: number;
  closedJobs: number;
  averageReadiness: number;
};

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

type RoleDistribution = {
  role: string;
  count: number;
};

export default function AdminDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [summary, setSummary] = useState<Summary>({
    totalUsers: 0,
    totalStudents: 0,
    totalRecruiters: 0,
    totalFaculty: 0,
    totalAdmins: 0,
    totalSkills: 0,
    totalJobRoles: 0,
    totalResumes: 0,
    totalAnalyses: 0,
    totalRecruiterJobs: 0,
    activeJobs: 0,
    closedJobs: 0,
    averageReadiness: 0,
  });

  const [roleDistribution, setRoleDistribution] =
    useState<RoleDistribution[]>([]);

  const [recentUsers, setRecentUsers] =
    useState<User[]>([]);

  const [selectedUser, setSelectedUser] =
    useState<User | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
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
        if (response.status === 403) {
          setError(
            "You do not have administrator access."
          );
        } else {
          setError(
            result.error ||
              "Unable to load admin dashboard."
          );
        }

        return;
      }

      setSummary(result.summary || {});
      setRoleDistribution(
        result.roleDistribution || []
      );
      setRecentUsers(result.recentUsers || []);
    } catch (error) {
      console.error(error);

      setError(
        "Unable to connect to the admin analytics service."
      );
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  function roleLabel(role: string) {
    return role
      .charAt(0)
      .toUpperCase() + role.slice(1);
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
            Loading admin dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 max-w-md w-full text-center">
          <ShieldCheck
            className="mx-auto text-red-500"
            size={48}
          />

          <h1 className="text-xl font-bold text-slate-900 mt-4">
            Admin Access Required
          </h1>

          <p className="text-slate-600 mt-2">
            {error}
          </p>

          <button
            onClick={() => router.push("/login")}
            className="mt-6 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Login
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* HEADER */}

      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ShieldCheck
                  size={25}
                  className="text-blue-600"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold">
                  SkillBridge Admin
                </h1>

                <p className="text-sm text-slate-500">
                  System Administration Dashboard
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* WELCOME */}

        <div className="mb-8">
          <h2 className="text-2xl font-bold">
            System Overview
          </h2>

          <p className="text-slate-500 mt-1">
            Monitor users, skills, job roles and platform
            activity.
          </p>
        </div>

        {/* STAT CARDS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Users"
            value={summary.totalUsers}
            icon={<Users size={22} />}
          />

          <StatCard
            title="Students"
            value={summary.totalStudents}
            icon={<GraduationCap size={22} />}
          />

          <StatCard
            title="Recruiters"
            value={summary.totalRecruiters}
            icon={<Briefcase size={22} />}
          />

          <StatCard
            title="Faculty"
            value={summary.totalFaculty}
            icon={<School size={22} />}
          />

          <StatCard
            title="Admin Users"
            value={summary.totalAdmins}
            icon={<ShieldCheck size={22} />}
          />

          <StatCard
            title="Skills"
            value={summary.totalSkills}
            icon={<Code2 size={22} />}
          />

          <StatCard
            title="Job Roles"
            value={summary.totalJobRoles}
            icon={<Building2 size={22} />}
          />

          <StatCard
            title="Resumes"
            value={summary.totalResumes}
            icon={<FileText size={22} />}
          />
        </div>

        {/* SECONDARY STATS */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          <InfoCard
            title="Skill Gap Analyses"
            value={summary.totalAnalyses}
            icon={<BarChart3 size={22} />}
          />

          <InfoCard
            title="Recruiter Jobs"
            value={summary.totalRecruiterJobs}
            icon={<Briefcase size={22} />}
          />

          <InfoCard
            title="Average Readiness"
            value={`${summary.averageReadiness}%`}
            icon={<Activity size={22} />}
          />
        </div>

        {/* JOB STATUS */}

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mt-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold">
                Recruiter Job Status
              </h2>

              <p className="text-sm text-slate-500">
                Current job posting activity
              </p>
            </div>

            <Briefcase className="text-slate-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="border border-slate-200 rounded-lg p-5">
              <p className="text-sm text-slate-500">
                Active Jobs
              </p>

              <p className="text-3xl font-bold text-green-600 mt-2">
                {summary.activeJobs}
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-5">
              <p className="text-sm text-slate-500">
                Closed Jobs
              </p>

              <p className="text-3xl font-bold text-slate-700 mt-2">
                {summary.closedJobs}
              </p>
            </div>
          </div>
        </div>

        {/* USER DISTRIBUTION */}

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mt-6">
          <div className="flex items-center gap-3 mb-6">
            <Users className="text-blue-600" />

            <div>
              <h2 className="text-lg font-semibold">
                User Distribution
              </h2>

              <p className="text-sm text-slate-500">
                Platform users by account type
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {roleDistribution.map((item) => (
              <div
                key={item.role}
                className="border border-slate-200 rounded-lg p-5"
              >
                <p className="text-sm text-slate-500">
                  {item.role}
                </p>

                <p className="text-3xl font-bold mt-2">
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* RECENT USERS */}

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Recent Users
              </h2>

              <p className="text-sm text-slate-500">
                Recently registered platform users
              </p>
            </div>

            <button
              onClick={() =>
                router.push("/admin/users")
              }
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Manage Users →
            </button>
          </div>

          {recentUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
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
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {recentUsers.map((user) => (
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

                      <td className="px-6 py-4">
                        <button
                          onClick={() =>
                            setSelectedUser(user)
                          }
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* MANAGEMENT CARDS */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          <ManagementCard
            icon={<Users size={24} />}
            title="User Management"
            description="View and manage student, recruiter, faculty and admin accounts."
            button="Manage Users"
            onClick={() =>
              router.push("/admin/users")
            }
          />

          <ManagementCard
            icon={<Briefcase size={24} />}
            title="Job Role Management"
            description="Manage the job roles available for SkillBridge analysis."
            button="Manage Job Roles"
            onClick={() =>
              router.push("/admin/job-roles")
            }
          />

          <ManagementCard
            icon={<Code2 size={24} />}
            title="Skill Management"
            description="Manage skills and categories used by the platform."
            button="Manage Skills"
            onClick={() =>
              router.push("/admin/skills")
            }
          />
        </div>
      </div>

      {/* USER MODAL */}

      {selectedUser && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                User Details
              </h2>

              <button
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <Detail
                label="Name"
                value={selectedUser.fullName}
              />

              <Detail
                label="Email"
                value={selectedUser.email}
              />

              <Detail
                label="Role"
                value={roleLabel(
                  selectedUser.role
                )}
              />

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
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <p className="text-3xl font-bold mt-2">
            {value}
          </p>
        </div>

        <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
          {icon}
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-slate-100 rounded-lg text-slate-600">
          {icon}
        </div>

        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <p className="text-2xl font-bold mt-1">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function ManagementCard({
  icon,
  title,
  description,
  button,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  button: string;
  onClick: () => void;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="p-3 bg-blue-50 rounded-lg text-blue-600 w-fit">
        {icon}
      </div>

      <h3 className="text-lg font-semibold mt-5">
        {title}
      </h3>

      <p className="text-sm text-slate-500 mt-2 min-h-[48px]">
        {description}
      </p>

      <button
        onClick={onClick}
        className="mt-5 w-full py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
      >
        {button}
      </button>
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

      <p className="text-sm font-medium text-slate-800 mt-1">
        {value || "Not Specified"}
      </p>
    </div>
  );
}