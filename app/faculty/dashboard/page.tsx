"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Student = {
  id: string;
  name: string;
  email: string;
  department: string;
  graduationYear: number | null;
  targetRole: string;
  readiness: number | null;
  readinessLabel: string;
  matchedSkills: string[];
  missingSkills: string[];
  lowSkills: string[];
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

type AnalyticsResponse = {
  summary: {
    totalStudents: number;
    averageReadiness: number;
    studentsWithAnalysis: number;
    lowReadiness: number;
    mediumReadiness: number;
    highReadiness: number;
  };

  students: Student[];

  departmentAnalytics: DepartmentAnalytics[];

  roleAnalytics: RoleAnalytics[];

  commonSkills: SkillAnalytics[];

  missingSkills: SkillAnalytics[];
};

export default function FacultyReportsPage() {
  const router = useRouter();

  const [data, setData] =
    useState<AnalyticsResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [loggingOut, setLoggingOut] =
    useState(false);

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    try {
      setLoading(true);

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.error(
          "Session error:",
          sessionError
        );

        router.push("/login");
        return;
      }

      if (!session?.access_token) {
        router.push("/login");
        return;
      }

      console.log(
        "Faculty session found:",
        session.user.email
      );

      const response = await fetch(
        "/api/faculty/analytics",
        {
          method: "GET",
          headers: {
            Authorization:
              `Bearer ${session.access_token}`,
            "Content-Type":
              "application/json",
          },
          cache: "no-store",
        }
      );

      const result =
        await response.json();

      console.log(
        "Faculty analytics response:",
        result
      );

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Failed to load faculty report"
        );
      }

      setData(result);
    } catch (error) {
      console.error(
        "Report loading error:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "Unable to load faculty report."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error(
        "Logout error:",
        error
      );

      alert("Unable to logout. Please try again.");

      setLoggingOut(false);
    }
  }

  function escapeCsv(
    value:
      | string
      | number
      | null
      | undefined
  ) {
    const text = String(
      value ?? ""
    );

    return `"${text.replace(
      /"/g,
      '""'
    )}"`;
  }

  function downloadCSV() {
    if (!data) {
      return;
    }

    const rows: (
      | string
      | number
      | null
      | undefined
    )[][] = [];

    rows.push([
      "Student Name",
      "Email",
      "Department",
      "Graduation Year",
      "Target Job Role",
      "Readiness",
      "Readiness Level",
      "Matched Skills",
      "Missing Skills",
      "Low Skills",
    ]);

    data.students.forEach(
      (student) => {
        rows.push([
          student.name,
          student.email,
          student.department,
          student.graduationYear,
          student.targetRole,
          student.readiness !== null
            ? `${student.readiness}%`
            : "Not Analyzed",
          student.readinessLabel,
          student.matchedSkills.join(
            ", "
          ),
          student.missingSkills.join(
            ", "
          ),
          student.lowSkills.join(
            ", "
          ),
        ]);
      }
    );

    const csv = rows
      .map((row) =>
        row
          .map((value) =>
            escapeCsv(value)
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      [csv],
      {
        type:
          "text/csv;charset=utf-8;",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement(
        "a"
      );

    link.href = url;

    link.download =
      "skillbridge-faculty-report.csv";

    document.body.appendChild(
      link
    );

    link.click();

    document.body.removeChild(
      link
    );

    URL.revokeObjectURL(url);
  }

  function printReport() {
    window.print();
  }

  const lowStudents =
    useMemo(() => {
      if (!data) {
        return [];
      }

      return data.students.filter(
        (student) =>
          student.readiness !==
            null &&
          student.readiness < 50
      );
    }, [data]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center">
        <div className="text-lg font-medium">
          Loading faculty report...
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 font-medium mb-4">
            Unable to load faculty report.
          </p>

          <button
            onClick={() =>
              router.push(
                "/faculty/dashboard"
              )
            }
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="min-h-screen bg-slate-50 text-slate-900 p-6 print:bg-white print:text-black">
        <div className="max-w-7xl mx-auto">

          {/* Header */}

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8 print:hidden">

            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Faculty Reports
              </h1>

              <p className="text-slate-500 mt-1">
                SkillBridge student readiness
                and career analytics
              </p>
            </div>

            <div className="flex flex-wrap gap-3">

              {/* Back to Dashboard */}

              <button
                onClick={() =>
                  router.push(
                    "/faculty/dashboard"
                  )
                }
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold transition shadow-sm"
              >
                ← Dashboard
              </button>

              {/* Download CSV */}

              <button
                onClick={downloadCSV}
                className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-sm"
              >
                Download CSV
              </button>

              {/* Print */}

              <button
                onClick={printReport}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition shadow-sm"
              >
                Print / Save PDF
              </button>

              {/* Logout */}

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold transition shadow-sm"
              >
                {loggingOut
                  ? "Logging out..."
                  : "Logout"}
              </button>

            </div>
          </div>

          {/* Printable heading */}

          <div className="hidden print:block mb-8">
            <h1 className="text-3xl font-bold">
              SkillBridge Faculty Analytics Report
            </h1>

            <p className="mt-2">
              Student readiness, skill gaps
              and target career role analysis
            </p>

            <p className="text-sm mt-2">
              Generated on:{" "}
              {new Date().toLocaleDateString()}
            </p>
          </div>

          {/* Summary */}

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">

            <ReportCard
              title="Total Students"
              value={
                data.summary.totalStudents
              }
            />

            <ReportCard
              title="Average Readiness"
              value={`${data.summary.averageReadiness}%`}
            />

            <ReportCard
              title="High Readiness"
              value={
                data.summary.highReadiness
              }
            />

            <ReportCard
              title="Medium Readiness"
              value={
                data.summary.mediumReadiness
              }
            />

            <ReportCard
              title="Low Readiness"
              value={
                data.summary.lowReadiness
              }
            />

          </section>

          {/* Department Report */}

          <section className="bg-white border border-slate-200 rounded-xl p-6 mb-8">

            <h2 className="text-xl font-semibold text-slate-900 mb-5">
              Department-wise Readiness
            </h2>

            {data.departmentAnalytics
              .length === 0 ? (
              <p className="text-slate-500">
                No department analytics
                available.
              </p>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="py-3 text-slate-700">
                        Department
                      </th>

                      <th className="py-3 text-slate-700">
                        Students
                      </th>

                      <th className="py-3 text-slate-700">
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
                          className="border-b border-slate-200"
                        >
                          <td className="py-3 text-slate-800">
                            {
                              item.department
                            }
                          </td>

                          <td className="py-3 text-slate-800">
                            {item.students}
                          </td>

                          <td className="py-3 font-semibold text-slate-900">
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

          {/* Role Report */}

          <section className="bg-white border border-slate-200 rounded-xl p-6 mb-8">

            <h2 className="text-xl font-semibold text-slate-900 mb-5">
              Target Job Role Report
            </h2>

            {data.roleAnalytics
              .length === 0 ? (
              <p className="text-slate-500">
                No role analytics available.
              </p>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="py-3 text-slate-700">
                        Target Role
                      </th>

                      <th className="py-3 text-slate-700">
                        Students
                      </th>

                      <th className="py-3 text-slate-700">
                        Average Readiness
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.roleAnalytics.map(
                      (item) => (
                        <tr
                          key={
                            item.role
                          }
                          className="border-b border-slate-200"
                        >
                          <td className="py-3 text-slate-800">
                            {item.role}
                          </td>

                          <td className="py-3 text-slate-800">
                            {item.students}
                          </td>

                          <td className="py-3 font-semibold text-slate-900">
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

          {/* Low Readiness */}

          <section className="bg-white border border-slate-200 rounded-xl p-6 mb-8">

            <h2 className="text-xl font-semibold text-slate-900 mb-2">
              Students Requiring Attention
            </h2>

            <p className="text-slate-500 mb-5">
              Students with readiness below
              50%.
            </p>

            {lowStudents.length === 0 ? (
              <p className="text-slate-500">
                No low-readiness students
                found.
              </p>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="py-3 text-slate-700">
                        Student
                      </th>

                      <th className="py-3 text-slate-700">
                        Department
                      </th>

                      <th className="py-3 text-slate-700">
                        Target Role
                      </th>

                      <th className="py-3 text-slate-700">
                        Readiness
                      </th>

                      <th className="py-3 text-slate-700">
                        Missing Skills
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {lowStudents.map(
                      (student) => (
                        <tr
                          key={
                            student.id
                          }
                          className="border-b border-slate-200"
                        >
                          <td className="py-3 text-slate-800">
                            {
                              student.name
                            }
                          </td>

                          <td className="py-3 text-slate-800">
                            {
                              student.department
                            }
                          </td>

                          <td className="py-3 text-slate-800">
                            {
                              student.targetRole
                            }
                          </td>

                          <td className="py-3 font-bold text-red-600">
                            {
                              student.readiness
                            }
                            %
                          </td>

                          <td className="py-3 text-slate-800">
                            {student
                              .missingSkills
                              .length >
                            0
                              ? student.missingSkills.join(
                                  ", "
                                )
                              : "None recorded"}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>

                </table>

              </div>
            )}
          </section>

          {/* Complete Student Report */}

          <section className="bg-white border border-slate-200 rounded-xl p-6 mb-8">

            <h2 className="text-xl font-semibold text-slate-900 mb-5">
              Complete Student Report
            </h2>

            <div className="overflow-x-auto">

              <table className="w-full text-left">

                <thead>
                  <tr className="border-b border-slate-200">

                    <th className="py-3 text-slate-700">
                      Student
                    </th>

                    <th className="py-3 text-slate-700">
                      Department
                    </th>

                    <th className="py-3 text-slate-700">
                      Target Role
                    </th>

                    <th className="py-3 text-slate-700">
                      Readiness
                    </th>

                    <th className="py-3 text-slate-700">
                      Status
                    </th>

                  </tr>
                </thead>

                <tbody>
                  {data.students.map(
                    (student) => (
                      <tr
                        key={
                          student.id
                        }
                        className="border-b border-slate-200"
                      >

                        <td className="py-3">

                          <div className="font-medium text-slate-900">
                            {
                              student.name
                            }
                          </div>

                          <div className="text-sm text-slate-500">
                            {
                              student.email
                            }
                          </div>

                        </td>

                        <td className="py-3 text-slate-800">
                          {
                            student.department
                          }
                        </td>

                        <td className="py-3 text-slate-800">
                          {
                            student.targetRole
                          }
                        </td>

                        <td className="py-3 font-semibold text-slate-900">
                          {student.readiness !==
                          null
                            ? `${student.readiness}%`
                            : "Not Analyzed"}
                        </td>

                        <td className="py-3 text-slate-800">
                          {
                            student.readinessLabel
                          }
                        </td>

                      </tr>
                    )
                  )}
                </tbody>

              </table>

            </div>
          </section>

          {/* Skills */}

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <SkillReportCard
              title="Most Common Skills"
              skills={
                data.commonSkills
              }
              type="common"
            />

            <SkillReportCard
              title="Most Missing Skills"
              skills={
                data.missingSkills
              }
              type="missing"
            />

          </section>

        </div>
      </main>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          main {
            background: white !important;
            color: black !important;
          }

          section {
            break-inside: avoid;
            background: white !important;
            color: black !important;
            border-color: #ddd !important;
          }

          button {
            display: none !important;
          }

          table {
            color: black !important;
          }
        }
      `}</style>
    </>
  );
}

function ReportCard({
  title,
  value,
}: {
  title: string;
  value: string | number;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <p className="text-slate-500 text-sm">
        {title}
      </p>

      <p className="text-3xl font-bold text-slate-900 mt-2">
        {value}
      </p>
    </div>
  );
}

function SkillReportCard({
  title,
  skills,
  type,
}: {
  title: string;
  skills: SkillAnalytics[];
  type: "common" | "missing";
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">

      <h2 className="text-xl font-semibold text-slate-900 mb-5">
        {title}
      </h2>

      {skills.length === 0 ? (
        <p className="text-slate-500">
          No skill data available.
        </p>
      ) : (
        <div className="space-y-3">

          {skills.map(
            (item, index) => (
              <div
                key={item.skill}
                className={
                  type === "missing"
                    ? "flex items-center justify-between rounded-lg bg-red-50 border border-red-200 px-4 py-3"
                    : "flex items-center justify-between rounded-lg bg-slate-100 border border-slate-200 px-4 py-3"
                }
              >

                <div className="flex items-center gap-3">

                  <span
                    className={
                      type === "missing"
                        ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-white text-sm font-bold"
                        : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white text-sm font-bold"
                    }
                  >
                    {index + 1}
                  </span>

                  <span
                    className={
                      type === "missing"
                        ? "font-semibold text-red-900"
                        : "font-semibold text-slate-900"
                    }
                  >
                    {item.skill}
                  </span>

                </div>

                <span
                  className={
                    type === "missing"
                      ? "font-bold text-red-900 bg-red-100 border border-red-200 px-3 py-1 rounded-full"
                      : "font-bold text-blue-900 bg-blue-100 border border-blue-200 px-3 py-1 rounded-full"
                  }
                >
                  {item.count}
                </span>

              </div>
            )
          )}

        </div>
      )}

    </div>
  );
}