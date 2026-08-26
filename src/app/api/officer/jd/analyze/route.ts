import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { parseDocumentText } from '@/lib/ai/documentParser';
import { extractJobDescriptionWithGemini } from '@/lib/ai/geminiService';

export async function POST(req: NextRequest) {
  try {
    // 1. RBAC Verification
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    let rawText = '';
    const contentType = req.headers.get('content-type') || '';

    // 2. Parse Multipart Form (File upload) or JSON Body
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const textInput = formData.get('text') as string | null;

      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const parseResult = await parseDocumentText(buffer, file.name, file.type);
        rawText = parseResult.text;
      } else if (textInput && textInput.trim()) {
        rawText = textInput.trim();
      } else {
        return NextResponse.json(
          { success: false, error: 'Please upload a valid PDF file or paste the job description text.' },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json();
      if (!body.text || !body.text.trim()) {
        return NextResponse.json(
          { success: false, error: 'Job description text is empty. Please provide valid text.' },
          { status: 400 }
        );
      }
      rawText = body.text.trim();
    }

    if (rawText.length < 30) {
      return NextResponse.json(
        { success: false, error: 'Job description content is too short to analyze. Please provide a complete JD.' },
        { status: 400 }
      );
    }

    // 3. Invoke Gemini Structured Extraction Service
    const extractedData = await extractJobDescriptionWithGemini(rawText);

    return NextResponse.json({
      success: true,
      message: 'Job description successfully analyzed by Gemini GenAI.',
      data: extractedData,
      rawText,
    });
  } catch (error: unknown) {
    console.error('JD Analysis API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze job description.',
      },
      { status: 500 }
    );
  }
}
