"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Skill = {
  id: number;
  name: string;
  category: string | null;
};

type StudentSkill = {
  skill_id: number;
  proficiency: number;
};

export default function StudentSkills() {
  const router = useRouter();

  const [skills, setSkills] = useState<Skill[]>([]);
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSkills() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "student") {
        router.replace("/");
        return;
      }

      const { data: skillData } = await supabase
        .from("skills")
        .select("id, name, category")
        .order("name");

      const { data: studentData } = await supabase
        .from("student_skills")
        .select("skill_id, proficiency")
        .eq("student_id", user.id);

      setSkills(skillData || []);

      const existing: Record<number, number> = {};

      (studentData || []).forEach((item: StudentSkill) => {
        existing[item.skill_id] = item.proficiency;
      });

      setSelected(existing);
      setLoading(false);
    }

    loadSkills();
  }, [router]);

  function toggleSkill(id: number) {
    setSelected((prev) => {
      const copy = { ...prev };

      if (copy[id]) {
        delete copy[id];
      } else {
        copy[id] = 1;
      }

      return copy;
    });
  }

  function changeProficiency(id: number, value: number) {
    setSelected((prev) => ({
      ...prev,
      [id]: value,
    }));
  }

  async function saveSkills() {
    setSaving(true);
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { error: deleteError } = await supabase
      .from("student_skills")
      .delete()
      .eq("student_id", user.id);

    if (deleteError) {
      setMessage(deleteError.message);
      setSaving(false);
      return;
    }

    const rows = Object.entries(selected).map(([skill_id, proficiency]) => ({
      student_id: user.id,
      skill_id: Number(skill_id),
      proficiency,
    }));

    if (rows.length > 0) {
      const { error } = await supabase
        .from("student_skills")
        .insert(rows);

      if (error) {
        setMessage(error.message);
        setSaving(false);
        return;
      }
    }

    setMessage("Skills saved successfully!");
    setSaving(false);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Loading skills...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() => router.push("/student/dashboard")}
          className="mb-6 text-sm font-semibold text-blue-600"
        >
          ← Back to Dashboard
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold text-slate-900">
            My Skills
          </h1>

          <p className="mt-2 text-slate-500">
            Select your technical skills and set your proficiency level.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">

            {skills.map((skill) => {
              const isSelected = selected[skill.id] !== undefined;

              return (
                <div
                  key={skill.id}
                  className={`rounded-xl border p-5 ${
                    isSelected
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 bg-white"
                  }`}
                >

                  <div className="flex items-center justify-between">

                    <label className="flex cursor-pointer items-center gap-3">

                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSkill(skill.id)}
                        className="h-5 w-5"
                      />

                      <div>
                        <p className="font-semibold text-slate-900">
                          {skill.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {skill.category}
                        </p>
                      </div>

                    </label>

                    {isSelected && (
                      <select
                        value={selected[skill.id]}
                        onChange={(e) =>
                          changeProficiency(
                            skill.id,
                            Number(e.target.value)
                          )
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2"
                      >
                        <option value={1}>Beginner</option>
                        <option value={2}>Basic</option>
                        <option value={3}>Intermediate</option>
                        <option value={4}>Advanced</option>
                        <option value={5}>Expert</option>
                      </select>
                    )}

                  </div>

                </div>
              );
            })}

          </div>

          <button
            onClick={saveSkills}
            disabled={saving}
            className="mt-8 w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Skills"}
          </button>

          {message && (
            <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">
              {message}
            </p>
          )}

        </div>
      </div>
    </main>
  );
}