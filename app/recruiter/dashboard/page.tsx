"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = {
  full_name: string;
  role: string;
};

type Job = {
  id: number;
  title: string;
  company: string;
  location: string | null;
  experience_level: string | null;
  status: string;
  created_at: string;
};

export default function RecruiterDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);

  useEffect(() => {
    async function loadDashboard() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .single();

      if (profileError || !profileData) {
        router.replace("/login");
        return;
      }

      if (profileData.role !== "recruiter") {
        router.replace("/");
        return;
      }

      setProfile(profileData);

      const { data: jobData } = await supabase
        .from("recruiter_jobs")
        .select(
          "id, title, company, location, experience_level, status, created_at"
        )
        .eq("recruiter_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      setJobs(jobData || []);
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Loading recruiter dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Recruiter Dashboard
            </h1>

            <p className="mt-2 text-slate-600">
              Welcome, {profile?.full_name}
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">

          <div className="rounded-2xl bg-white p-6 shadow">
            <div className="text-3xl">💼</div>

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Posted Jobs
            </h2>

            <p className="mt-2 text-3xl font-bold text-blue-600">
              {jobs.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow">
            <div className="text-3xl">👥</div>

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Candidates
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              View students matching your job requirements.
            </p>

            <button
              onClick={() =>
                router.push("/recruiter/candidates")
              }
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              View Candidates
            </button>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow">
            <div className="text-3xl">➕</div>

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Create Job
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Post a new job and define the required skills.
            </p>

            <button
              onClick={() =>
                router.push("/recruiter/jobs/create")
              }
              className="mt-4 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"
            >
              Create New Job
            </button>
          </div>

        </div>

        <div className="mt-8 rounded-2xl bg-white p-6 shadow">

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                My Job Postings
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage the jobs you have posted.
              </p>
            </div>

            <button
              onClick={() =>
                router.push("/recruiter/jobs")
              }
              className="rounded-lg bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-800"
            >
              Manage Jobs
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-slate-500">
                You have not posted any jobs yet.
              </p>

              <button
                onClick={() =>
                  router.push("/recruiter/jobs/create")
                }
                className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
              >
                Create Your First Job
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {job.title}
                      </h3>

                      <p className="mt-1 text-sm text-slate-600">
                        {job.company}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {job.location && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                            📍 {job.location}
                          </span>
                        )}

                        {job.experience_level && (
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                            🎓 {job.experience_level}
                          </span>
                        )}

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            job.status === "active"
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        router.push("/recruiter/jobs")
                      }
                      className="rounded-lg border border-blue-600 px-4 py-2 font-medium text-blue-600 hover:bg-blue-50"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

      </div>
    </main>
  );
}