import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function createFallbackRoadmap(
  jobRole: {
    title: string;
    description: string | null;
  },
  missingSkills: any[],
  lowSkills: any[],
  allRequirements: any[]
) {
  const gapSkills = [
    ...missingSkills.map((skill) => skill.name),
    ...lowSkills.map((skill) => skill.name),
  ];

  const uniqueGapSkills = Array.from(
    new Set(gapSkills)
  );

  const roleSkills = allRequirements
    .map((requirement) => {
      const skill = Array.isArray(requirement.skills)
        ? requirement.skills[0]
        : requirement.skills;

      return skill?.name;
    })
    .filter(Boolean);

  const skillsToLearn =
    uniqueGapSkills.length > 0
      ? uniqueGapSkills
      : roleSkills;

  const weeks = Math.min(
    Math.max(skillsToLearn.length, 4),
    8
  );

  const steps: any[] = [];

  const chunkSize = Math.max(
    1,
    Math.ceil(skillsToLearn.length / weeks)
  );

  for (let i = 0; i < weeks; i++) {
    const start = i * chunkSize;

    const weekSkills = skillsToLearn.slice(
      start,
      start + chunkSize
    );

    if (weekSkills.length === 0) {
      break;
    }

    const skillText = weekSkills.join(", ");

    const topics = weekSkills.flatMap(
      (skill: string) => {
        const normalized = skill.toLowerCase();

        if (
          normalized.includes("python")
        ) {
          return [
            "Python syntax and programming fundamentals",
            "Functions, modules and object-oriented programming",
            "Working with data using Python",
          ];
        }

        if (
          normalized.includes("sql") ||
          normalized.includes("postgres") ||
          normalized.includes("mysql")
        ) {
          return [
            "SQL fundamentals",
            "Filtering, sorting and aggregation",
            "JOINs and relational database concepts",
          ];
        }

        if (
          normalized.includes("machine learning")
        ) {
          return [
            "Supervised and unsupervised learning",
            "Feature engineering",
            "Model training and evaluation",
          ];
        }

        if (
          normalized.includes("deep learning")
        ) {
          return [
            "Neural network fundamentals",
            "Training and validation",
            "Model evaluation and improvement",
          ];
        }

        if (
          normalized.includes("docker")
        ) {
          return [
            "Containerization concepts",
            "Dockerfiles and images",
            "Running applications with containers",
          ];
        }

        if (
          normalized.includes("git") ||
          normalized.includes("github")
        ) {
          return [
            "Git fundamentals",
            "Branches and commits",
            "Remote repositories and collaboration",
          ];
        }

        if (
          normalized.includes("java")
        ) {
          return [
            "Java programming fundamentals",
            "Object-oriented programming",
            "Collections and exception handling",
          ];
        }

        if (
          normalized.includes("rest")
        ) {
          return [
            "REST architecture",
            "HTTP methods and status codes",
            "API testing and JSON",
          ];
        }

        return [
          `${skill} fundamentals`,
          `Intermediate ${skill} concepts`,
          `Practical application of ${skill}`,
        ];
      }
    );

    const activities = weekSkills.map(
      (skill: string) =>
        `Practice ${skill} through hands-on exercises and small implementation tasks`
    );

    let project = "";

    if (i === weeks - 1) {
      project = `Build an end-to-end ${jobRole.title} project using the required skills: ${skillsToLearn.join(
        ", "
      )}`;
    } else if (weekSkills.length === 1) {
      project = `Create a small practical project using ${skillText}`;
    } else {
      project = `Create a mini project combining ${skillText}`;
    }

    steps.push({
      week: i + 1,
      title: `${skillText} Development`,
      skills: weekSkills,
      topics: Array.from(new Set(topics)),
      activities,
      project,
      resources: [
        `${skillText} official documentation`,
        "Free interactive tutorials",
        "Hands-on practice problems",
      ],
    });
  }

  return {
    summary:
      uniqueGapSkills.length > 0
        ? `The student needs to improve ${uniqueGapSkills.join(
            ", "
          )} to become more prepared for the ${jobRole.title} role. This roadmap prioritizes missing and low-proficiency skills before moving toward practical projects and industry-oriented development.`
        : `The student currently satisfies the required skill levels for ${jobRole.title}. This roadmap focuses on strengthening those skills through intermediate concepts, practical exercises and an end-to-end project.`,
    estimated_duration: `${steps.length} weeks`,
    steps,
  };
}

