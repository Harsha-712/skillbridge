"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Skill = {
  id: number;
  name: string;
  category: string | null;
};

export default function CreateJobPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");

  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<number[]>([]);
  const [skillLevels, setSkillLevels] = useState<Record<number, number>>({});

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

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "recruiter") {
        router.replace("/");
        return;
      }

      const { data: skillData, error: skillError } =
        await supabase
          .from("skills")
          .select("id, name, category")
          .order("name");

      if (skillError) {
        setError(skillError.message);
      } else {
        setSkills(skillData || []);
      }

      setLoading(false);
    }

    loadPage();
  }, [router]);

  function toggleSkill(skillId: number) {
    setSelectedSkills((current) => {
      if (current.includes(skillId)) {
        const updated = current.filter(
          (id) => id !== skillId
        );

        setSkillLevels((levels) => {
          const copy = { ...levels };
          delete copy[skillId];
          return copy;
        });

        return updated;
      }

      setSkillLevels((levels) => ({
        ...levels,
        [skillId]: 2,
      }));

      return [...current, skillId];
    });
  }

  function updateSkillLevel(
    skillId: number,
    level: number
  ) {
    setSkillLevels((current) => ({
      ...current,
      [skillId]: level,
    }));
  }

  async function createJob() {
    setError("");

    if (!title.trim()) {
      setError("Please enter a job title.");
      return;
    }

    if (!company.trim()) {
      setError("Please enter the company name.");
      return;
    }

    if (selectedSkills.length === 0) {
      setError(
        "Please select at least one required skill."
      );
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: job, error: jobError } =
      await supabase
        .from("recruiter_jobs")
        .insert({
          recruiter_id: user.id,
          title: title.trim(),
          company: company.trim(),
          description: description.trim(),
          location: location.trim(),
          experience_level: experience,
          status: "active",
        })
        .select()
        .single();

    if (jobError || !job) {
      setError(
        jobError?.message ||
          "Unable to create job."
      );
      setSaving(false);
      return;
    }

    const skillRows = selectedSkills.map(
      (skillId) => ({
        job_id: job.id,
        skill_id: skillId,
        importance: 3,
        required_proficiency:
          skillLevels[skillId] || 2,
      })
    );

    const { error: skillsError } =
      await supabase
        .from("recruiter_job_skills")
        .insert(skillRows);

    if (skillsError) {
      await supabase
        .from("recruiter_jobs")
        .delete()
        .eq("id", job.id);

      setError(
        skillsError.message
      );
      setSaving(false);
      return;
    }

    router.push("/recruiter/jobs");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Loading...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() =>
            router.push("/recruiter/dashboard")
          }
          className="mb-6 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold text-slate-900">
            Create Job Posting
          </h1>

          <p className="mt-2 text-slate-600">
            Create a job and define the skills required
            for the position.
          </p>

          {error && (
            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          <div className="mt-8 grid gap-6 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Job Title
              </label>

              <input
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                placeholder="Software Developer"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Company
              </label>

              <input
                value={company}
                onChange={(e) =>
                  setCompany(e.target.value)
                }
                placeholder="ABC Technologies"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Location
              </label>

              <input
                value={location}
                onChange={(e) =>
                  setLocation(e.target.value)
                }
                placeholder="Coimbatore / Remote"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Experience Level
              </label>

              <select
                value={experience}
                onChange={(e) =>
                  setExperience(e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="">
                  Select experience level
                </option>
                <option value="Fresher">
                  Fresher
                </option>
                <option value="0-2 Years">
                  0-2 Years
                </option>
                <option value="2-5 Years">
                  2-5 Years
                </option>
                <option value="5+ Years">
                  5+ Years
                </option>
              </select>
            </div>

          </div>

          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Job Description
            </label>

            <textarea
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              rows={5}
              placeholder="Describe the responsibilities and expectations..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div className="mt-8">

            <h2 className="text-xl font-bold text-slate-900">
              Required Skills
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select the skills candidates should have.
            </p>

            <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => {
                const selected =
                  selectedSkills.includes(
                    skill.id
                  );

                return (
                  <div
                    key={skill.id}
                    className={`rounded-xl border-2 p-4 transition ${
                      selected
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        toggleSkill(skill.id)
                      }
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() =>
                          toggleSkill(skill.id)
                        }
                        onClick={(e) =>
                          e.stopPropagation()
                        }
                        className="mt-1 h-4 w-4"
                      />

                      <div>
                        <p className="font-semibold text-slate-900">
                          {skill.name}
                        </p>

                        {skill.category && (
                          <p className="mt-1 text-xs text-slate-500">
                            {skill.category}
                          </p>
                        )}
                      </div>
                    </button>

                    {selected && (
                      <div className="mt-4">
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Required Proficiency
                        </label>

                        <select
                          value={
                            skillLevels[
                              skill.id
                            ] || 2
                          }
                          onChange={(e) =>
                            updateSkillLevel(
                              skill.id,
                              Number(
                                e.target.value
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value={1}>
                            1 - Beginner
                          </option>

                          <option value={2}>
                            2 - Basic
                          </option>

                          <option value={3}>
                            3 - Intermediate
                          </option>

                          <option value={4}>
                            4 - Advanced
                          </option>

                          <option value={5}>
                            5 - Expert
                          </option>
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 md:flex-row">

            <button
              onClick={() =>
                router.push("/recruiter/jobs")
              }
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              onClick={createJob}
              disabled={saving}
              className="flex-1 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
            >
              {saving
                ? "Creating Job..."
                : "Create Job Posting"}
            </button>

          </div>

        </div>
      </div>
    </main>
  );
}