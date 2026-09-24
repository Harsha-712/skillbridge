"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Skill = {
  name: string;
  proficiency?: number;
  requiredProficiency?: number;
};

type Candidate = {
  id: string;
  fullName: string;
  email: string;
  college: string | null;
  degree: string | null;
  department: string | null;
  graduationYear: number | null;
  matchPercentage: number;
  matchedSkills: Skill[];
  missingSkills: Skill[];
  lowSkills: Skill[];
  totalRequiredSkills: number;
  applicationStatus?: ApplicationStatus;
};

type Job = {
  id: number;
  title: string;
  company: string;
  status: string;
};

type RequiredSkill = {
  skillId: number;
  name: string;
  category: string | null;
  importance: number;
  requiredProficiency: number;
};

type ApplicationStatus =
  | "under_review"
  | "shortlisted"
  | "rejected";

function CandidatesPageContent() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const jobId = searchParams.get("job");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [job, setJob] =
    useState<Job | null>(null);

  const [requiredSkills, setRequiredSkills] =
    useState<RequiredSkill[]>([]);

  const [candidates, setCandidates] =
    useState<Candidate[]>([]);

  const [search, setSearch] =
    useState("");

  const [minimumMatch, setMinimumMatch] =
    useState(0);

  const [selectedCandidate, setSelectedCandidate] =
    useState<Candidate | null>(null);

  const [applicationStatuses, setApplicationStatuses] =
    useState<Record<string, ApplicationStatus>>(
      {}
    );

  const [updatingStudent, setUpdatingStudent] =
    useState<string | null>(null);

  useEffect(() => {
    async function loadCandidates() {
      if (!jobId) {
        setError("No job was selected.");
        setLoading(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(
          `/api/recruiter/candidates?job=${jobId}`,
          {
            headers: {
              Authorization:
                `Bearer ${session.access_token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          setError(
            result.error ||
              "Unable to load candidates."
          );
          setLoading(false);
          return;
        }

        setJob(result.job);

        setRequiredSkills(
          result.requiredSkills || []
        );

        setCandidates(
  result.candidates || []
);

const loadedStatuses: Record<
  string,
  ApplicationStatus
> = {};

(result.candidates || []).forEach(
  (candidate: Candidate & {
    applicationStatus?: ApplicationStatus;
  }) => {
    loadedStatuses[
      candidate.id
    ] =
      candidate.applicationStatus ||
      "under_review";
  }
);

setApplicationStatuses(
  loadedStatuses
);

setLoading(false);
      } catch (error) {
        console.error(error);

        setError(
          "Unable to connect to the candidate matching service."
        );

        setLoading(false);
      }
    }

    loadCandidates();
  }, [jobId, router]);

  const updateCandidateStatus = async (
    studentId: string,
    status: ApplicationStatus
  ) => {
    if (!jobId) {
      return;
    }

    try {
      setUpdatingStudent(studentId);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        alert(
          "Session expired. Please login again."
        );

        router.replace("/login");

        return;
      }

      const response = await fetch(
        "/api/recruiter/application",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${session.access_token}`,
          },

          body: JSON.stringify({
            jobId: Number(jobId),
            studentId,
            status,
          }),
        }
      );

      const result =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ||
            "Failed to update candidate status."
        );
      }

      setApplicationStatuses(
        (previous) => ({
          ...previous,
          [studentId]: status,
        })
      );

    } catch (error) {
      console.error(
        "Status update error:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "Failed to update candidate status."
      );
    } finally {
      setUpdatingStudent(null);
    }
  };

  const getCandidateStatus = (
    studentId: string
  ): ApplicationStatus => {
    return (
      applicationStatuses[studentId] ||
      "under_review"
    );
  };

  const getStatusLabel = (
    status: ApplicationStatus
  ) => {
    if (status === "shortlisted") {
      return "SHORTLISTED";
    }

    if (status === "rejected") {
      return "REJECTED";
    }

    return "UNDER REVIEW";
  };

  const getStatusClass = (
    status: ApplicationStatus
  ) => {
    if (status === "shortlisted") {
      return "bg-green-100 text-green-700";
    }

    if (status === "rejected") {
      return "bg-red-100 text-red-700";
    }

    return "bg-yellow-100 text-yellow-700";
  };

  const filteredCandidates =
    candidates.filter(
      (candidate) => {
        const searchText =
          search.toLowerCase();

        const matchesSearch =
          candidate.fullName
            .toLowerCase()
            .includes(searchText) ||
          candidate.email
            .toLowerCase()
            .includes(searchText) ||
          (
            candidate.department ||
            ""
          )
            .toLowerCase()
            .includes(searchText) ||
          (
            candidate.college ||
            ""
          )
            .toLowerCase()
            .includes(searchText);

        return (
          matchesSearch &&
          candidate.matchPercentage >=
            minimumMatch
        );
      }
    );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Analyzing candidates...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl">

        <button
          onClick={() =>
            router.push(
              "/recruiter/jobs"
            )
          }
          className="mb-6 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Jobs
        </button>

        {error && (
          <div className="rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {job && (
          <>
            <div className="rounded-2xl bg-white p-6 shadow">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">

                <div>
                  <p className="text-sm font-medium text-blue-600">
                    Candidate Matching
                  </p>

                  <h1 className="mt-1 text-3xl font-bold text-slate-900">
                    {job.title}
                  </h1>

                  <p className="mt-2 text-slate-600">
                    {job.company}
                  </p>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${
                    job.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {job.status}
                </span>

              </div>

              <div className="mt-6">
                <h2 className="font-semibold text-slate-900">
                  Required Skills
                </h2>

                <div className="mt-3 flex flex-wrap gap-2">
                  {requiredSkills.map(
                    (skill) => (
                      <span
                        key={skill.skillId}
                        className="rounded-full bg-blue-50 px-3 py-2 text-sm text-blue-700"
                      >
                        {skill.name}
                        {" · "}
                        Level{" "}
                        {
                          skill.requiredProficiency
                        }
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">

              <div className="rounded-xl bg-white p-5 shadow">
                <p className="text-sm text-slate-500">
                  Total Candidates
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {candidates.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-5 shadow">
                <p className="text-sm text-slate-500">
                  Candidates ≥ 70%
                </p>

                <p className="mt-2 text-3xl font-bold text-green-600">
                  {
                    candidates.filter(
                      (candidate) =>
                        candidate.matchPercentage >=
                        70
                    ).length
                  }
                </p>
              </div>

              <div className="rounded-xl bg-white p-5 shadow">
                <p className="text-sm text-slate-500">
                  Average Match
                </p>

                <p className="mt-2 text-3xl font-bold text-blue-600">
                  {candidates.length > 0
                    ? Math.round(
                        candidates.reduce(
                          (
                            total,
                            candidate
                          ) =>
                            total +
                            candidate.matchPercentage,
                          0
                        ) /
                          candidates.length
                      )
                    : 0}
                  %
                </p>
              </div>

            </div>

            <div className="mt-8 rounded-2xl bg-white p-6 shadow">

              <div className="flex flex-col gap-4 md:flex-row">

                <input
                  value={search}
                  onChange={(e) =>
                    setSearch(
                      e.target.value
                    )
                  }
                  placeholder="Search candidates..."
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />

                <select
                  value={minimumMatch}
                  onChange={(e) =>
                    setMinimumMatch(
                      Number(
                        e.target.value
                      )
                    )
                  }
                  className="rounded-lg border border-slate-300 px-4 py-3 outline-none"
                >
                  <option value={0}>
                    All Match Scores
                  </option>

                  <option value={50}>
                    50% and above
                  </option>

                  <option value={60}>
                    60% and above
                  </option>

                  <option value={70}>
                    70% and above
                  </option>

                  <option value={80}>
                    80% and above
                  </option>

                  <option value={90}>
                    90% and above
                  </option>
                </select>

              </div>

              <div className="mt-6 space-y-4">

                {filteredCandidates.length ===
                0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
                    <p className="text-slate-500">
                      No candidates match the
                      current filters.
                    </p>
                  </div>
                ) : (
                  filteredCandidates.map(
                    (candidate) => {

                      const status =
                        getCandidateStatus(
                          candidate.id
                        );

                      return (
                        <div
                          key={candidate.id}
                          className="rounded-xl border border-slate-200 p-5 transition hover:shadow-md"
                        >
                          <div className="flex flex-col justify-between gap-5 lg:flex-row">

                            <div className="flex-1">

                              <div className="flex flex-wrap items-center gap-3">

                                <h2 className="text-xl font-bold text-slate-900">
                                  {
                                    candidate.fullName
                                  }
                                </h2>

                                <span
                                  className={`rounded-full px-3 py-1 text-sm font-bold ${
                                    candidate.matchPercentage >=
                                    80
                                      ? "bg-green-50 text-green-700"
                                      : candidate.matchPercentage >=
                                        60
                                      ? "bg-yellow-50 text-yellow-700"
                                      : "bg-red-50 text-red-700"
                                  }`}
                                >
                                  {
                                    candidate.matchPercentage
                                  }
                                  % Match
                                </span>

                              </div>

                              <p className="mt-2 text-sm text-slate-500">
                                {
                                  candidate.email
                                }
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">

                                {candidate.department && (
                                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                                    {
                                      candidate.department
                                    }
                                  </span>
                                )}

                                {candidate.college && (
                                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                                    {
                                      candidate.college
                                    }
                                  </span>
                                )}

                                {candidate.graduationYear && (
                                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                                    {
                                      candidate.graduationYear
                                    }
                                  </span>
                                )}

                              </div>

                              <div className="mt-5">

                                <p className="text-sm font-semibold text-slate-700">
                                  Matched Skills
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">
                                  {candidate.matchedSkills.length >
                                  0 ? (
                                    candidate.matchedSkills.map(
                                      (
                                        skill
                                      ) => (
                                        <span
                                          key={
                                            skill.name
                                          }
                                          className="rounded-full bg-green-50 px-3 py-1 text-xs text-green-700"
                                        >
                                          ✓{" "}
                                          {
                                            skill.name
                                          }
                                        </span>
                                      )
                                    )
                                  ) : (
                                    <span className="text-xs text-slate-400">
                                      No fully matched
                                      skills
                                    </span>
                                  )}
                                </div>

                              </div>

                              <div className="mt-4">

                                <p className="text-sm font-semibold text-slate-700">
                                  Missing Skills
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">
                                  {candidate.missingSkills.length >
                                  0 ? (
                                    candidate.missingSkills.map(
                                      (
                                        skill
                                      ) => (
                                        <span
                                          key={
                                            skill.name
                                          }
                                          className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-700"
                                        >
                                          ✕{" "}
                                          {
                                            skill.name
                                          }
                                        </span>
                                      )
                                    )
                                  ) : (
                                    <span className="text-xs text-green-600">
                                      No missing
                                      skills
                                    </span>
                                  )}
                                </div>

                              </div>

                              <div className="mt-5">

                                <p className="text-sm font-semibold text-slate-700">
                                  Application Status
                                </p>

                                <span
                                  className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                                    status
                                  )}`}
                                >
                                  {getStatusLabel(
                                    status
                                  )}
                                </span>

                              </div>

                              <div className="mt-5 flex flex-wrap gap-2">

                                <button
                                  onClick={() =>
                                    updateCandidateStatus(
                                      candidate.id,
                                      "under_review"
                                    )
                                  }
                                  disabled={
                                    updatingStudent ===
                                    candidate.id
                                  }
                                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {updatingStudent ===
                                  candidate.id
                                    ? "Updating..."
                                    : "Under Review"}
                                </button>

                                <button
                                  onClick={() =>
                                    updateCandidateStatus(
                                      candidate.id,
                                      "shortlisted"
                                    )
                                  }
                                  disabled={
                                    updatingStudent ===
                                    candidate.id
                                  }
                                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Shortlist
                                </button>

                                <button
                                  onClick={() =>
                                    updateCandidateStatus(
                                      candidate.id,
                                      "rejected"
                                    )
                                  }
                                  disabled={
                                    updatingStudent ===
                                    candidate.id
                                  }
                                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Reject
                                </button>

                              </div>

                            </div>

                            <div className="flex flex-col justify-between gap-4 lg:w-48">

                              <div className="rounded-xl bg-slate-50 p-4 text-center">
                                <p className="text-xs text-slate-500">
                                  Skill Match
                                </p>

                                <p className="mt-1 text-4xl font-bold text-blue-600">
                                  {
                                    candidate.matchPercentage
                                  }
                                  %
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                  {
                                    candidate.matchedSkills
                                      .length
                                  }{" "}
                                  of{" "}
                                  {
                                    candidate.totalRequiredSkills
                                  }{" "}
                                  fully matched
                                </p>
                              </div>

                              <button
                                onClick={() =>
                                  setSelectedCandidate(
                                    candidate
                                  )
                                }
                                className="rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-800"
                              >
                                View Candidate
                              </button>

                            </div>

                          </div>
                        </div>
                      );
                    }
                  )
                )}

              </div>
            </div>
          </>
        )}

      </div>

      {selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl">

            <div className="flex items-start justify-between gap-4">

              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {
                    selectedCandidate.fullName
                  }
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {
                    selectedCandidate.email
                  }
                </p>
              </div>

              <button
                onClick={() =>
                  setSelectedCandidate(
                    null
                  )
                }
                className="rounded-lg px-3 py-2 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>

            </div>

            <div className="mt-6 rounded-xl bg-blue-50 p-5 text-center">

              <p className="text-sm text-blue-700">
                SkillBridge Match
              </p>

              <p className="mt-1 text-5xl font-bold text-blue-700">
                {
                  selectedCandidate.matchPercentage
                }
                %
              </p>

            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">

              <p className="text-sm text-slate-500">
                Application Status
              </p>

              <span
                className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(
                  getCandidateStatus(
                    selectedCandidate.id
                  )
                )}`}
              >
                {getStatusLabel(
                  getCandidateStatus(
                    selectedCandidate.id
                  )
                )}
              </span>

            </div>

            <div className="mt-4 grid gap-2 md:grid-cols-3">

              <button
                onClick={() =>
                  updateCandidateStatus(
                    selectedCandidate.id,
                    "under_review"
                  )
                }
                disabled={
                  updatingStudent ===
                  selectedCandidate.id
                }
                className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Under Review
              </button>

              <button
                onClick={() =>
                  updateCandidateStatus(
                    selectedCandidate.id,
                    "shortlisted"
                  )
                }
                disabled={
                  updatingStudent ===
                  selectedCandidate.id
                }
                className="rounded-lg bg-green-600 px-4 py-3 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                Shortlist
              </button>

              <button
                onClick={() =>
                  updateCandidateStatus(
                    selectedCandidate.id,
                    "rejected"
                  )
                }
                disabled={
                  updatingStudent ===
                  selectedCandidate.id
                }
                className="rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Reject
              </button>

            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">
                  College
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {
                    selectedCandidate.college ||
                    "Not provided"
                  }
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">
                  Department
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {
                    selectedCandidate.department ||
                    "Not provided"
                  }
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">
                  Degree
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {
                    selectedCandidate.degree ||
                    "Not provided"
                  }
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">
                  Graduation Year
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {
                    selectedCandidate.graduationYear ||
                    "Not provided"
                  }
                </p>
              </div>

            </div>

            <div className="mt-6">

              <h3 className="font-semibold text-slate-900">
                Matched Skills
              </h3>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedCandidate.matchedSkills.map(
                  (skill) => (
                    <span
                      key={skill.name}
                      className="rounded-full bg-green-50 px-3 py-2 text-sm text-green-700"
                    >
                      ✓ {skill.name}
                      {" · "}
                      Level{" "}
                      {
                        skill.proficiency
                      }
                    </span>
                  )
                )}

                {selectedCandidate.matchedSkills
                  .length === 0 && (
                  <p className="text-sm text-slate-500">
                    No fully matched skills.
                  </p>
                )}
              </div>

            </div>

            <div className="mt-6">

              <h3 className="font-semibold text-slate-900">
                Skills That Need Improvement
              </h3>

              <div className="mt-3 space-y-2">
                {selectedCandidate.lowSkills.map(
                  (skill) => (
                    <div
                      key={skill.name}
                      className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800"
                    >
                      {skill.name}: Level{" "}
                      {skill.proficiency}{" "}
                      / Required{" "}
                      {
                        skill.requiredProficiency
                      }
                    </div>
                  )
                )}

                {selectedCandidate.lowSkills
                  .length === 0 && (
                  <p className="text-sm text-slate-500">
                    No skills need improvement.
                  </p>
                )}
              </div>

            </div>

            <div className="mt-6">

              <h3 className="font-semibold text-slate-900">
                Missing Skills
              </h3>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedCandidate.missingSkills.map(
                  (skill) => (
                    <span
                      key={skill.name}
                      className="rounded-full bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      ✕ {skill.name}
                    </span>
                  )
                )}

                {selectedCandidate.missingSkills
                  .length === 0 && (
                  <p className="text-sm text-green-600">
                    No missing required skills.
                  </p>
                )}
              </div>

            </div>

            <button
              onClick={() =>
                setSelectedCandidate(
                  null
                )
              }
              className="mt-8 w-full rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-800"
            >
              Close
            </button>

          </div>
        </div>
      )}

    </main>
  );
}
export default function CandidatesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600 font-medium">
              Loading candidates...
            </p>
          </div>
        </div>
      }
    >
      <CandidatesPageContent />
    </Suspense>
  );
}