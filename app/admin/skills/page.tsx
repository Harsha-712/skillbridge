"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  Brain,
  X,
  Search,
} from "lucide-react";

type Skill = {
  id: number;
  name: string;
  category: string | null;
};

export default function SkillsPage() {
  const router = useRouter();

  const [skills, setSkills] = useState<Skill[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");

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

  async function loadSkills() {
    setLoading(true);

    const session = await getSession();

    if (!session) return;

    try {
      const response = await fetch("/api/admin/skills", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to load skills");
        return;
      }

      setSkills(result.skills || []);
    } catch {
      alert("Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSkills();
  }, []);

  const filteredSkills = skills.filter((skill) => {
    const value = search.toLowerCase();

    return (
      skill.name.toLowerCase().includes(value) ||
      (skill.category || "").toLowerCase().includes(value)
    );
  });

  function openAddModal() {
    setEditingSkill(null);
    setName("");
    setCategory("");
    setShowModal(true);
  }

  function openEditModal(skill: Skill) {
    setEditingSkill(skill);
    setName(skill.name);
    setCategory(skill.category || "");
    setShowModal(true);
  }

  async function saveSkill() {
    if (!name.trim()) {
      alert("Please enter a skill name");
      return;
    }

    setSaving(true);

    const session = await getSession();

    if (!session) {
      setSaving(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/skills", {
        method: editingSkill ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          id: editingSkill?.id,
          name: name.trim(),
          category: category.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to save skill");
        return;
      }

      setShowModal(false);
      await loadSkills();
    } catch {
      alert("Unable to connect to the server");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSkill(id: number) {
    const confirmed = confirm(
      "Are you sure you want to delete this skill?"
    );

    if (!confirmed) return;

    const session = await getSession();

    if (!session) return;

    try {
      const response = await fetch("/api/admin/skills", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Failed to delete skill");
        return;
      }

      await loadSkills();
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
                <Brain size={24} />
              </div>

              <div>
                <h1 className="text-3xl font-bold text-slate-900">
                  Skill Management
                </h1>

                <p className="mt-1 text-slate-600">
                  Manage skills used by SkillBridge.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-800"
          >
            <Plus size={18} />
            Add Skill
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Skills
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {skills.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Categories
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {
                new Set(
                  skills
                    .map((skill) => skill.category)
                    .filter(Boolean)
                ).size
              }
            </p>
          </div>

        </div>

        <div className="mb-6 flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-sm">

          <Search
            size={19}
            className="text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills or categories..."
            className="w-full outline-none"
          />

        </div>

        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">

          <div className="border-b px-6 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              Skills
            </h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              Loading skills...
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              No skills found.
            </div>
          ) : (
            <div className="divide-y">

              {filteredSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-center justify-between gap-5 p-5"
                >

                  <div className="flex items-center gap-4">

                    <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                      <Brain size={18} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {skill.name}
                      </h3>

                      <p className="text-sm text-slate-500">
                        {skill.category || "Uncategorized"}
                      </p>
                    </div>

                  </div>

                  <div className="flex gap-2">

                    <button
                      onClick={() => openEditModal(skill)}
                      className="rounded-lg border px-3 py-2 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deleteSkill(skill.id)}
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
                {editingSkill
                  ? "Edit Skill"
                  : "Add Skill"}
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
                  Skill Name
                </label>

                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Example: Kubernetes"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Category
                </label>

                <input
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value)
                  }
                  placeholder="Example: DevOps"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-slate-900"
                />
              </div>

              <button
                onClick={saveSkill}
                disabled={saving}
                className="w-full rounded-xl bg-slate-900 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingSkill
                  ? "Update Skill"
                  : "Create Skill"}
              </button>

            </div>
          </div>
        </div>
      )}

    </main>
  );
}