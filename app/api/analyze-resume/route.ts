import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { userId, filePath } = await request.json();

    if (!userId || !filePath) {
      return NextResponse.json(
        {
          error: "Missing userId or filePath",
        },
        {
          status: 400,
        }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const geminiApiKey =
      process.env.GEMINI_API_KEY;

    if (!supabaseUrl) {
      return NextResponse.json(
        {
          error:
            "NEXT_PUBLIC_SUPABASE_URL is missing",
        },
        {
          status: 500,
        }
      );
    }

    if (!serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is missing",
        },
        {
          status: 500,
        }
      );
    }

    if (!geminiApiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing",
        },
        {
          status: 500,
        }
      );
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    /*
     * Download resume from Supabase Storage
     */
    const {
      data: fileData,
      error: downloadError,
    } =
      await supabase.storage
        .from("resumes")
        .download(filePath);

    if (downloadError || !fileData) {
      console.error(
        "Resume download error:",
        downloadError
      );

      return NextResponse.json(
        {
          error:
            downloadError?.message ||
            "Unable to download resume",
        },
        {
          status: 500,
        }
      );
    }

    const buffer = Buffer.from(
      await fileData.arrayBuffer()
    );

    console.log(
      "Resume downloaded successfully:",
      filePath
    );

    console.log(
      "Resume size:",
      buffer.length,
      "bytes"
    );

    /*
     * Send PDF to Python NLP service
     */
    const formData = new FormData();

    const pdfBlob = new Blob(
      [buffer],
      {
        type: "application/pdf",
      }
    );

    formData.append(
      "file",
      pdfBlob,
      "resume.pdf"
    );

    const nlpResponse = await fetch(
      "http://127.0.0.1:5000/extract-text",
      {
        method: "POST",
        body: formData,
      }
    );

    let nlpResult;

    try {
      nlpResult =
        await nlpResponse.json();
    } catch {
      return NextResponse.json(
        {
          error:
            "Python NLP service returned an invalid response.",
        },
        {
          status: 500,
        }
      );
    }

    if (!nlpResponse.ok) {
      console.error(
        "NLP service error:",
        nlpResult
      );

      return NextResponse.json(
        {
          error:
            nlpResult.error ||
            "Python PDF extraction failed.",
        },
        {
          status: 500,
        }
      );
    }

    const extractedText =
      nlpResult.text || "";

    console.log(
      "PDF text extracted successfully"
    );

    console.log(
      "Extracted text length:",
      extractedText.length
    );

    if (!extractedText) {
      return NextResponse.json(
        {
          error:
            "Could not extract text from the PDF.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * Save extracted text in resumes table
     */
    const {
      error: resumeUpdateError,
    } =
      await supabase
        .from("resumes")
        .update({
          extracted_text:
            extractedText,
        })
        .eq("student_id", userId)
        .eq("file_url", filePath);

    if (resumeUpdateError) {
      console.error(
        "Resume text update error:",
        resumeUpdateError
      );
    }

    /*
     * Limit text sent to Gemini
     */
    const resumeText =
      extractedText.slice(0, 20000);

    /*
     * Initialize Gemini
     */
    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
    });

    /*
     * Gemini skill extraction
     */
    const prompt = `
You are an AI skill extraction system for
a college project called SkillBridge:
Industry Gap Analyzer.

Analyze the resume text below.

Return ONLY valid JSON.

Use exactly this format:

{
  "skills": [
    "Java",
    "Python",
    "SQL"
  ]
}

Rules:

1. Include only technical skills.

2. Include programming languages.

3. Include frameworks and libraries.

4. Include databases.

5. Include development tools.

6. Include cloud technologies.

7. Include DevOps technologies.

8. Include AI and machine learning technologies.

9. Do not include soft skills.

10. Do not include job titles.

11. Do not include company names.

12. Do not include college names.

13. Do not include personal information.

14. Do not duplicate skills.

15. Use commonly recognized skill names.

Resume:

${resumeText}
`;

   const response =
  await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: prompt,
  });

    const resultText =
      response.text?.trim() || "";

    console.log(
      "Gemini raw response:",
      resultText
    );

    if (!resultText) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Clean Gemini markdown JSON
     */
    const cleanedText =
      resultText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    let result;

    try {
      result =
        JSON.parse(cleanedText);
    } catch (error) {
      console.error(
        "Gemini JSON parsing error:",
        error
      );

      return NextResponse.json(
        {
          error:
            "Gemini returned invalid JSON.",
        },
        {
          status: 500,
        }
      );
    }

    const detectedSkills =
      Array.isArray(result.skills)
        ? result.skills
        : [];

    console.log(
      "AI detected skills:",
      detectedSkills
    );

    /*
     * Load SkillBridge skills
     */
    const {
      data: availableSkills,
      error: skillsError,
    } =
      await supabase
        .from("skills")
        .select("id, name");

    if (skillsError) {
      console.error(
        "Skills table error:",
        skillsError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load SkillBridge skills.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Match Gemini skills with
     * SkillBridge database skills.
     */
    const matchedSkills =
      (availableSkills || []).filter(
        (dbSkill) =>
          detectedSkills.some(
            (aiSkill: string) =>
              aiSkill
                .toLowerCase()
                .trim() ===
              dbSkill.name
                .toLowerCase()
                .trim()
          )
      );

    console.log(
      "Matched SkillBridge skills:",
      matchedSkills.map(
        (skill) => skill.name
      )
    );

    /*
     * Remove previous automatically
     * detected skills for this student.
     */
    const {
      error: deleteError,
    } =
      await supabase
        .from("student_skills")
        .delete()
        .eq("student_id", userId);

    if (deleteError) {
      console.error(
        "Student skills delete error:",
        deleteError
      );

      return NextResponse.json(
        {
          error:
            "Unable to update student skills.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Insert detected matching skills.
     */
    if (matchedSkills.length > 0) {
      const skillRows =
        matchedSkills.map(
          (skill) => ({
            student_id: userId,
            skill_id: skill.id,
            proficiency: 1,
          })
        );

      const {
        error: insertError,
      } =
        await supabase
          .from("student_skills")
          .insert(skillRows);

      if (insertError) {
        console.error(
          "Student skills insert error:",
          insertError
        );

        return NextResponse.json(
          {
            error:
              "Unable to save detected skills.",
          },
          {
            status: 500,
          }
        );
      }
    }

    /*
     * Return final result
     */
    return NextResponse.json({
      success: true,

      skills: detectedSkills,

      matchedSkills:
        matchedSkills.map(
          (skill) => skill.name
        ),

      extractedTextLength:
        extractedText.length,

      message:
        "Resume analyzed successfully.",
    });
  } catch (error) {
    console.error(
      "Resume analysis error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Resume analysis failed",
      },
      {
        status: 500,
      }
    );
  }
}