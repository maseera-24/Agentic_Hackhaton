import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

export const ExtractedJobDescriptionSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  role: z.string().min(1, 'Role title is required'),
  packageLpa: z.number().min(0).default(12.0),
  location: z.string().default('Bengaluru, India (Hybrid)'),
  jobType: z.enum(['FULL_TIME', 'INTERN_TO_FTE', 'INTERNSHIP']).default('FULL_TIME'),
  minimumCgpa: z.number().min(0).max(10).default(7.0),
  allowedBranches: z.array(z.string()).default([
    'Computer Science and Engineering',
    'Information Science and Engineering',
    'Electronics and Communication Engineering',
  ]),
  maxBacklogs: z.number().min(0).default(0),
  graduationYears: z.array(z.number()).default([2026]),
  requiredSkills: z.array(z.string()).min(1, 'At least one required skill is required'),
  preferredSkills: z.array(z.string()).default([]),
  interviewProcess: z.array(z.string()).default(['Online Assessment', 'Technical Interview', 'HR Round']),
  otherEligibilityCriteria: z.array(z.string()).default([]),
  summary: z.string().optional(),
});

export type ExtractedJobDescription = z.infer<typeof ExtractedJobDescriptionSchema>;

/**
 * Initializes Google GenAI client using server environment variable.
 */
