import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.replace("Bearer ", "").trim();

    if (!token) {
      return NextResponse.json(
        { error: "Invalid authentication token" },
        { status: 401 }
      );
    }

    const authClient = createClient(
      supabaseUrl,
      supabaseAnonKey
    );

    const {
      data: userData,
      error: userError,
    } = await authClient.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      );
    }

    const user = userData.user;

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

    const {
      data: adminProfile,
      error: adminProfileError,
    } = await adminClient
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (adminProfileError) {
      console.error(adminProfileError);

      return NextResponse.json(
        { error: "Unable to load admin profile" },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        { error: "Admin profile not found" },
        { status: 403 }
      );
    }

    if (
      String(adminProfile.role).trim().toLowerCase() !==
      "admin"
    ) {
      return NextResponse.json(
        {
          error: "Only administrators can access this data",
          actualRole: adminProfile.role,
        },
        { status: 403 }
      );
    }

    const [
      profilesResult,
      skillsResult,
      jobRolesResult,
      resumesResult,
      analysesResult,
      recruiterJobsResult,
    ] = await Promise.all([
      adminClient
        .from("profiles")
        .select(
          "id, full_name, email, role, college, degree, department, graduation_year, created_at"
        )
        .order("created_at", { ascending: false }),

      adminClient
        .from("skills")
        .select("id, name, category")
        .order("name"),

      adminClient
        .from("job_roles")
        .select("id, title, description, created_at")
        .order("title"),

      adminClient
        .from("resumes")
        .select("id, student_id, file_name, created_at"),

      adminClient
        .from("skill_gap_analysis")
        .select("id, student_id, job_role_id, readiness_score, created_at"),

      adminClient
        .from("recruiter_jobs")
        .select("id, recruiter_id, title, company, status, created_at"),
    ]);

    if (profilesResult.error) {
      throw profilesResult.error;
    }

    if (skillsResult.error) {
      throw skillsResult.error;
    }

    if (jobRolesResult.error) {
      throw jobRolesResult.error;
    }

    if (resumesResult.error) {
      throw resumesResult.error;
    }

    if (analysesResult.error) {
      throw analysesResult.error;
    }

    if (recruiterJobsResult.error) {
      throw recruiterJobsResult.error;
    }

    const profiles = profilesResult.data || [];
    const skills = skillsResult.data || [];
    const jobRoles = jobRolesResult.data || [];
    const resumes = resumesResult.data || [];
    const analyses = analysesResult.data || [];
    const recruiterJobs = recruiterJobsResult.data || [];

    const students = profiles.filter(
      (profile) => profile.role === "student"
    );

    const recruiters = profiles.filter(
      (profile) => profile.role === "recruiter"
    );

    const faculty = profiles.filter(
      (profile) => profile.role === "faculty"
    );

    const admins = profiles.filter(
      (profile) => profile.role === "admin"
    );

    const activeJobs = recruiterJobs.filter(
      (job) => job.status === "active"
    );

    const closedJobs = recruiterJobs.filter(
      (job) => job.status === "closed"
    );

    const readinessValues = analyses
      .map((item) => Number(item.readiness_score))
      .filter((value) => !Number.isNaN(value));

    const averageReadiness =
      readinessValues.length > 0
        ? Math.round(
            readinessValues.reduce(
              (sum, value) => sum + value,
              0
            ) / readinessValues.length
          )
        : 0;

    const roleDistribution = [
      {
        role: "Students",
        count: students.length,
      },
      {
        role: "Recruiters",
        count: recruiters.length,
      },
      {
        role: "Faculty",
        count: faculty.length,
      },
      {
        role: "Admins",
        count: admins.length,
      },
    ];

    const recentUsers = profiles
      .slice(0, 10)
      .map((profile) => ({
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        role: profile.role,
        department: profile.department || "Not Specified",
        createdAt: profile.created_at,
      }));

    return NextResponse.json({
      admin: {
        id: adminProfile.id,
        fullName: adminProfile.full_name,
        email: adminProfile.email,
      },

      summary: {
        totalUsers: profiles.length,
        totalStudents: students.length,
        totalRecruiters: recruiters.length,
        totalFaculty: faculty.length,
        totalAdmins: admins.length,
        totalSkills: skills.length,
        totalJobRoles: jobRoles.length,
        totalResumes: resumes.length,
        totalAnalyses: analyses.length,
        totalRecruiterJobs: recruiterJobs.length,
        activeJobs: activeJobs.length,
        closedJobs: closedJobs.length,
        averageReadiness,
      },

      roleDistribution,

      jobRoles: jobRoles.map((role) => ({
        id: role.id,
        title: role.title,
        description: role.description,
      })),

      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        category: skill.category || "Other",
      })),

      recentUsers,

      users: profiles.map((profile) => ({
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        role: profile.role,
        college: profile.college || "Not Specified",
        degree: profile.degree || "Not Specified",
        department:
          profile.department || "Not Specified",
        graduationYear:
          profile.graduation_year || null,
        createdAt: profile.created_at,
      })),
    });
  } catch (error) {
    console.error(
      "Admin analytics API error:",
      error
    );

    return NextResponse.json(
      {
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}