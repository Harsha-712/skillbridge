import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL!;

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function GET(request: NextRequest) {
  try {
    const authorization =
      request.headers.get("authorization");

    if (!authorization) {
      return NextResponse.json(
        {
          error: "Authentication required",
        },
        {
          status: 401,
        }
      );
    }

    const token = authorization
      .replace("Bearer ", "")
      .trim();

    if (!token) {
      return NextResponse.json(
        {
          error: "Invalid authentication token",
        },
        {
          status: 401,
        }
      );
    }

    /*
     * Client used only to verify the logged-in user.
     */
    const authClient = createClient(
      supabaseUrl,
      supabaseAnonKey
    );

    const {
      data: userData,
      error: userError,
    } =
      await authClient.auth.getUser(token);

    if (userError || !userData.user) {
      console.error(
        "Faculty authentication error:",
        userError
      );

      return NextResponse.json(
        {
          error:
            "Invalid or expired session",
        },
        {
          status: 401,
        }
      );
    }

    const user = userData.user;

    /*
     * Service-role client is used only on the server.
     * It bypasses RLS for faculty analytics.
     */
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    /*
     * Get current faculty profile.
     */
    const {
      data: facultyProfile,
      error: facultyProfileError,
    } =
      await adminClient
        .from("profiles")
        .select(
          `
          id,
          full_name,
          email,
          role
          `
        )
        .eq("id", user.id)
        .maybeSingle();

    if (facultyProfileError) {
      console.error(
        "Faculty profile error:",
        facultyProfileError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load faculty profile",
        },
        {
          status: 500,
        }
      );
    }

    if (!facultyProfile) {
      return NextResponse.json(
        {
          error:
            "Faculty profile not found",
        },
        {
          status: 403,
        }
      );
    }

    console.log(
      "Faculty user:",
      user.email
    );

    console.log(
      "Faculty profile role:",
      facultyProfile.role
    );

    if (
      String(facultyProfile.role)
        .trim()
        .toLowerCase() !== "faculty"
    ) {
      return NextResponse.json(
        {
          error:
            "Only faculty members can access this data",
          actualRole:
            facultyProfile.role,
        },
        {
          status: 403,
        }
      );
    }

    /*
     * Get all students.
     */
    const {
      data: studentProfiles,
      error: studentsError,
    } =
      await adminClient
        .from("profiles")
        .select(
          `
          id,
          full_name,
          email,
          college,
          degree,
          department,
          graduation_year,
          target_job_role_id
          `
        )
        .eq("role", "student")
        .order("full_name", {
          ascending: true,
        });

    if (studentsError) {
      console.error(
        "Students query error:",
        studentsError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load students",
          details:
            studentsError.message,
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Get job roles.
     */
    const {
      data: jobRoles,
      error: jobRolesError,
    } =
      await adminClient
        .from("job_roles")
        .select(
          "id, title"
        );

    if (jobRolesError) {
      console.error(
        "Job roles error:",
        jobRolesError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load job roles",
        },
        {
          status: 500,
        }
      );
    }

    const roleMap =
      new Map<number, string>();

    (jobRoles || []).forEach(
      (role) => {
        roleMap.set(
          Number(role.id),
          role.title
        );
      }
    );

    /*
     * Get all skill-gap analyses.
     */
    const {
      data: analyses,
      error: analysesError,
    } =
      await adminClient
        .from("skill_gap_analysis")
        .select(
          `
          id,
          student_id,
          job_role_id,
          readiness_score,
          matched_skills,
          missing_skills,
          created_at
          `
        )
        .order("created_at", {
          ascending: false,
        });

    if (analysesError) {
      console.error(
        "Analysis query error:",
        analysesError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load skill gap analysis",
          details:
            analysesError.message,
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Keep only the latest analysis
     * for each student.
     */
    const latestAnalysis =
      new Map<string, any>();

    (analyses || []).forEach(
      (analysis) => {
        if (
          !latestAnalysis.has(
            analysis.student_id
          )
        ) {
          latestAnalysis.set(
            analysis.student_id,
            analysis
          );
        }
      }
    );

    /*
     * Build student analytics.
     */
    const students =
      (studentProfiles || []).map(
        (student) => {
          const analysis =
            latestAnalysis.get(
              student.id
            );

          const readiness =
            analysis?.readiness_score !=
            null
              ? Number(
                  analysis.readiness_score
                )
              : 0;

          let readinessLabel =
            "Not Analyzed";

          if (readiness > 0) {
            if (
              readiness < 50
            ) {
              readinessLabel =
                "Low";
            } else if (
              readiness < 75
            ) {
              readinessLabel =
                "Medium";
            } else {
              readinessLabel =
                "High";
            }
          }

          return {
            id: student.id,

            fullName:
              student.full_name ||
              "Unknown Student",

            email:
              student.email || "",

            college:
              student.college ||
              null,

            degree:
              student.degree ||
              null,

            department:
              student.department ||
              null,

            graduationYear:
              student.graduation_year ||
              null,

            targetRole:
              student.target_job_role_id
                ? roleMap.get(
                    Number(
                      student.target_job_role_id
                    )
                  ) ||
                  "Not Selected"
                : "Not Selected",

            readinessScore:
              readiness,

            readinessLabel,

            matchedSkills:
              Array.isArray(
                analysis?.matched_skills
              )
                ? analysis.matched_skills
                : [],

            missingSkills:
              Array.isArray(
                analysis?.missing_skills
              )
                ? analysis.missing_skills
                : [],

            lastAnalyzed:
              analysis?.created_at ||
              null,
          };
        }
      );

    /*
     * Summary.
     */
    const analyzedStudents =
      students.filter(
        (student) =>
          student.readinessScore > 0
      );

    const totalStudents =
      students.length;

    const studentsWithAnalysis =
      analyzedStudents.length;

    const averageReadiness =
      studentsWithAnalysis > 0
        ? Math.round(
            analyzedStudents.reduce(
              (sum, student) =>
                sum +
                student.readinessScore,
              0
            ) /
              studentsWithAnalysis
          )
        : 0;

    const lowReadiness =
      analyzedStudents.filter(
        (student) =>
          student.readinessScore < 50
      ).length;

    const mediumReadiness =
      analyzedStudents.filter(
        (student) =>
          student.readinessScore >= 50 &&
          student.readinessScore < 75
      ).length;

    const highReadiness =
      analyzedStudents.filter(
        (student) =>
          student.readinessScore >= 75
      ).length;

    /*
     * Department analytics.
     */
    const departmentMap =
      new Map<
        string,
        {
          students: number;
          readinessTotal: number;
          analyzed: number;
        }
      >();

    students.forEach(
      (student) => {
        const department =
          student.department ||
          "Not Specified";

        if (
          !departmentMap.has(
            department
          )
        ) {
          departmentMap.set(
            department,
            {
              students: 0,
              readinessTotal: 0,
              analyzed: 0,
            }
          );
        }

        const item =
          departmentMap.get(
            department
          )!;

        item.students += 1;

        if (
          student.readinessScore > 0
        ) {
          item.readinessTotal +=
            student.readinessScore;

          item.analyzed += 1;
        }
      }
    );

    const departmentAnalytics =
      Array.from(
        departmentMap.entries()
      ).map(
        ([department, item]) => ({
          department,

          students:
            item.students,

          averageReadiness:
            item.analyzed > 0
              ? Math.round(
                  item.readinessTotal /
                    item.analyzed
                )
              : 0,
        })
      );

    /*
     * Target job role analytics.
     */
    const roleAnalyticsMap =
      new Map<
        string,
        {
          students: number;
          readinessTotal: number;
          analyzed: number;
        }
      >();

    students.forEach(
      (student) => {
        const role =
          student.targetRole ||
          "Not Selected";

        if (
          !roleAnalyticsMap.has(
            role
          )
        ) {
          roleAnalyticsMap.set(
            role,
            {
              students: 0,
              readinessTotal: 0,
              analyzed: 0,
            }
          );
        }

        const item =
          roleAnalyticsMap.get(
            role
          )!;

        item.students += 1;

        if (
          student.readinessScore > 0
        ) {
          item.readinessTotal +=
            student.readinessScore;

          item.analyzed += 1;
        }
      }
    );

    const roleAnalytics =
      Array.from(
        roleAnalyticsMap.entries()
      ).map(
        ([role, item]) => ({
          role,

          students:
            item.students,

          averageReadiness:
            item.analyzed > 0
              ? Math.round(
                  item.readinessTotal /
                    item.analyzed
                )
              : 0,
        })
      );

    /*
     * Role distribution.
     */
    const roleDistribution: Record<
      string,
      number
    > = {};

    students.forEach(
      (student) => {
        const role =
          student.targetRole ||
          "Not Selected";

        roleDistribution[role] =
          (roleDistribution[role] ||
            0) + 1;
      }
    );

    /*
     * Common skills.
     */
    const commonSkillMap =
      new Map<string, number>();

    students.forEach(
      (student) => {
        student.matchedSkills.forEach(
          (skill: any) => {
            const name =
              typeof skill === "string"
                ? skill
                : skill?.name;

            if (!name) {
              return;
            }

            commonSkillMap.set(
              name,
              (commonSkillMap.get(
                name
              ) || 0) + 1
            );
          }
        );
      }
    );

    const commonSkills =
      Array.from(
        commonSkillMap.entries()
      )
        .map(
          ([skill, count]) => ({
            skill,
            count,
          })
        )
        .sort(
          (a, b) =>
            b.count - a.count
        )
        .slice(0, 10);

    /*
     * Missing skills.
     */
    const missingSkillMap =
      new Map<string, number>();

    students.forEach(
      (student) => {
        student.missingSkills.forEach(
          (skill: any) => {
            const name =
              typeof skill === "string"
                ? skill
                : skill?.name;

            if (!name) {
              return;
            }

            missingSkillMap.set(
              name,
              (missingSkillMap.get(
                name
              ) || 0) + 1
            );
          }
        );
      }
    );

    const missingSkills =
      Array.from(
        missingSkillMap.entries()
      )
        .map(
          ([skill, count]) => ({
            skill,
            count,
          })
        )
        .sort(
          (a, b) =>
            b.count - a.count
        )
        .slice(0, 10);

    console.log(
      "Faculty analytics:",
      {
        totalStudents,
        studentsWithAnalysis,
        averageReadiness,
        lowReadiness,
        mediumReadiness,
        highReadiness,
      }
    );

    return NextResponse.json({
      summary: {
        totalStudents,
        averageReadiness,
        studentsWithAnalysis,
        lowReadiness,
        mediumReadiness,
        highReadiness,
      },

      students,

      departmentAnalytics,

      roleAnalytics,

      commonSkills,

      missingSkills,

      roleDistribution,
    });
  } catch (error) {
    console.error(
      "Faculty analytics API error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Internal server error",
      },
      {
        status: 500,
      }
    );
  }
}