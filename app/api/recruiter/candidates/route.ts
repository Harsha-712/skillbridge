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

type StudentSkill = {
  student_id: string;
  skill_id: number;
  proficiency: number;
};

type JobSkill = {
  skill_id: number;
  importance: number;
  required_proficiency: number;
  skills: {
    name: string;
    category: string | null;
  } | null;
};

type Profile = {
  id: string;
  full_name: string;
  email: string;
  college: string | null;
  degree: string | null;
  department: string | null;
  graduation_year: number | null;
  role: string;
};

type Application = {
  student_id: string;
  status:
    | "under_review"
    | "shortlisted"
    | "rejected";
};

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
      await supabase.auth.getUser(
        token
      );

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid session",
        },
        { status: 401 }
      );
    }

    const recruiterId =
      user.id;

    const {
      data: recruiter,
      error: recruiterError,
    } =
      await adminSupabase
        .from("profiles")
        .select("id, role")
        .eq("id", recruiterId)
        .single();

    if (
      recruiterError ||
      !recruiter ||
      recruiter.role !== "recruiter"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Only recruiters can view candidates",
        },
        { status: 403 }
      );
    }

    const jobId =
      request.nextUrl.searchParams.get(
        "job"
      );

    if (!jobId) {
      return NextResponse.json(
        {
          success: false,
          error: "Job ID is required",
        },
        { status: 400 }
      );
    }

    const {
      data: job,
      error: jobError,
    } =
      await adminSupabase
        .from("recruiter_jobs")
        .select(
          "id, title, company, status, recruiter_id"
        )
        .eq("id", jobId)
        .single();

    if (
      jobError ||
      !job
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Job not found",
        },
        { status: 404 }
      );
    }

    if (
      job.recruiter_id !==
      recruiterId
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "You do not own this job",
        },
        { status: 403 }
      );
    }

    const {
      data: jobSkillsData,
      error: jobSkillsError,
    } =
      await adminSupabase
        .from("recruiter_job_skills")
        .select(
          `
          skill_id,
          importance,
          required_proficiency,
          skills (
            name,
            category
          )
        `
        )
        .eq("job_id", jobId);

    if (jobSkillsError) {
      console.error(
        "Job skills error:",
        jobSkillsError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to load job skills",
        },
        { status: 500 }
      );
    }

    const jobSkills =
      (jobSkillsData ||
        []) as unknown as JobSkill[];

    const requiredSkills =
      jobSkills.map(
        (item) => ({
          skillId:
            item.skill_id,

          name:
            item.skills?.name ||
            "Unknown",

          category:
            item.skills?.category ||
            null,

          importance:
            item.importance,

          requiredProficiency:
            item.required_proficiency,
        })
      );

    const {
      data: profilesData,
      error: profilesError,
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
          role
        `
        )
        .eq("role", "student");

    if (profilesError) {
      console.error(
        "Profiles error:",
        profilesError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to load students",
        },
        { status: 500 }
      );
    }

    const profiles =
      (profilesData ||
        []) as Profile[];

    const studentIds =
      profiles.map(
        (profile) => profile.id
      );

    let studentSkills:
      StudentSkill[] = [];

    if (
      studentIds.length > 0
    ) {
      const {
        data: studentSkillsData,
        error: studentSkillsError,
      } =
        await adminSupabase
          .from("student_skills")
          .select(
            "student_id, skill_id, proficiency"
          )
          .in(
            "student_id",
            studentIds
          );

      if (
        studentSkillsError
      ) {
        console.error(
          "Student skills error:",
          studentSkillsError
        );

        return NextResponse.json(
          {
            success: false,
            error:
              "Unable to load student skills",
          },
          { status: 500 }
        );
      }

      studentSkills =
        (studentSkillsData ||
          []) as StudentSkill[];
    }

    const {
      data: applicationsData,
      error: applicationsError,
    } =
      await adminSupabase
        .from(
          "recruiter_applications"
        )
        .select(
          "student_id, status"
        )
        .eq(
          "job_id",
          Number(jobId)
        );

    if (applicationsError) {
      console.error(
        "Applications error:",
        applicationsError
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to load application statuses",
        },
        { status: 500 }
      );
    }

    const applications =
      (applicationsData ||
        []) as Application[];

    const applicationMap =
      new Map<
        string,
        Application["status"]
      >();

    applications.forEach(
      (application) => {
        applicationMap.set(
          application.student_id,
          application.status
        );
      }
    );

    const candidates =
      profiles.map(
        (profile) => {
          const skills =
            studentSkills.filter(
              (skill) =>
                skill.student_id ===
                profile.id
            );

          let totalWeight = 0;
          let achievedWeight = 0;

          const matchedSkills: {
            name: string;
            proficiency: number;
            requiredProficiency: number;
          }[] = [];

          const missingSkills: {
            name: string;
            requiredProficiency: number;
          }[] = [];

          const lowSkills: {
            name: string;
            proficiency: number;
            requiredProficiency: number;
          }[] = [];

          jobSkills.forEach(
            (jobSkill) => {
              const importance =
                Number(
                  jobSkill.importance
                ) || 1;

              const required =
                Number(
                  jobSkill.required_proficiency
                ) || 1;

              totalWeight +=
                importance;

              const studentSkill =
                skills.find(
                  (skill) =>
                    skill.skill_id ===
                    jobSkill.skill_id
                );

              const current =
                studentSkill
                  ? Number(
                      studentSkill.proficiency
                    )
                  : 0;

              const contribution =
                Math.min(
                  current /
                    required,
                  1
                ) *
                importance;

              achievedWeight +=
                contribution;

              const skillName =
                jobSkill.skills
                  ?.name ||
                "Unknown";

              if (
                current >=
                required
              ) {
                matchedSkills.push(
                  {
                    name:
                      skillName,

                    proficiency:
                      current,

                    requiredProficiency:
                      required,
                  }
                );
              } else if (
                current > 0
              ) {
                lowSkills.push(
                  {
                    name:
                      skillName,

                    proficiency:
                      current,

                    requiredProficiency:
                      required,
                  }
                );
              } else {
                missingSkills.push(
                  {
                    name:
                      skillName,

                    requiredProficiency:
                      required,
                  }
                );
              }
            }
          );

          const matchPercentage =
            totalWeight > 0
              ? Math.round(
                  (
                    achievedWeight /
                    totalWeight
                  ) *
                    100
                )
              : 0;

          return {
            id: profile.id,

            fullName:
              profile.full_name,

            email:
              profile.email,

            college:
              profile.college,

            degree:
              profile.degree,

            department:
              profile.department,

            graduationYear:
              profile.graduation_year,

            matchPercentage,

            matchedSkills,

            missingSkills,

            lowSkills,

            totalRequiredSkills:
              jobSkills.length,

            applicationStatus:
              applicationMap.get(
                profile.id
              ) ||
              "under_review",
          };
        }
      );

    candidates.sort(
      (a, b) =>
        b.matchPercentage -
        a.matchPercentage
    );

    return NextResponse.json({
      success: true,

      job: {
        id: job.id,
        title: job.title,
        company: job.company,
        status: job.status,
      },

      requiredSkills,

      candidates,
    });

  } catch (error) {
    console.error(
      "Candidate API error:",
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