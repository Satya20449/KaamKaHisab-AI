import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { createWorker } from 'tesseract.js';
import type { ExtractedTransactionDetails } from '../../../shared/types.js';

const require = createRequire(import.meta.url);

export interface OcrExtractionOutput {
  success: boolean;
  engine: 'tesseract-local' | 'pdf-parse-local' | 'none';
  confidence?: number;
  rawText: string;
  extracted: ExtractedTransactionDetails;
  error?: string;
}

export function parseTransactionText(rawText: string): ExtractedTransactionDetails {
  const cleaned = rawText.replace(/\r/g, '\n').trim();
  const details: ExtractedTransactionDetails = {
    rawTextSnippet: cleaned.slice(0, 500),
  };

  if (!cleaned) return details;

  // Amount extraction (look for ₹, Rs, INR, Paid, Amount)
  const amountPatterns = [
    /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:paid|amount|received|credited|sent|total)\s*[:\-]?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  ];
  for (const pat of amountPatterns) {
    const m = cleaned.match(pat);
    if (m && m[1]) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0 && val < 10000000) {
        details.amount = val;
        break;
      }
    }
  }

  // Date extraction
  const dateMatch = cleaned.match(
    /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})\b/i
  );
  if (dateMatch && dateMatch[1]) {
    details.date = dateMatch[1];
  }

  // UPI / UTR / Transaction Ref extraction
  const refPatterns = [
    /(?:UTR|UPI\s*Ref(?:\s*No\.?)?|Transaction\s*ID|Txn\s*ID|Ref(?:\s*No\.?)?|Reference)\s*[:\-#]?\s*([A-Za-z0-9\/\-]{6,32})/i,
    /\b(\d{12})\b/,
  ];
  for (const pat of refPatterns) {
    const m = cleaned.match(pat);
    if (m && m[1]) {
      details.referenceId = m[1].trim();
      break;
    }
  }

  // Sender / Receiver extraction
  const partyMatch = cleaned.match(
    /(?:Paid\s*to|To|From|Received\s*from|Sent\s*by|Sender|Receiver)\s*[:\-]?\s*([A-Za-z][A-Za-z0-9\s.&'-]{2,40})/i
  );
  if (partyMatch && partyMatch[1]) {
    details.senderOrReceiver = partyMatch[1].split('\n')[0].trim();
  }

  // Payment app / bank hint
  const appMatch = cleaned.match(
    /\b(Google\s*Pay|GPay|PhonePe|Paytm|BHIM|UPI|SBI|HDFC|ICICI|Axis\s*Bank|Bank\s*of\s*Baroda|Kotak|NEFT|IMPS)\b/i
  );
  if (appMatch && appMatch[1]) {
    details.paymentAppOrBank = appMatch[1];
  }

  return details;
}

function resolveLocalTessdataDir(): string | undefined {
  try {
    const pkg = require('@tesseract.js-data/eng') as { langPath?: string };
    if (pkg?.langPath && fs.existsSync(pkg.langPath)) {
      return pkg.langPath;
    }
    const pkgPath = require.resolve('@tesseract.js-data/eng/package.json');
    const pkgDir = path.dirname(pkgPath);
    for (const sub of ['4.0.0_best_int', '4.0.0']) {
      const candidate = path.join(pkgDir, sub);
      if (fs.existsSync(path.join(candidate, 'eng.traineddata.gz'))) {
        return candidate;
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function runLocalOcrOrPdfExtraction(
  filePath: string,
  mimeType: string
): Promise<OcrExtractionOutput> {
  try {
    if (mimeType === 'application/pdf') {
      const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>;
      const dataBuffer = fs.readFileSync(filePath);
      const parsed = await pdfParse(dataBuffer);
      const rawText = (parsed?.text || '').trim();
      if (!rawText) {
        return {
          success: false,
          engine: 'pdf-parse-local',
          rawText: '',
          extracted: {},
          error:
            'No selectable text found in this PDF (it may be a scanned image PDF). Please enter or correct the details manually.',
        };
      }
      return {
        success: true,
        engine: 'pdf-parse-local',
        confidence: 95,
        rawText,
        extracted: parseTransactionText(rawText),
      };
    }

    // Image OCR via local tesseract.js + @tesseract.js-data/eng
    const localLangPath = resolveLocalTessdataDir();
    const workerOptions: Record<string, unknown> = {
      errorHandler: () => {
        // Prevent uncaught worker thread errors from crashing the server
      },
    };
    if (localLangPath) {
      workerOptions.langPath = localLangPath;
      workerOptions.cacheMethod = 'none';
    }

    const worker = await createWorker('eng', 1, workerOptions);
    try {
      const result = await worker.recognize(filePath);
      const rawText = (result?.data?.text || '').trim();
      const confidence = Math.round(result?.data?.confidence || 0);
      if (!rawText) {
        return {
          success: false,
          engine: 'tesseract-local',
          confidence,
          rawText: '',
          extracted: {},
          error: 'OCR could not read clear text from this image. Please fill in the details manually.',
        };
      }
      return {
        success: true,
        engine: 'tesseract-local',
        confidence,
        rawText,
        extracted: parseTransactionText(rawText),
      };
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    return {
      success: false,
      engine: mimeType === 'application/pdf' ? 'pdf-parse-local' : 'tesseract-local',
      rawText: '',
      extracted: {},
      error:
        err instanceof Error
          ? `Local OCR could not process file (${err.message}). Manual entry is available.`
          : 'Local OCR failed. Manual entry is available.',
    };
  }
}