export async function POST(request: Request) {
  try {
    const { userId, jobRoleId } =
      await request.json();

    if (!userId || !jobRoleId) {
      return NextResponse.json(
        {
          error:
            "Missing userId or jobRoleId",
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

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    /*
     * Get job role
     */
    const {
      data: jobRole,
      error: jobRoleError,
    } = await supabase
      .from("job_roles")
      .select(
        "id, title, description"
      )
      .eq("id", jobRoleId)
      .single();

    if (jobRoleError || !jobRole) {
      return NextResponse.json(
        {
          error: "Job role not found.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * Get job requirements
     */
    const {
      data: requirements,
      error: requirementsError,
    } = await supabase
      .from("job_requirements")
      .select(
        `
        skill_id,
        importance,
        required_proficiency,
        skills (
          id,
          name,
          category
        )
        `
      )
      .eq("job_role_id", jobRoleId);

    if (requirementsError) {
      console.error(
        "Job requirements error:",
        requirementsError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load job requirements.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Get student's skills
     */
    const {
      data: studentSkills,
      error: studentSkillsError,
    } = await supabase
      .from("student_skills")
      .select(
        `
        skill_id,
        proficiency,
        skills (
          id,
          name,
          category
        )
        `
      )
      .eq("student_id", userId);

    if (studentSkillsError) {
      console.error(
        "Student skills error:",
        studentSkillsError
      );

      return NextResponse.json(
        {
          error:
            "Unable to load student skills.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Convert student's skills into
     * an easy lookup map.
     */
    const studentSkillMap =
      new Map<number, number>();

    for (
      const studentSkill of
        studentSkills || []
    ) {
      studentSkillMap.set(
        studentSkill.skill_id,
        studentSkill.proficiency
      );
    }

    /*
     * Find missing and low-proficiency
     * skills.
     */
    const missingSkills: any[] = [];
    const lowSkills: any[] = [];

    for (
      const requirement of
        requirements || []
    ) {
      const skill =
        Array.isArray(requirement.skills)
          ? requirement.skills[0]
          : requirement.skills;

      if (!skill) {
        continue;
      }

      const currentLevel =
        studentSkillMap.get(
          requirement.skill_id
        ) || 0;

      const requiredLevel =
        requirement.required_proficiency ||
        1;

      if (currentLevel === 0) {
        missingSkills.push({
          name: skill.name,
          category: skill.category,
          requiredProficiency:
            requiredLevel,
          importance:
            requirement.importance,
        });
      } else if (
        currentLevel < requiredLevel
      ) {
        lowSkills.push({
          name: skill.name,
          category: skill.category,
          currentProficiency:
            currentLevel,
          requiredProficiency:
            requiredLevel,
          importance:
            requirement.importance,
        });
      }
    }

    /*
     * Create fallback roadmap first.
     *
     * This guarantees that SkillBridge
     * can generate a roadmap even when
     * Gemini is temporarily unavailable.
     */
    const fallbackRoadmap =
      createFallbackRoadmap(
        jobRole,
        missingSkills,
        lowSkills,
        requirements || []
      );

    let roadmap = fallbackRoadmap;
    let usedAI = false;

    /*
     * Try Gemini if API key exists.
     */
    if (geminiApiKey) {
      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
      });

      const gapText =
        missingSkills.length > 0 ||
        lowSkills.length > 0
          ? `
Missing skills:
${JSON.stringify(
  missingSkills,
  null,
  2
)}

Low proficiency skills:
${JSON.stringify(
  lowSkills,
  null,
  2
)}
`
          : `
The student currently satisfies
the required skill levels.

Generate an advanced improvement
roadmap to help the student become
more industry-ready.
`;

      const prompt = `
You are an AI career mentor for
SkillBridge: Industry Gap Analyzer.

Create a personalized learning roadmap
for a student who wants to become:

${jobRole.title}

Job role description:
${jobRole.description || "Not provided"}

${gapText}

Return ONLY valid JSON.

Use exactly this structure:

{
  "summary": "Short explanation of the student's current gap.",
  "estimated_duration": "8 weeks",
  "steps": [
    {
      "week": 1,
      "title": "Learn SQL fundamentals",
      "skills": ["SQL"],
      "topics": [
        "SELECT queries",
        "WHERE conditions",
        "JOINs"
      ],
      "activities": [
        "Practice 10 SQL queries",
        "Build a small database"
      ],
      "project": "Create a student database project",
      "resources": [
        "SQL documentation",
        "Practice problems"
      ]
    }
  ]
}

Rules:

1. Create a realistic roadmap.

2. Prioritize missing skills first.

3. Include low-proficiency skills.

4. Do not recommend skills unrelated
to the selected job role.

5. Start with fundamentals.

6. Progress toward intermediate and
advanced topics.

7. Include practical activities.

8. Include at least one project.

9. Make the roadmap suitable for a
college student.

10. Do not use paid resources as the
only learning option.

11. Keep resource names generic.

12. Do not invent URLs.

13. Prefer hands-on learning.

14. Keep the roadmap between 4 and
10 weeks.

15. Return valid JSON only.
`;

      let response;
      let lastError: unknown = null;

      /*
       * Try Gemini up to 3 times.
       */
      for (
        let attempt = 1;
        attempt <= 3;
        attempt++
      ) {
        try {
          console.log(
            `Gemini roadmap attempt ${attempt}`
          );

          response =
            await ai.models.generateContent({
              model:
                "gemini-3.6-flash",
              contents: prompt,
            });

          break;
        } catch (error) {
          lastError = error;

          console.log(
            `Gemini roadmap attempt ${attempt} failed:`,
            error
          );

          if (attempt < 3) {
            await new Promise(
              (resolve) =>
                setTimeout(
                  resolve,
                  attempt * 2000
                )
            );
          }
        }
      }

      /*
       * Use Gemini response if successful.
       */
      if (response) {
        const resultText =
          response.text?.trim() || "";

        if (resultText) {
          console.log(
            "Gemini roadmap response:",
            resultText
          );

          const cleanedText =
            resultText
              .replace(
                /```json/gi,
                ""
              )
              .replace(
                /```/g,
                ""
              )
              .trim();

          try {
            const aiRoadmap =
              JSON.parse(
                cleanedText
              );

            if (
              Array.isArray(
                aiRoadmap.steps
              ) &&
              aiRoadmap.steps.length > 0
            ) {
              roadmap = aiRoadmap;
              usedAI = true;

              console.log(
                "Using AI-generated roadmap."
              );
            } else {
              console.log(
                "Gemini roadmap format invalid. Using fallback."
              );
            }
          } catch (error) {
            console.error(
              "Gemini roadmap JSON parsing error:",
              error
            );

            console.log(
              "Using fallback roadmap."
            );
          }
        }
      } else {
        console.log(
          "Gemini unavailable after retries."
        );

        console.log(
          "Last Gemini error:",
          lastError
        );
      }
    } else {
      console.log(
        "GEMINI_API_KEY not available. Using fallback roadmap."
      );
    }

    /*
     * Delete previous roadmap for the
     * same student and job role.
     */
    const {
      error: deleteError,
    } = await supabase
      .from("learning_roadmaps")
      .delete()
      .eq("student_id", userId)
      .eq("job_role_id", jobRoleId);

    if (deleteError) {
      console.error(
        "Roadmap delete error:",
        deleteError
      );

      return NextResponse.json(
        {
          error:
            "Unable to replace previous roadmap.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * Save roadmap
     */
    const {
      data: savedRoadmap,
      error: saveError,
    } = await supabase
      .from("learning_roadmaps")
      .insert({
        student_id: userId,
        job_role_id: jobRoleId,
        roadmap,
      })
      .select()
      .single();

    if (saveError) {
      console.error(
        "Roadmap save error:",
        saveError
      );

      return NextResponse.json(
        {
          error:
            "Unable to save learning roadmap.",
        },
        {
          status: 500,
        }
      );
    }

    console.log(
      usedAI
        ? "Roadmap generated using Gemini AI."
        : "Roadmap generated using SkillBridge fallback."
    );

    return NextResponse.json({
      success: true,
      source: usedAI
        ? "ai"
        : "fallback",
      roadmap: savedRoadmap,
    });
  } catch (error) {
    console.error(
      "Generate roadmap error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate learning roadmap.",
      },
      {
        status: 500,
      }
    );
  }
}