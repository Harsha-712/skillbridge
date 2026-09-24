import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL!;

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);

const adminSupabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

export async function GET(
  request: NextRequest
) {
  try {
    const authorization =
      request.headers.get("authorization");

    if (
      !authorization ||
      !authorization.startsWith("Bearer ")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const token =
      authorization
        .replace("Bearer ", "")
        .trim();

    const {
      data: {
        user,
      },
      error: userError,
    } =
      await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid session",
        },
        { status: 401 }
      );
    }

    const {
      data: faculty,
      error: facultyError,
    } =
      await adminSupabase
        .from("profiles")
        .select("id, role")
        .eq("id", user.id)
        .single();

    if (
      facultyError ||
      !faculty ||
      faculty.role !== "faculty"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Only faculty members can access this data",
        },
        { status: 403 }
      );
    }

    const {
      data: studentsData,
      error: studentsError,
    } =
      await adminSupabase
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
        .order("full_name");

    if (studentsError) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to load students",
        },
        { status: 500 }
      );
    }

    const students =
      studentsData || [];

    const studentIds =
      students.map(
        (student) => student.id
      );

    let analyses: any[] = [];

    if (studentIds.length > 0) {
      const {
        data: analysisData,
        error: analysisError,
      } =
        await adminSupabase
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
          .in(
            "student_id",
            studentIds
          )
          .order(
            "created_at",
            {
              ascending: false,
            }
          );

      if (analysisError) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Unable to load readiness data",
          },
          { status: 500 }
        );
      }

      analyses =
        analysisData || [];
    }

    const {
      data: rolesData,
      error: rolesError,
    } =
      await adminSupabase
        .from("job_roles")
        .select(
          "id, title"
        );

    if (rolesError) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to load job roles",
        },
        { status: 500 }
      );
    }

    const roles =
      rolesData || [];

    const roleMap =
      new Map<number, string>();

    roles.forEach(
      (role) => {
        roleMap.set(
          Number(role.id),
          role.title
        );
      }
    );

    const latestAnalysisMap =
      new Map<string, any>();

    analyses.forEach(
      (analysis) => {
        if (
          !latestAnalysisMap.has(
            analysis.student_id
          )
        ) {
          latestAnalysisMap.set(
            analysis.student_id,
            analysis
          );
        }
      }
    );

    const studentAnalytics =
      students.map(
        (student) => {
          const analysis =
            latestAnalysisMap.get(
              student.id
            );

          const roleId =
            analysis?.job_role_id ||
            student.target_job_role_id ||
            null;

          const readiness =
            analysis?.readiness_score !==
              null &&
            analysis?.readiness_score !==
              undefined
              ? Number(
                  analysis.readiness_score
                )
              : 0;

          return {
            id: student.id,

            fullName:
              student.full_name,

            email:
              student.email,

            college:
              student.college,

            degree:
              student.degree,

            department:
              student.department,

            graduationYear:
              student.graduation_year,

            targetRole:
              roleId
                ? roleMap.get(
                    Number(roleId)
                  ) ||
                  "Not Assigned"
                : "Not Assigned",

            readinessScore:
              readiness,

            matchedSkills:
              analysis
                ?.matched_skills ||
              [],

            missingSkills:
              analysis
                ?.missing_skills ||
              [],

            lastAnalyzed:
              analysis?.created_at ||
              null,
          };
        }
      );

    const totalStudents =
      studentAnalytics.length;

    const analyzedStudents =
      studentAnalytics.filter(
        (student) =>
          student.readinessScore > 0
      );

    const averageReadiness =
      analyzedStudents.length > 0
        ? Math.round(
            analyzedStudents.reduce(
              (
                total,
                student
              ) =>
                total +
                student.readinessScore,
              0
            ) /
              analyzedStudents.length
          )
        : 0;

    const lowReadiness =
      studentAnalytics.filter(
        (student) =>
          student.readinessScore > 0 &&
          student.readinessScore < 50
      );

    const mediumReadiness =
      studentAnalytics.filter(
        (student) =>
          student.readinessScore >= 50 &&
          student.readinessScore < 75
      );

    const highReadiness =
      studentAnalytics.filter(
        (student) =>
          student.readinessScore >= 75
      );

    /*
     * Department Analytics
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

    studentAnalytics.forEach(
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

        item.students++;

        if (
          student.readinessScore > 0
        ) {
          item.readinessTotal +=
            student.readinessScore;

          item.analyzed++;
        }
      }
    );

    const departmentAnalytics =
      Array.from(
        departmentMap.entries()
      ).map(
        ([
          department,
          data,
        ]) => ({
          department,

          students:
            data.students,

          averageReadiness:
            data.analyzed > 0
              ? Math.round(
                  data.readinessTotal /
                    data.analyzed
                )
              : 0,
        })
      );

    /*
     * Role Analytics
     */

    const roleMapAnalytics =
      new Map<
        string,
        {
          students: number;
          readinessTotal: number;
          analyzed: number;
        }
      >();

    studentAnalytics.forEach(
      (student) => {
        const role =
          student.targetRole ||
          "Not Assigned";

        if (
          !roleMapAnalytics.has(
            role
          )
        ) {
          roleMapAnalytics.set(
            role,
            {
              students: 0,
              readinessTotal: 0,
              analyzed: 0,
            }
          );
        }

        const item =
          roleMapAnalytics.get(
            role
          )!;

        item.students++;

        if (
          student.readinessScore > 0
        ) {
          item.readinessTotal +=
            student.readinessScore;

          item.analyzed++;
        }
      }
    );

    const roleAnalytics =
      Array.from(
        roleMapAnalytics.entries()
      ).map(
        ([
          role,
          data,
        ]) => ({
          role,

          students:
            data.students,

          averageReadiness:
            data.analyzed > 0
              ? Math.round(
                  data.readinessTotal /
                    data.analyzed
                )
              : 0,
        })
      );

    /*
     * Matched Skill Analytics
     */

    const matchedSkillMap =
      new Map<
        string,
        number
      >();

    studentAnalytics.forEach(
      (student) => {
        if (
          Array.isArray(
            student.matchedSkills
          )
        ) {
          student.matchedSkills.forEach(
            (skill: any) => {
              const name =
                typeof skill ===
                "string"
                  ? skill
                  : skill?.name;

              if (!name) {
                return;
              }

              matchedSkillMap.set(
                name,
                (matchedSkillMap.get(
                  name
                ) || 0) + 1
              );
            }
          );
        }
      }
    );

    const commonSkills =
      Array.from(
        matchedSkillMap.entries()
      )
        .map(
          ([
            skill,
            count,
          ]) => ({
            skill,
            count,
          })
        )
        .sort(
          (a, b) =>
            b.count -
            a.count
        )
        .slice(0, 10);

    /*
     * Missing Skill Analytics
     */

    const missingSkillMap =
      new Map<
        string,
        number
      >();

    studentAnalytics.forEach(
      (student) => {
        if (
          Array.isArray(
            student.missingSkills
          )
        ) {
          student.missingSkills.forEach(
            (skill: any) => {
              const name =
                typeof skill ===
                "string"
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
      }
    );

    const missingSkills =
      Array.from(
        missingSkillMap.entries()
      )
        .map(
          ([
            skill,
            count,
          ]) => ({
            skill,
            count,
          })
        )
        .sort(
          (a, b) =>
            b.count -
            a.count
        )
        .slice(0, 10);

    /*
     * Role Distribution
     */

    const roleDistribution: Record<
      string,
      number
    > = {};

    studentAnalytics.forEach(
      (student) => {
        const role =
          student.targetRole ||
          "Not Assigned";

        roleDistribution[role] =
          (roleDistribution[role] ||
            0) + 1;
      }
    );

    return NextResponse.json({
      success: true,

      summary: {
        totalStudents,

        averageReadiness,

        studentsWithAnalysis:
          analyzedStudents.length,

        lowReadiness:
          lowReadiness.length,

        mediumReadiness:
          mediumReadiness.length,

        highReadiness:
          highReadiness.length,
      },

      roleDistribution,

      departmentAnalytics,

      roleAnalytics,

      commonSkills,

      missingSkills,

      students:
        studentAnalytics,
    });
  } catch (error) {
    console.error(
      "Faculty analytics error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          "Internal server error",
      },
      { status: 500 }
    );
  }
}