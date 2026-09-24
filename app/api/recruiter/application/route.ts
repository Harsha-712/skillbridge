import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);

const adminSupabase = createClient(
  supabaseUrl,
  serviceRoleKey
);

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized"
        },
        { status: 401 }
      );
    }

    const token = authorization.replace("Bearer ", "").trim();

    const {
      data: {
        user
      },
      error: userError
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid session"
        },
        { status: 401 }
      );
    }

    const {
      jobId,
      studentId,
      status
    } = await request.json();

    if (!jobId || !studentId || !status) {
      return NextResponse.json(
        {
          success: false,
          error: "jobId, studentId and status are required"
        },
        { status: 400 }
      );
    }

    const allowedStatuses = [
      "under_review",
      "shortlisted",
      "rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid status"
        },
        { status: 400 }
      );
    }

    const {
      data: recruiter,
      error: recruiterError
    } = await adminSupabase
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .single();

    if (
      recruiterError ||
      !recruiter ||
      recruiter.role !== "recruiter"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Only recruiters can perform this action"
        },
        { status: 403 }
      );
    }

    const {
      data: job,
      error: jobError
    } = await adminSupabase
      .from("recruiter_jobs")
      .select("id, recruiter_id, title, company")
      .eq("id", jobId)
      .single();

    if (
      jobError ||
      !job ||
      job.recruiter_id !== user.id
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "You do not own this job"
        },
        { status: 403 }
      );
    }

    const {
      data: student,
      error: studentError
    } = await adminSupabase
      .from("profiles")
      .select("id, role")
      .eq("id", studentId)
      .single();

    if (
      studentError ||
      !student ||
      student.role !== "student"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid student"
        },
        { status: 400 }
      );
    }

    const {
      data: application,
      error: applicationError
    } = await adminSupabase
      .from("recruiter_applications")
      .upsert(
        {
          job_id: Number(jobId),
          student_id: studentId,
          status,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "job_id,student_id"
        }
      )
      .select()
      .single();

    if (applicationError) {
      console.error(
        "Application update error:",
        applicationError
      );

      return NextResponse.json(
        {
          success: false,
          error: applicationError.message
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      application
    });

  } catch (error) {
    console.error(
      "Recruiter application API error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error"
      },
      { status: 500 }
    );
  }
}