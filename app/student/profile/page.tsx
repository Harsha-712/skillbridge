"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function StudentProfile() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [userId, setUserId] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, college, degree, department, graduation_year"
        )
        .eq("id", user.id)
        .single();

      if (error || !profile) {
        router.replace("/login");
        return;
      }

      if (profile.role !== "student") {
        router.replace("/");
        return;
      }

      setUserId(profile.id);
      setName(profile.full_name || "");
      setEmail(profile.email || "");
      setCollege(profile.college || "");
      setDegree(profile.degree || "");
      setDepartment(profile.department || "");
      setYear(profile.graduation_year?.toString() || "");

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: name,
        college,
        degree,
        department,
        graduation_year: year ? Number(year) : null,
      })
      .eq("id", userId);

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    setMessage("Profile updated successfully!");
    setSaving(false);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => router.push("/student/dashboard")}
          className="mb-6 text-sm font-semibold text-blue-600"
        >
          ← Back to Dashboard
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold text-slate-900">
            My Profile
          </h1>

          <p className="mt-2 text-slate-500">
            Manage your academic and personal information.
          </p>

          <form onSubmit={saveProfile} className="mt-8 space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Full Name
              </label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Email
              </label>

              <input
                value={email}
                disabled
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                College
              </label>

              <input
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="Enter your college"
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Degree
              </label>

              <input
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="Example: B.E"
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Department
              </label>

              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Example: Computer Science and Engineering"
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Graduation Year
              </label>

              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="Example: 2028"
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>

          </form>

          {message && (
            <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">
              {message}
            </p>
          )}

        </div>
      </div>
    </main>
  );
}