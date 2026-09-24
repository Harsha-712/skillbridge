"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  Briefcase,
  X,
} from "lucide-react";

type JobRole = {
  id: number;
  title: string;
  description: string | null;
};

export default function JobRolesPage() {
  const router = useRouter();

  const [roles, setRoles] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<JobRole | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  async function getSession() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/login");
      return null;
    }

    return session;
  }

  async function loadRoles() {
    setLoading(true);

    const session = await getSession();

    if (!session) return;

    try {
      const response = await fetch("/api/admin/job-roles", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to load job roles");
        return;
      }

      setRoles(result.jobRoles || []);
    } catch {
      alert("Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRoles();
  }, []);

  function openAddModal() {
    setEditingRole(null);
    setTitle("");
    setDescription("");
    setShowModal(true);
  }

  function openEditModal(role: JobRole) {
    setEditingRole(role);
    setTitle(role.title);
    setDescription(role.description || "");
    setShowModal(true);
  }

  async function saveRole() {
    if (!title.trim()) {
      alert("Please enter a job role title");
      return;
    }

    setSaving(true);

    const session = await getSession();

    if (!session) {
      setSaving(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/job-roles", {
        method: editingRole ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          id: editingRole?.id,
          title: title.trim(),
          description: description.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to save job role");
        return;
      }

      setShowModal(false);
      await loadRoles();
    } catch {
      alert("Unable to connect to the server");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRole(id: number) {
    const confirmed = confirm(
      "Are you sure you want to delete this job role?"
    );

    if (!confirmed) return;

    const session = await getSession();

    if (!session) return;

    try {
      const response = await fetch("/api/admin/job-roles", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to delete job role");
        return;
      }

      await loadRoles();
    } catch {
      alert("Unable to connect to the server");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div>
            <button
              onClick={() => router.push("/admin/dashboard")}
              className="mb-4 flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft size={17} />
              Back to Admin Dashboard
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-900 p-3 text-white">
                <Briefcase size={24} />
              </div>

              <div>
                <h1 className="text-3xl font-bold text-slate-900">
                  Job Role Management
                </h1>

                <p className="mt-1 text-slate-600">
                  Manage job roles used throughout SkillBridge.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-800"
          >
            <Plus size={18} />
            Add Job Role
          </button>
        </div>

        <div className="mb-6 rounded-2xl border bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Total Job Roles
          </p>

          <p className="mt-2 text-3xl font-bold text-slate-900">
            {roles.length}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">

          <div className="border-b px-6 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              Available Job Roles
            </h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              Loading job roles...
            </div>
          ) : roles.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              No job roles found.
            </div>
          ) : (
            <div className="divide-y">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {role.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {role.description ||
                        "No description available."}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(role)}
                      className="rounded-lg border px-3 py-2 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deleteRole(role.id)}
                      className="rounded-lg border px-3 py-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b p-6">

              <h2 className="text-xl font-bold text-slate-900">
                {editingRole
                  ? "Edit Job Role"
                  : "Add Job Role"}
              </h2>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>

            </div>

            <div className="space-y-5 p-6">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Job Role Title
                </label>

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Example: Cloud Engineer"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  rows={4}
                  placeholder="Describe the job role..."
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-slate-900"
                />
              </div>

              <button
                onClick={saveRole}
                disabled={saving}
                className="w-full rounded-xl bg-slate-900 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingRole
                  ? "Update Job Role"
                  : "Create Job Role"}
              </button>

            </div>
          </div>
        </div>
      )}
    </main>
  );
}