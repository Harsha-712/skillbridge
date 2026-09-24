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
    return false;
  }

  const token = authHeader.replace("Bearer ", "");

  const { data: userData, error } =
    await adminClient.auth.getUser(token);

  if (error || !userData.user) {
    return false;
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  return profile?.role === "admin";
}

export async function GET(request: NextRequest) {
  if (!(await verifyAdmin(request))) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { data, error } = await adminClient
    .from("skills")
    .select("*")
    .order("category")
    .order("name");

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    skills: data || [],
  });
}

export async function POST(request: NextRequest) {
  if (!(await verifyAdmin(request))) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const name = body.name?.trim();
  const category = body.category?.trim() || null;

  if (!name) {
    return NextResponse.json(
      { error: "Skill name is required" },
      { status: 400 }
    );
  }

  const { data: existing } = await adminClient
    .from("skills")
    .select("id")
    .ilike("name", name)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Skill already exists" },
      { status: 409 }
    );
  }

  const { data, error } = await adminClient
    .from("skills")
    .insert({
      name,
      category,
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
    message: "Skill created successfully",
    skill: data,
  });
}

export async function PATCH(request: NextRequest) {
  if (!(await verifyAdmin(request))) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const id = Number(body.id);
  const name = body.name?.trim();
  const category = body.category?.trim() || null;

  if (!id || !name) {
    return NextResponse.json(
      { error: "Skill ID and name are required" },
      { status: 400 }
    );
  }

  const { data, error } = await adminClient
    .from("skills")
    .update({
      name,
      category,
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
    message: "Skill updated successfully",
    skill: data,
  });
}

export async function DELETE(request: NextRequest) {
  if (!(await verifyAdmin(request))) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();
  const id = Number(body.id);

  if (!id) {
    return NextResponse.json(
      { error: "Skill ID is required" },
      { status: 400 }
    );
  }

  const { error } = await adminClient
    .from("skills")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: "Skill deleted successfully",
  });
}