function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
    throw new Error(
      'Gemini API key is not configured. Please set a valid GEMINI_API_KEY in your .env.local file.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

const SYSTEM_INSTRUCTION = `You are a specialized Placement Operations AI Assistant for college campus recruitment.
Your task is to analyze company Job Descriptions (JDs) and extract structured recruitment and eligibility requirements with extreme precision.

STRICT EXTRACTION RULES:
1. Extract ONLY facts present in the JD. Do not hallucinate or invent criteria.
2. If package is mentioned (e.g. "18 LPA", "15,00,000 CTC", "12-14 LPA"), normalize to a single numeric float in LPA (e.g. 18.0, 15.0, 13.0). If not specified, default to 10.0.
3. If minimum CGPA is mentioned (e.g. "7.5 CGPA", "70%", "8.0 and above"), normalize to a 10.0 scale float (e.g. 7.5, 7.0, 8.0). If none mentioned, default to 6.5.
4. Normalize engineering branches to standard Indian college names:
   - "Computer Science and Engineering"
   - "Information Science and Engineering"
   - "Electronics and Communication Engineering"
   - "Artificial Intelligence and Data Science"
   - "Electrical and Electronics Engineering"
   - "Mechanical Engineering"
   If "All engineering branches" or "B.Tech/BE" is mentioned, include the relevant tech branches.
5. Backlogs: If "No backlogs", "0 active backlogs", or "clear history" is mentioned, set maxBacklogs: 0.
6. Graduation Year: Default to 2026 or extract explicitly mentioned batches (e.g. 2026, 2027).
7. Required Skills: Extract core technologies, programming languages, algorithms, and frameworks (e.g. ["Java", "DSA", "React", "SQL"]).
8. Preferred Skills: Extract nice-to-have skills or tools (e.g. ["Docker", "AWS", "Kafka"]).
9. Interview Process: Extract rounds (e.g. ["Online Coding Test", "Technical Round 1", "System Design", "HR Interview"]).
10. Return strictly a single valid JSON object. Do not include markdown backticks around JSON unless specified by response_mime_type. Do NOT make student eligibility decisions or evaluate candidates.`;

/**
 * Analyzes raw JD text using Google Gemini and returns validated structured requirements.
 */
export async function extractJobDescriptionWithGemini(
  rawText: string
): Promise<ExtractedJobDescription> {
  const ai = getGenAIClient();

  const prompt = `Analyze the following Campus Job Description and extract all structured eligibility criteria and role details:

=== JOB DESCRIPTION START ===
${rawText}
=== JOB DESCRIPTION END ===

Return the structured JSON output adhering to this exact schema:
{
  "companyName": "string",
  "role": "string",
  "packageLpa": number (e.g. 18.5),
  "location": "string",
  "jobType": "FULL_TIME" | "INTERN_TO_FTE" | "INTERNSHIP",
  "minimumCgpa": number (e.g. 7.5),
  "allowedBranches": string[] (e.g. ["Computer Science and Engineering", "Information Science and Engineering"]),
  "maxBacklogs": number (e.g. 0),
  "graduationYears": number[] (e.g. [2026]),
  "requiredSkills": string[] (e.g. ["Java", "DSA", "SQL"]),
  "preferredSkills": string[] (e.g. ["Docker", "Kubernetes"]),
  "interviewProcess": string[] (e.g. ["Online Assessment", "Technical Interview", "HR Round"]),
  "otherEligibilityCriteria": string[],
  "summary": "Brief 1-2 sentence executive summary of role"
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.1, // Low temperature for deterministic and accurate extraction
      },
    });

    const responseText = response.text?.trim() || '';

    if (!responseText) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    // Clean any leading/trailing formatting if present
    let jsonStr = responseText;
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.slice(7);
    }
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith('```')) {
      jsonStr = jsonStr.slice(0, -3);
    }
    jsonStr = jsonStr.trim();

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonStr);
    } catch {
      throw new Error('Failed to parse Gemini structured JSON output.');
    }

    // Server-side Zod validation
    const validationResult = ExtractedJobDescriptionSchema.safeParse(parsedJson);

    if (!validationResult.success) {
      console.warn('Gemini schema validation issue:', validationResult.error);
      // Fallback normalization
      const raw = parsedJson as Record<string, unknown>;
      return {
        companyName: String(raw.companyName || 'Company'),
        role: String(raw.role || 'Software Engineer'),
        packageLpa: typeof raw.packageLpa === 'number' ? raw.packageLpa : 12.0,
        location: String(raw.location || 'Bengaluru, India'),
        jobType: (raw.jobType as any) || 'FULL_TIME',
        minimumCgpa: typeof raw.minimumCgpa === 'number' ? raw.minimumCgpa : 7.0,
        allowedBranches: Array.isArray(raw.allowedBranches) && raw.allowedBranches.length > 0
          ? (raw.allowedBranches as string[])
          : ['Computer Science and Engineering', 'Information Science and Engineering'],
        maxBacklogs: typeof raw.maxBacklogs === 'number' ? raw.maxBacklogs : 0,
        graduationYears: Array.isArray(raw.graduationYears) ? (raw.graduationYears as number[]) : [2026],
        requiredSkills: Array.isArray(raw.requiredSkills) && raw.requiredSkills.length > 0
          ? (raw.requiredSkills as string[])
          : ['DSA', 'Problem Solving'],
        preferredSkills: Array.isArray(raw.preferredSkills) ? (raw.preferredSkills as string[]) : [],
        interviewProcess: Array.isArray(raw.interviewProcess) ? (raw.interviewProcess as string[]) : ['Technical Round', 'HR Round'],
        otherEligibilityCriteria: Array.isArray(raw.otherEligibilityCriteria) ? (raw.otherEligibilityCriteria as string[]) : [],
        summary: typeof raw.summary === 'string' ? raw.summary : '',
      };
    }

    return validationResult.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.includes('API key') || error.message.includes('GEMINI_API_KEY')) {
        throw error;
      }
      if (error.message.includes('quota') || error.message.includes('429')) {
        throw new Error('Gemini API quota exceeded or temporarily unavailable. Please try again shortly.');
      }
      if (error.message.includes('network') || error.message.includes('fetch')) {
        throw new Error('AI analysis service network timeout. Please check your internet connection.');
      }
      throw new Error(`Gemini analysis error: ${error.message}`);
    }
    throw new Error('An unexpected error occurred during Gemini AI analysis.');
  }
}
