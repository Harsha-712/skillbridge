"use client";
import { Suspense, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useSearchParams } from "next/navigation";

type RoadmapStep = {
  week: number;
  title: string;
  skills: string[];
  topics: string[];
  activities: string[];
  project: string;
  resources: string[];
};

type Roadmap = {
  summary: string;
  estimated_duration: string;
  steps: RoadmapStep[];
};

function RoadmapPageContent() {
  const searchParams =
    useSearchParams();

  const roleId =
    searchParams.get("role");

  const [userId, setUserId] =
    useState<string | null>(null);

  const [roleName, setRoleName] =
    useState("");

  const [roadmap, setRoadmap] =
    useState<Roadmap | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [generating, setGenerating] =
    useState(false);

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    loadRoadmap();
  }, [roleId]);

  async function loadRoadmap() {
    try {
      setLoading(true);
      setMessage("");

      const {
        data: {
          user,
        },
      } =
        await supabase.auth.getUser();

      if (!user) {
        window.location.href =
          "/login";
        return;
      }

      setUserId(user.id);

      /*
       * Get selected role.
       */
      let selectedRoleId =
        roleId;

      if (!selectedRoleId) {
        const storedRole =
          localStorage.getItem(
            "selectedJobRole"
          );

        selectedRoleId =
          storedRole;
      }

      if (!selectedRoleId) {
        setMessage(
          "Please select a job role first."
        );
        setLoading(false);
        return;
      }

      /*
       * Get job role name.
       */
      const {
        data: jobRole,
        error: roleError,
      } = await supabase
        .from("job_roles")
        .select("id, title")
        .eq(
          "id",
          selectedRoleId
        )
        .single();

      if (roleError || !jobRole) {
        setMessage(
          "Job role not found."
        );
        setLoading(false);
        return;
      }

      setRoleName(
        jobRole.title
      );

      /*
       * Get existing roadmap.
       */
      const {
        data: existingRoadmap,
        error: roadmapError,
      } = await supabase
        .from("learning_roadmaps")
        .select("*")
        .eq(
          "student_id",
          user.id
        )
        .eq(
          "job_role_id",
          selectedRoleId
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        )
        .limit(1)
        .maybeSingle();

      if (
        roadmapError &&
        roadmapError.code !==
          "PGRST116"
      ) {
        console.error(
          roadmapError
        );
      }

      if (existingRoadmap) {
        setRoadmap(
          existingRoadmap.roadmap
        );
      }
    } catch (error) {
      console.error(
        "Roadmap loading error:",
        error
      );

      setMessage(
        "Unable to load roadmap."
      );
    } finally {
      setLoading(false);
    }
  }

  async function generateRoadmap() {
    if (!userId) {
      setMessage(
        "Please login again."
      );
      return;
    }

    let selectedRoleId =
      roleId;

    if (!selectedRoleId) {
      selectedRoleId =
        localStorage.getItem(
          "selectedJobRole"
        );
    }

    if (!selectedRoleId) {
      setMessage(
        "Please select a job role first."
      );
      return;
    }

    try {
      setGenerating(true);
      setMessage("");

      const response =
        await fetch(
          "/api/generate-roadmap",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              userId,
              jobRoleId:
                Number(
                  selectedRoleId
                ),
            }),
          }
        );

      const result =
        await response.json();

      if (!response.ok) {
        setMessage(
          result.error ||
            "Unable to generate roadmap."
        );
        return;
      }

      setRoadmap(
        result.roadmap.roadmap
      );

      setMessage(
        "Your personalized roadmap has been generated!"
      );
    } catch (error) {
      console.error(
        "Roadmap generation error:",
        error
      );

      setMessage(
        "Something went wrong while generating the roadmap."
      );
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen p-8">
        <div className="mx-auto max-w-5xl">
          <p>
            Loading learning roadmap...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <button
            onClick={() =>
              (window.location.href =
                "/student/dashboard")
            }
            className="mb-4 text-sm text-blue-600 hover:underline"
          >
            ← Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold text-gray-900">
            Learning Roadmap
          </h1>

          {roleName && (
            <p className="mt-2 text-gray-600">
              Target role:{" "}
              <span className="font-semibold">
                {roleName}
              </span>
            </p>
          )}
        </div>

        {message && (
          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800">
            {message}
          </div>
        )}

        {!roadmap && (
          <div className="rounded-xl bg-white p-8 shadow-sm">
            <h2 className="text-xl font-semibold">
              Generate Your Personalized Roadmap
            </h2>

            <p className="mt-2 text-gray-600">
              SkillBridge will analyze your
              current skills and job-role
              requirements to create a
              personalized learning plan.
            </p>

            <button
              onClick={generateRoadmap}
              disabled={generating}
              className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {generating
                ? "Generating..."
                : "Generate Roadmap"}
            </button>
          </div>
        )}

        {roadmap && (
          <div className="space-y-6">
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold">
                    Your AI-Powered Roadmap
                  </h2>

                  <p className="mt-2 text-gray-600">
                    {roadmap.summary}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 px-4 py-3 text-center">
                  <p className="text-xs text-gray-500">
                    Estimated Duration
                  </p>

                  <p className="font-semibold text-blue-700">
                    {
                      roadmap.estimated_duration
                    }
                  </p>
                </div>
              </div>
            </div>

            {roadmap.steps.map(
              (step) => (
                <div
                  key={step.week}
                  className="rounded-xl bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                      {
                        step.week
                      }
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-600">
                        Week{" "}
                        {step.week}
                      </p>

                      <h3 className="mt-1 text-xl font-semibold text-gray-900">
                        {
                          step.title
                        }
                      </h3>

                      <div className="mt-5">
                        <h4 className="font-semibold">
                          Skills
                        </h4>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {step.skills.map(
                            (skill) => (
                              <span
                                key={skill}
                                className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700"
                              >
                                {
                                  skill
                                }
                              </span>
                            )
                          )}
                        </div>
                      </div>

                      <div className="mt-5">
                        <h4 className="font-semibold">
                          Topics
                        </h4>

                        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-600">
                          {step.topics.map(
                            (
                              topic
                            ) => (
                              <li
                                key={
                                  topic
                                }
                              >
                                {
                                  topic
                                }
                              </li>
                            )
                          )}
                        </ul>
                      </div>

                      <div className="mt-5">
                        <h4 className="font-semibold">
                          Activities
                        </h4>

                        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-600">
                          {step.activities.map(
                            (
                              activity
                            ) => (
                              <li
                                key={
                                  activity
                                }
                              >
                                {
                                  activity
                                }
                              </li>
                            )
                          )}
                        </ul>
                      </div>

                      <div className="mt-5 rounded-lg bg-gray-50 p-4">
                        <h4 className="font-semibold">
                          Project
                        </h4>

                        <p className="mt-1 text-gray-600">
                          {
                            step.project
                          }
                        </p>
                      </div>

                      <div className="mt-5">
                        <h4 className="font-semibold">
                          Recommended Resources
                        </h4>

                        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-600">
                          {step.resources.map(
                            (
                              resource
                            ) => (
                              <li
                                key={
                                  resource
                                }
                              >
                                {
                                  resource
                                }
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

            <button
              onClick={generateRoadmap}
              disabled={generating}
              className="w-full rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {generating
                ? "Regenerating..."
                : "Regenerate Roadmap"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function RoadmapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600 font-medium">
              Loading learning roadmap...
            </p>
          </div>
        </div>
      }
    >
      <RoadmapPageContent />
    </Suspense>
  );
}