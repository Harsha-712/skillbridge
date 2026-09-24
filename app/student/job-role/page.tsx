"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type JobRole = {
  id: number;
  title: string;
  description: string | null;
};

export default function JobRolePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [selectedRole, setSelectedRole] = useState<number | null>(null);
  const [currentRole, setCurrentRole] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPage() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, target_job_role_id")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        router.replace("/login");
        return;
      }

      if (profile.role !== "student") {
        router.replace("/");
        return;
      }

      const { data: jobRoles, error: rolesError } = await supabase
        .from("job_roles")
        .select("id, title, description")
        .order("title");

      if (rolesError) {
        setError(rolesError.message);
        setLoading(false);
        return;
      }

      setRoles(jobRoles || []);

      if (profile.target_job_role_id) {
        setCurrentRole(profile.target_job_role_id);
        setSelectedRole(profile.target_job_role_id);
      }

      setLoading(false);
    }

    loadPage();
  }, [router]);

  async function saveRole() {
    if (!selectedRole) {
      setError("Please select a job role.");
      return;
    }

    setSaving(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        target_job_role_id: selectedRole,
      })
      .eq("id", user.id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    setCurrentRole(selectedRole);
    setSaving(false);

    router.push(`/student/skill-gap?role=${selectedRole}`);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading job roles...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() => router.push("/student/dashboard")}
          className="mb-6 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-3xl font-bold text-slate-900">
            Select Target Job Role
          </h1>

          <p className="mt-2 text-slate-600">
            Choose the job role you want to prepare for.
          </p>

          {currentRole && (
            <div className="mt-6 rounded-lg bg-blue-50 p-4 text-blue-800">
              Your current target role is already selected.
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRole(role.id)}
                className={`rounded-xl border-2 p-6 text-left transition ${
                  selectedRole === role.id
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 bg-white hover:border-blue-400"
                }`}
              >
                <h2 className="text-lg font-semibold text-slate-900">
                  {role.title}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {role.description}
                </p>

                {selectedRole === role.id && (
                  <p className="mt-4 font-medium text-blue-600">
                    ✓ Selected
                  </p>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={saveRole}
            disabled={!selectedRole || saving}
            className="mt-8 w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {saving ? "Saving..." : "Save Target Job Role"}
          </button>
        </div>
      </div>
    </main>
  );
}