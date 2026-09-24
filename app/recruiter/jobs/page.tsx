"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Job = {
  id: number;
  title: string;
  company: string;
  description: string | null;
  location: string | null;
  experience_level: string | null;
  status: string;
  created_at: string;
};

type JobSkill = {
  id: number;
  skill_id: number;
  importance: number;
  required_proficiency: number;
  skills: {
    name: string;
  } | null;
};

export default function RecruiterJobsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobSkills, setJobSkills] = useState<
    Record<number, JobSkill[]>
  >({});
  const [error, setError] = useState("");

  useEffect(() => {
    loadJobs();
  }, []);

  async function loadJobs() {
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

    if (!profile || profile.role !== "recruiter") {
      router.replace("/");
      return;
    }

    const { data: jobData, error: jobError } =
      await supabase
        .from("recruiter_jobs")
        .select(
          "id, title, company, description, location, experience_level, status, created_at"
        )
        .eq("recruiter_id", user.id)
        .order("created_at", {
          ascending: false,
        });

    if (jobError) {
      setError(jobError.message);
      setLoading(false);
      return;
    }

    const jobsList = jobData || [];
    setJobs(jobsList);

    if (jobsList.length > 0) {
      const jobIds = jobsList.map(
        (job) => job.id
      );

      const { data: skillData } =
        await supabase
          .from("recruiter_job_skills")
          .select(
            `
            id,
            job_id,
            skill_id,
            importance,
            required_proficiency,
            skills (
              name
            )
            `
          )
          .in("job_id", jobIds);

      const grouped: Record<
        number,
        JobSkill[]
      > = {};

      for (const item of skillData || []) {
        if (!grouped[item.job_id]) {
          grouped[item.job_id] = [];
        }

        grouped[item.job_id].push(
          item as unknown as JobSkill
        );
      }

      setJobSkills(grouped);
    }

    setLoading(false);
  }

  async function toggleStatus(
    job: Job
  ) {
    const newStatus =
      job.status === "active"
        ? "closed"
        : "active";

    const { error } = await supabase
      .from("recruiter_jobs")
      .update({
        status: newStatus,
      })
      .eq("id", job.id);

    if (error) {
      setError(error.message);
      return;
    }

    setJobs((current) =>
      current.map((item) =>
        item.id === job.id
          ? {
              ...item,
              status: newStatus,
            }
          : item
      )
    );
  }

  async function deleteJob(jobId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job?"
    );

    if (!confirmed) {
      return;
    }

    const { error } = await supabase
      .from("recruiter_jobs")
      .delete()
      .eq("id", jobId);

    if (error) {
      setError(error.message);
      return;
    }

    setJobs((current) =>
      current.filter(
        (job) => job.id !== jobId
      )
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Loading jobs...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <button
              onClick={() =>
                router.push("/recruiter/dashboard")
              }
              className="mb-4 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              ← Back to Dashboard
            </button>

            <h1 className="text-3xl font-bold text-slate-900">
              My Job Postings
            </h1>

            <p className="mt-2 text-slate-600">
              Manage your posted jobs and required skills.
            </p>
          </div>

          <button
            onClick={() =>
              router.push("/recruiter/jobs/create")
            }
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Create New Job
          </button>
        </div>

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {jobs.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-12 text-center shadow">
            <div className="text-5xl">💼</div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              No jobs posted yet
            </h2>

            <p className="mt-2 text-slate-500">
              Create your first job posting to start finding candidates.
            </p>

            <button
              onClick={() =>
                router.push("/recruiter/jobs/create")
              }
              className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Create Job
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl bg-white p-6 shadow"
              >
                <div className="flex flex-col justify-between gap-5 md:flex-row">

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-2xl font-bold text-slate-900">
                        {job.title}
                      </h2>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          job.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>

                    <p className="mt-2 text-slate-600">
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
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        router.push(
                          `/recruiter/candidates?job=${job.id}`
                        )
                      }
                      className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                    >
                      Candidates
                    </button>

                    <button
                      onClick={() =>
                        toggleStatus(job)
                      }
                      className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {job.status === "active"
                        ? "Close Job"
                        : "Reopen Job"}
                    </button>

                    <button
                      onClick={() =>
                        deleteJob(job.id)
                      }
                      className="rounded-lg border border-red-300 px-4 py-2 font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {job.description && (
                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm leading-6 text-slate-600">
                      {job.description}
                    </p>
                  </div>
                )}

                <div className="mt-5">
                  <h3 className="font-semibold text-slate-900">
                    Required Skills
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(jobSkills[job.id] || []).map(
                      (item) => (
                        <span
                          key={item.id}
                          className="rounded-full bg-blue-50 px-3 py-2 text-sm text-blue-700"
                        >
                          {item.skills?.name || "Skill"}
                          {" · "}
                          Level{" "}
                          {item.required_proficiency}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <p className="mt-5 text-xs text-slate-400">
                  Posted on{" "}
                  {new Date(
                    job.created_at
                  ).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}