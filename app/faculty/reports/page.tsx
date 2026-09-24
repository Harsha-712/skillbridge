"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Printer,
  ArrowLeft,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Student = {
  id: string;
  fullName: string;
  email: string;
  college: string | null;
  degree: string | null;
  department: string | null;
  graduationYear: number | null;
  targetRole: string;
  readinessScore: number;
  readinessLabel?: string;
  matchedSkills: any[];
  missingSkills: any[];
  lastAnalyzed: string | null;
};

type DepartmentAnalytics = {
  department: string;
  students: number;
  averageReadiness: number;
};

type RoleAnalytics = {
  role: string;
  students: number;
  averageReadiness: number;
};

type SkillAnalytics = {
  skill: string;
  count: number;
};

type AnalyticsData = {
  summary: {
    totalStudents: number;
    averageReadiness: number;
    studentsWithAnalysis: number;
    lowReadiness: number;
    mediumReadiness: number;
    highReadiness: number;
  };

  students: Student[];

  departmentAnalytics:
    DepartmentAnalytics[];

  roleAnalytics:
    RoleAnalytics[];

  commonSkills:
    SkillAnalytics[];

  missingSkills:
    SkillAnalytics[];
};

export default function FacultyReports() {
  const router = useRouter();

  const [data, setData] =
    useState<AnalyticsData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    try {
      setLoading(true);
      setError("");

      const {
        data: sessionData,
        error: sessionError,
      } =
        await supabase.auth.getSession();

      if (sessionError) {
        throw new Error(
          sessionError.message
        );
      }

      const session =
        sessionData.session;

      if (!session?.access_token) {
        router.push("/login");
        return;
      }

      const response =
        await fetch(
          "/api/faculty/analytics",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type":
                "application/json",
            },
            cache: "no-store",
          }
        );

      const result =
        await response.json();

      console.log(
        "Faculty Reports API:",
        result
      );

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Unable to load faculty reports"
        );
      }

      setData({
        summary:
          result.summary || {
            totalStudents: 0,
            averageReadiness: 0,
            studentsWithAnalysis: 0,
            lowReadiness: 0,
            mediumReadiness: 0,
            highReadiness: 0,
          },

        students:
          result.students || [],

        departmentAnalytics:
          result.departmentAnalytics ||
          [],

        roleAnalytics:
          result.roleAnalytics || [],

        commonSkills:
          result.commonSkills || [],

        missingSkills:
          result.missingSkills || [],
      });
    } catch (err: any) {
      console.error(
        "Faculty report error:",
        err
      );

      setError(
        err?.message ||
          "Unable to load faculty reports"
      );
    } finally {
      setLoading(false);
    }
  }

  function getStatus(
    score: number
  ) {
    if (score >= 75) {
      return "High";
    }

    if (score >= 50) {
      return "Medium";
    }

    if (score > 0) {
      return "Low";
    }

    return "Not Analyzed";
  }

  function getSkillName(
    skill: any
  ) {
    if (typeof skill === "string") {
      return skill;
    }

    if (
      skill &&
      typeof skill.name === "string"
    ) {
      return skill.name;
    }

    if (
      skill &&
      typeof skill.skill === "string"
    ) {
      return skill.skill;
    }

    return "";
  }

  function getMatchedSkillNames(
    student: Student
  ) {
    if (
      !Array.isArray(
        student.matchedSkills
      )
    ) {
      return [];
    }

    return student.matchedSkills
      .map(getSkillName)
      .filter(Boolean);
  }

  function downloadCSV() {
    if (!data) {
      return;
    }

    const rows = [
      [
        "Student",
        "Email",
        "College",
        "Degree",
        "Department",
        "Graduation Year",
        "Target Role",
        "Readiness",
        "Status",
      ],

      ...data.students.map(
        (student) => [
          student.fullName,
          student.email,
          student.college || "",
          student.degree || "",
          student.department || "",
          student.graduationYear || "",
          student.targetRole,
          `${Number(
            student.readinessScore || 0
          )}%`,
          getStatus(
            Number(
              student.readinessScore || 0
            )
          ),
        ]
      ),
    ];

    const csv =
      rows
        .map((row) =>
          row
            .map((value) => {
              const text =
                String(value ?? "");

              return `"${text.replace(
                /"/g,
                '""'
              )}"`;
            })
            .join(",")
        )
        .join("\n");

    const blob =
      new Blob([csv], {
        type: "text/csv;charset=utf-8;",
      });

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    link.download =
      "skillbridge-faculty-report.csv";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-slate-600">
              Loading faculty reports...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8">
            <h1 className="text-2xl font-bold text-slate-900">
              Faculty Reports
            </h1>

            <p className="mt-4 text-red-600">
              {error}
            </p>

            <button
              onClick={() =>
                router.push(
                  "/faculty/dashboard"
                )
              }
              className="mt-6 px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return null;
  }

  /*
   * Normalize student readiness.
   */
  const students =
    data.students.map(
      (student) => ({
        ...student,

        readinessScore:
          Number(
            student.readinessScore
          ) || 0,
      })
    );

  /*
   * Students below 50%.
   */
  const lowStudents =
    students.filter(
      (student) =>
        student.readinessScore > 0 &&
        student.readinessScore < 50
    );

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Faculty Reports
            </h1>

            <p className="text-slate-600 mt-1">
              SkillBridge student readiness and career analytics
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            <button
              onClick={() =>
                router.push(
                  "/faculty/dashboard"
                )
              }
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800"
            >
              <ArrowLeft size={18} />
              Dashboard
            </button>

            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white"
            >
              <Download size={18} />
              Download CSV
            </button>

            <button
              onClick={() =>
                window.print()
              }
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Printer size={18} />
              Print / Save PDF
            </button>

          </div>
        </div>

        {/* SUMMARY */}

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-8">

          <StatCard
            title="Total Students"
            value={
              data.summary
                .totalStudents
            }
          />

          <StatCard
            title="Average Readiness"
            value={`${data.summary.averageReadiness}%`}
          />

          <StatCard
            title="High Readiness"
            value={
              data.summary
                .highReadiness
            }
          />

          <StatCard
            title="Medium Readiness"
            value={
              data.summary
                .mediumReadiness
            }
          />

          <StatCard
            title="Low Readiness"
            value={
              data.summary
                .lowReadiness
            }
          />

        </section>

        {/* DEPARTMENT */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <h2 className="text-xl font-bold text-slate-900 mb-5">
            Department-wise Readiness
          </h2>

          {data.departmentAnalytics
            .length === 0 ? (
            <p className="text-slate-500">
              No department analytics available.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead>
                  <tr className="border-b">

                    <th className="text-left py-3">
                      Department
                    </th>

                    <th className="text-left py-3">
                      Students
                    </th>

                    <th className="text-left py-3">
                      Average Readiness
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {data.departmentAnalytics.map(
                    (item) => (
                      <tr
                        key={
                          item.department
                        }
                        className="border-b last:border-0"
                      >

                        <td className="py-3">
                          {item.department}
                        </td>

                        <td className="py-3">
                          {item.students}
                        </td>

                        <td className="py-3 font-semibold">
                          {
                            item.averageReadiness
                          }
                          %
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </section>

        {/* TARGET ROLE */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <h2 className="text-xl font-bold text-slate-900 mb-5">
            Target Job Role Report
          </h2>

          {data.roleAnalytics
            .length === 0 ? (
            <p className="text-slate-500">
              No role analytics available.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead>
                  <tr className="border-b">

                    <th className="text-left py-3">
                      Target Role
                    </th>

                    <th className="text-left py-3">
                      Students
                    </th>

                    <th className="text-left py-3">
                      Average Readiness
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {data.roleAnalytics.map(
                    (item) => (
                      <tr
                        key={item.role}
                        className="border-b last:border-0"
                      >

                        <td className="py-3">
                          {item.role}
                        </td>

                        <td className="py-3">
                          {item.students}
                        </td>

                        <td className="py-3 font-semibold">
                          {
                            item.averageReadiness
                          }
                          %
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </section>

        {/* LOW READINESS */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Students Requiring Attention
          </h2>

          <p className="text-sm text-slate-500 mb-5">
            Students with readiness below 50%.
          </p>

          {lowStudents.length ===
          0 ? (
            <p className="text-slate-500">
              No low-readiness students found.
            </p>
          ) : (
            <div className="space-y-3">

              {lowStudents.map(
                (student) => (
                  <div
                    key={student.id}
                    className="border rounded-lg p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >

                    <div>
                      <p className="font-semibold text-slate-900">
                        {student.fullName}
                      </p>

                      <p className="text-sm text-slate-500">
                        {student.email}
                      </p>

                      <p className="text-sm text-slate-500">
                        {student.targetRole}
                      </p>
                    </div>

                    <div className="font-bold text-red-600">
                      {
                        student.readinessScore
                      }
                      %
                    </div>

                  </div>
                )
              )}

            </div>
          )}

        </section>

        {/* COMPLETE REPORT */}

        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <h2 className="text-xl font-bold text-slate-900 mb-5">
            Complete Student Report
          </h2>

          {students.length ===
          0 ? (
            <p className="text-slate-500">
              No student records available.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead>

                  <tr className="border-b">

                    <th className="text-left py-3">
                      Student
                    </th>

                    <th className="text-left py-3">
                      Department
                    </th>

                    <th className="text-left py-3">
                      Target Role
                    </th>

                    <th className="text-left py-3">
                      Readiness
                    </th>

                    <th className="text-left py-3">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {students.map(
                    (student) => (
                      <tr
                        key={student.id}
                        className="border-b last:border-0"
                      >

                        <td className="py-3">

                          <div className="font-medium">
                            {student.fullName}
                          </div>

                          <div className="text-xs text-slate-500">
                            {student.email}
                          </div>

                        </td>

                        <td className="py-3">
                          {student.department ||
                            "Not Specified"}
                        </td>

                        <td className="py-3">
                          {student.targetRole}
                        </td>

                        <td className="py-3 font-semibold">

                          {
                            student.readinessScore
                          }%

                        </td>

                        <td className="py-3">

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              student.readinessScore >=
                              75
                                ? "bg-green-100 text-green-700"
                                : student.readinessScore >=
                                  50
                                ? "bg-yellow-100 text-yellow-700"
                                : student.readinessScore >
                                  0
                                ? "bg-red-100 text-red-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {getStatus(
                              student.readinessScore
                            )}
                          </span>

                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </section>

        {/* SKILL REPORTS */}

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* COMMON */}

          <div className="bg-white rounded-xl shadow-sm p-6">

            <h2 className="text-xl font-bold text-slate-900 mb-5">
              Most Common Skills
            </h2>

            {data.commonSkills
              .length === 0 ? (
              <p className="text-slate-500">
                No skill data available.
              </p>
            ) : (
              <div className="space-y-3">

                {data.commonSkills.map(
                  (item, index) => (
                    <div
                      key={item.skill}
                      className="flex items-center justify-between border-b pb-2"
                    >

                      <div className="flex items-center gap-3">

                        <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </span>

                        <span>
                          {item.skill}
                        </span>

                      </div>

                      <span className="font-semibold">
                        {item.count}
                      </span>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

          {/* MISSING */}

          <div className="bg-white rounded-xl shadow-sm p-6">

            <h2 className="text-xl font-bold text-slate-900 mb-5">
              Most Missing Skills
            </h2>

            {data.missingSkills
              .length === 0 ? (
              <p className="text-slate-500">
                No skill data available.
              </p>
            ) : (
              <div className="space-y-3">

                {data.missingSkills.map(
                  (item, index) => (
                    <div
                      key={item.skill}
                      className="flex items-center justify-between border-b pb-2"
                    >

                      <div className="flex items-center gap-3">

                        <span className="w-7 h-7 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </span>

                        <span>
                          {item.skill}
                        </span>

                      </div>

                      <span className="font-semibold">
                        {item.count}
                      </span>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </section>

      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: string | number;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5">

      <p className="text-sm text-slate-500">
        {title}
      </p>

      <p className="text-3xl font-bold text-slate-900 mt-2">
        {value}
      </p>

    </div>
  );
}