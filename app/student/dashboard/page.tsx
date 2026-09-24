"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type TargetRole = {
  id: number;
  title: string;
};

export default function StudentDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [targetRole, setTargetRole] = useState<TargetRole | null>(null);

  useEffect(() => {
    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select(
          `
          full_name,
          role,
          target_job_role_id
        `
        )
        .eq("id", user.id)
        .single();

      if (error || !profile) {
        router.replace("/login");
        return;
      }

      if (profile.role !== "student") {
        router.replace("/");
        return;
      }

      setName(profile.full_name);

      if (profile.target_job_role_id) {
        const { data: role } = await supabase
          .from("job_roles")
          .select("id, title")
          .eq("id", profile.target_job_role_id)
          .single();

        if (role) {
          setTargetRole(role);
        }
      }

      setLoading(false);
    }

    checkUser();
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Student Dashboard
            </h1>

            <p className="mt-2 text-slate-600">
              Welcome, {name}
            </p>
          </div>

          <button
            onClick={async () => {
              await supabase.auth.signOut();
              router.replace("/login");
            }}
            className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        {/* Target Job Role */}
        <div className="mt-8 rounded-2xl bg-white p-6 shadow">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">

            <div>
              <p className="text-sm font-medium text-slate-500">
                Current Target Job Role
              </p>

              {targetRole ? (
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  🎯 {targetRole.title}
                </h2>
              ) : (
                <h2 className="mt-1 text-xl font-semibold text-slate-700">
                  No target role selected
                </h2>
              )}
            </div>

            <button
              onClick={() => router.push("/student/job-role")}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              {targetRole ? "Change Job Role" : "Select Job Role"}
            </button>
          </div>
        </div>

        {/* Dashboard Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

          {/* Profile */}
          <button
            onClick={() => router.push("/student/profile")}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">👤</div>

            <h2 className="text-lg font-semibold text-slate-900">
              My Profile
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Manage your personal and academic information.
            </p>
          </button>

          {/* Skills */}
          <button
            onClick={() => router.push("/student/skills")}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">🛠️</div>

            <h2 className="text-lg font-semibold text-slate-900">
              My Skills
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Add and manage your technical skills.
            </p>
          </button>

          {/* Resume */}
          <button
            onClick={() => router.push("/student/resume")}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">📄</div>

            <h2 className="text-lg font-semibold text-slate-900">
              My Resume
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Upload your resume for AI-powered skill analysis.
            </p>
          </button>

          {/* Skill Gap */}
          <button
            onClick={() => {
              if (targetRole) {
                router.push(
                  `/student/skill-gap?role=${targetRole.id}`
                );
              } else {
                router.push("/student/job-role");
              }
            }}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">📊</div>

            <h2 className="text-lg font-semibold text-slate-900">
              Skill Gap Analysis
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Compare your skills with your target job requirements.
            </p>
          </button>

          {/* Roadmap */}
          <button
            onClick={() => {
              if (targetRole) {
                router.push(
                  `/student/roadmap?role=${targetRole.id}`
                );
              } else {
                router.push("/student/job-role");
              }
            }}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">🗺️</div>

            <h2 className="text-lg font-semibold text-slate-900">
              Learning Roadmap
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Follow your AI-powered personalized learning plan.
            </p>
          </button>

          {/* Job Role */}
          <button
            onClick={() => router.push("/student/job-role")}
            className="rounded-xl bg-white p-6 text-left shadow transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="mb-4 text-3xl">🎯</div>

            <h2 className="text-lg font-semibold text-slate-900">
              Target Job Role
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Select or change the job role you want to prepare for.
            </p>
          </button>

        </div>
      </div>
    </main>
  );
}