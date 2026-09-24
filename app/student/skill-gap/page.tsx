"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Requirement = {
  skill_id: number;
  importance: number;
  required_proficiency: number;
  skills: {
    name: string;
  }[];
};

type StudentSkill = {
  skill_id: number;
  proficiency: number;
};

type Result = {
  skillId: number;
  name: string;
  yourLevel: number;
  requiredLevel: number;
  importance: number;
  status: "matched" | "low" | "missing";
};
function SkillGapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const roleId = searchParams.get("role");

  const [roleName, setRoleName] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [score, setScore] = useState(0);

  const [matched, setMatched] = useState<Result[]>([]);
  const [low, setLow] = useState<Result[]>([]);
  const [missing, setMissing] = useState<Result[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function analyzeSkills() {
      if (!roleId) {
        setMessage("No job role selected.");
        setLoading(false);
        return;
      }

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

      const { data: role, error: roleError } = await supabase
        .from("job_roles")
        .select("title")
        .eq("id", Number(roleId))
        .single();

      if (roleError) {
        setMessage(roleError.message);
        setLoading(false);
        return;
      }

      setRoleName(role.title);

      const { data: requirements, error: requirementError } =
        await supabase
          .from("job_requirements")
          .select(`
            skill_id,
            importance,
            required_proficiency,
            skills (
              name
            )
          `)
          .eq("job_role_id", Number(roleId));

      if (requirementError) {
        setMessage(requirementError.message);
        setLoading(false);
        return;
      }

      const { data: studentSkills, error: studentSkillError } =
        await supabase
          .from("student_skills")
          .select("skill_id, proficiency")
          .eq("student_id", user.id);

      if (studentSkillError) {
        setMessage(studentSkillError.message);
        setLoading(false);
        return;
      }

      const skillMap: Record<number, number> = {};

      (studentSkills || []).forEach((skill: StudentSkill) => {
        skillMap[skill.skill_id] = skill.proficiency;
      });

      const analysis: Result[] = (requirements || []).map(
        (req: Requirement) => {
          const yourLevel = skillMap[req.skill_id] || 0;
          const requiredLevel = req.required_proficiency || 1;

          let status: "matched" | "low" | "missing";

          if (yourLevel === 0) {
            status = "missing";
          } else if (yourLevel < requiredLevel) {
            status = "low";
          } else {
            status = "matched";
          }

          return {
            skillId: req.skill_id,
            name: req.skills[0]?.name || "Unknown Skill",
            yourLevel,
            requiredLevel,
            importance: req.importance || 1,
            status,
          };
        }
      );

      const totalWeight = analysis.reduce(
        (sum, item) => sum + item.importance,
        0
      );

      const achievedWeight = analysis.reduce((sum, item) => {
        const levelRatio = Math.min(
          item.yourLevel / item.requiredLevel,
          1
        );

        return sum + levelRatio * item.importance;
      }, 0);

      const readiness =
        totalWeight > 0
          ? Math.round((achievedWeight / totalWeight) * 100)
          : 0;

      setResults(analysis);
      setScore(readiness);

      setMatched(
        analysis.filter((item) => item.status === "matched")
      );

      setLow(
        analysis.filter((item) => item.status === "low")
      );

      setMissing(
        analysis.filter((item) => item.status === "missing")
      );

      setLoading(false);

      await saveAnalysis(
        user.id,
        Number(roleId),
        readiness,
        analysis
      );
    }

    async function saveAnalysis(
      studentId: string,
      jobRoleId: number,
      readiness: number,
      analysis: Result[]
    ) {
      setSaving(true);

      const matchedSkills = analysis
        .filter((item) => item.status === "matched")
        .map((item) => item.name);

      const missingSkills = analysis
        .filter(
          (item) =>
            item.status === "missing" ||
            item.status === "low"
        )
        .map((item) => item.name);

      const { error: deleteError } = await supabase
        .from("skill_gap_analysis")
        .delete()
        .eq("student_id", studentId)
        .eq("job_role_id", jobRoleId);

      if (deleteError) {
        setMessage(deleteError.message);
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("skill_gap_analysis")
        .insert({
          student_id: studentId,
          job_role_id: jobRoleId,
          readiness_score: readiness,
          matched_skills: matchedSkills,
          missing_skills: missingSkills,
        });

      if (error) {
        setMessage(error.message);
        setSaving(false);
        return;
      }

      setSaved(true);
      setSaving(false);
    }

    analyzeSkills();
  }, [roleId, router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Analyzing your skills...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => router.push("/student/job-role")}
          className="mb-6 text-sm font-semibold text-blue-600"
        >
          ← Back to Job Roles
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold text-slate-900">
            Skill Gap Analysis
          </h1>

          <p className="mt-2 text-slate-500">
            Target Role:{" "}
            <span className="font-semibold text-slate-800">
              {roleName}
            </span>
          </p>

          {/* SCORE */}

          <div className="mt-8 rounded-2xl bg-slate-900 p-8 text-center text-white">
            <p className="text-sm text-slate-300">
              Readiness Score
            </p>

            <p className="mt-2 text-6xl font-bold">
              {score}%
            </p>

            <p className="mt-2 text-sm text-slate-300">
              Based on your current skills and required proficiency
            </p>
          </div>

          {/* SUMMARY */}

          <div className="mt-8 grid gap-4 md:grid-cols-3">

            <div className="rounded-xl bg-green-50 p-5">
              <p className="text-sm text-green-700">
                Matched Skills
              </p>

              <p className="mt-2 text-3xl font-bold text-green-700">
                {matched.length}
              </p>
            </div>

            <div className="rounded-xl bg-yellow-50 p-5">
              <p className="text-sm text-yellow-700">
                Low Proficiency
              </p>

              <p className="mt-2 text-3xl font-bold text-yellow-700">
                {low.length}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-5">
              <p className="text-sm text-red-700">
                Missing Skills
              </p>

              <p className="mt-2 text-3xl font-bold text-red-700">
                {missing.length}
              </p>
            </div>

          </div>

          {/* TABLE */}

          <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">

            <table className="w-full text-left">

              <thead className="bg-slate-100">
                <tr>
                  <th className="px-5 py-4">
                    Required Skill
                  </th>

                  <th className="px-5 py-4">
                    Your Level
                  </th>

                  <th className="px-5 py-4">
                    Required
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>

                {results.map((item) => (
                  <tr
                    key={item.skillId}
                    className="border-t border-slate-200"
                  >

                    <td className="px-5 py-4 font-semibold">
                      {item.name}
                    </td>

                    <td className="px-5 py-4">
                      {item.yourLevel === 0
                        ? "Not Added"
                        : item.yourLevel}
                    </td>

                    <td className="px-5 py-4">
                      {item.requiredLevel}
                    </td>

                    <td className="px-5 py-4">

                      {item.status === "matched" && (
                        <span className="font-semibold text-green-600">
                          ✓ Matched
                        </span>
                      )}

                      {item.status === "low" && (
                        <span className="font-semibold text-yellow-600">
                          ⚠ Low Proficiency
                        </span>
                      )}

                      {item.status === "missing" && (
                        <span className="font-semibold text-red-600">
                          ✗ Missing
                        </span>
                      )}

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

          {/* SAVE STATUS */}

          <div className="mt-6">

            {saving && (
              <p className="text-sm text-slate-500">
                Saving analysis...
              </p>
            )}

            {saved && !saving && (
              <p className="rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
                ✓ Skill gap analysis saved successfully.
              </p>
            )}

            {message && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {message}
              </p>
            )}

            <button
  onClick={() => {
    if (roleId) {
      window.location.href =
        `/student/roadmap?role=${roleId}`;
    }
  }}
  className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
>
  Generate Learning Roadmap
</button>

          </div>

        </div>
      </div>
    </main>
  );
}
export default function SkillGapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600 font-medium">
              Loading skill gap analysis...
            </p>
          </div>
        </div>
      }
    >
      <SkillGapPageContent />
    </Suspense>
  );
}