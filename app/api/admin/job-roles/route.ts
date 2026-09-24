import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const adminClient = createClient(
  supabaseUrl,
  serviceRoleKey
);

async function verifyAdmin(request: NextRequest) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.replace("Bearer ", "");

  const { data: userData, error: userError } =
    await adminClient.auth.getUser(token);

  if (userError || !userData.user) {
    return null;
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  if (profile?.role !== "admin") {
    return null;
  }

  return userData.user;
}

export async function GET(request: NextRequest) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { data, error } = await adminClient
    .from("job_roles")
    .select("*")
    .order("title");

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    jobRoles: data || [],
  });
}

export async function POST(request: NextRequest) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const title = body.title?.trim();
  const description = body.description?.trim() || null;

  if (!title) {
    return NextResponse.json(
      { error: "Job role title is required" },
      { status: 400 }
    );
  }

  const { data: existing } = await adminClient
    .from("job_roles")
    .select("id")
    .ilike("title", title)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Job role already exists" },
      { status: 409 }
    );
  }

  const { data, error } = await adminClient
    .from("job_roles")
    .insert({
      title,
      description,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: "Job role created successfully",
    jobRole: data,
  });
}

export async function PATCH(request: NextRequest) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const id = Number(body.id);
  const title = body.title?.trim();
  const description = body.description?.trim() || null;

  if (!id || !title) {
    return NextResponse.json(
      { error: "Job role ID and title are required" },
      { status: 400 }
    );
  }

  const { data, error } = await adminClient
    .from("job_roles")
    .update({
      title,
      description,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: "Job role updated successfully",
    jobRole: data,
  });
}

export async function DELETE(request: NextRequest) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();
  const id = Number(body.id);

  if (!id) {
    return NextResponse.json(
      { error: "Job role ID is required" },
      { status: 400 }
    );
  }

  const { error } = await adminClient
    .from("job_roles")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: "Job role deleted successfully",
  });
}