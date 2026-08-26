import { extractText } from 'unpdf';

export interface ExtractedDocumentResult {
  text: string;
  filename?: string;
  fileType: 'pdf' | 'text' | 'pasted';
  wordCount: number;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Extracts clean readable text from a PDF Buffer or plain text string.
 */
export async function parseDocumentText(
  fileOrText: Buffer | string,
  filename?: string,
  mimeType?: string
): Promise<ExtractedDocumentResult> {
  if (typeof fileOrText === 'string') {
    const trimmed = fileOrText.trim();
    if (!trimmed) {
      throw new Error('Job description text is empty. Please provide valid text or upload a document.');
    }
    return {
      text: trimmed,
      fileType: 'pasted',
      wordCount: trimmed.split(/\s+/).length,
    };
  }

  const buffer = fileOrText;

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds the 10MB limit. Please upload a smaller document.');
  }

  if (buffer.length === 0) {
    throw new Error('Uploaded document is empty. Please upload a valid file.');
  }

  const isPdf =
    mimeType === 'application/pdf' ||
    (filename && filename.toLowerCase().endsWith('.pdf')) ||
    (buffer.length >= 4 && buffer.slice(0, 4).toString() === '%PDF');

  if (isPdf) {
    try {
      const { text } = await extractText(new Uint8Array(buffer));
      const extractedStr = Array.isArray(text) ? text.join('\n') : String(text || '');
      const cleaned = extractedStr.replace(/\r\n/g, '\n').trim();

      if (!cleaned || cleaned.length < 20) {
        throw new Error('Unable to extract readable text from this PDF. Please paste the job description text directly.');
      }

      return {
        text: cleaned,
        filename,
        fileType: 'pdf',
        wordCount: cleaned.split(/\s+/).length,
      };
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('Unable to extract')) {
        throw err;
      }
      throw new Error('Failed to parse PDF document. Please ensure it is a text-based PDF or paste the text directly.');
    }
  }

  // Treat as plain text / UTF-8
  try {
    const text = buffer.toString('utf-8').trim();
    if (!text) {
      throw new Error('Uploaded text file is empty.');
    }
    return {
      text,
      filename,
      fileType: 'text',
      wordCount: text.split(/\s+/).length,
    };
  } catch {
    throw new Error('Unable to read document contents. Please upload a valid PDF or UTF-8 text file.');
  }
}
