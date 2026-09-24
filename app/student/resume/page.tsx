"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResumePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [resumeName, setResumeName] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadResume() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError) {
        setMessage(profileError.message);
        setLoading(false);
        return;
      }

      if (!profile || profile.role !== "student") {
        router.replace("/");
        return;
      }

      setUserId(user.id);

      const { data: resume, error: resumeError } = await supabase
        .from("resumes")
        .select("file_name")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (resumeError) {
        setMessage(resumeError.message);
      }

      if (resume) {
        setResumeName(resume.file_name);
      }

      setLoading(false);
    }

    loadResume();
  }, [router]);

  function chooseFile() {
    fileInputRef.current?.click();
  }

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setMessage("");

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setFile(null);
      setMessage("Please select a PDF file only.");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setFile(null);
      setMessage("Resume must be less than 5 MB.");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  }

  async function uploadResume() {
    if (!file) {
      setMessage("Please choose a PDF resume first.");
      return;
    }

    if (!userId) {
      setMessage("User session not found. Please login again.");
      return;
    }

    setUploading(true);
    setMessage("");

    const selectedFile = file;

    const filePath = `${userId}/${Date.now()}-${selectedFile.name}`;

    try {
      // 1. Upload PDF to Supabase Storage

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, selectedFile);

      if (uploadError) {
        setMessage(uploadError.message);
        setUploading(false);
        return;
      }

      // 2. Save resume information in database

      const { error: databaseError } = await supabase
        .from("resumes")
        .insert({
          student_id: userId,
          file_name: selectedFile.name,
          file_url: filePath,
        });

      if (databaseError) {
        await supabase.storage
          .from("resumes")
          .remove([filePath]);

        setMessage(databaseError.message);
        setUploading(false);
        return;
      }

      // 3. Send resume to AI analysis API

      setMessage("Resume uploaded. Analyzing with AI...");

      const analysisResponse = await fetch(
        "/api/analyze-resume",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            filePath,
          }),
        }
      );

      const analysisResult = await analysisResponse.json();

      // 4. Handle AI analysis error

      if (!analysisResponse.ok) {
        setResumeName(selectedFile.name);
        setFile(null);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        setMessage(
          `Resume uploaded, but AI analysis failed: ${
            analysisResult.error || "Unknown error"
          }`
        );

        setUploading(false);
        return;
      }

      // 5. Show detected skills in browser console

      console.log(
        "AI detected skills:",
        analysisResult.skills
      );

      // 6. Update UI

      setResumeName(selectedFile.name);
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      const skillCount =
        analysisResult.skills?.length || 0;

      setMessage(
        `Resume uploaded and AI analysis completed! ${skillCount} skills detected.`
      );

      setUploading(false);
    } catch (error) {
      console.error("Resume upload error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while uploading the resume."
      );

      setUploading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">
          Loading resume...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-3xl">

        <button
          type="button"
          onClick={() =>
            router.push("/student/dashboard")
          }
          className="mb-6 text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="rounded-2xl bg-white p-8 shadow">

          <h1 className="text-3xl font-bold text-slate-900">
            My Resume
          </h1>

          <p className="mt-2 text-slate-500">
            Upload your resume for AI-powered skill analysis.
          </p>

          <div className="mt-8 rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center">

            <div className="text-5xl">
              📄
            </div>

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Upload your resume
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              PDF format only • Maximum 5 MB
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={chooseFile}
              disabled={uploading}
              className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Choose Resume PDF
            </button>

            {file && (
              <div className="mt-6 rounded-lg bg-blue-50 p-4">

                <p className="text-sm font-medium text-blue-700">
                  Selected Resume
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  📄 {file.name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>

              </div>
            )}

          </div>

          <button
            type="button"
            onClick={uploadResume}
            disabled={!file || uploading}
            className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading
              ? "Analyzing Resume..."
              : "Upload Resume"}
          </button>

          {resumeName && (
            <div className="mt-6 rounded-xl bg-slate-50 p-5">

              <p className="text-sm text-slate-500">
                Current Resume
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                📄 {resumeName}
              </p>

            </div>
          )}

          {message && (
            <p className="mt-5 rounded-lg bg-slate-100 p-4 text-sm text-slate-700">
              {message}
            </p>
          )}

        </div>
      </div>
    </main>
  );
}