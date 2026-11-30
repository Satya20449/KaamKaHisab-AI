import PDFDocument from 'pdfkit';
import type { SessionState } from '../../../shared/types.js';
import { calculateWages, formatInr } from '../engine/wageCalculator.js';
import { generateDisputeIntelligence } from '../engine/disputeIntelligence.js';
import { generateComplaintDraft } from '../engine/complaintGenerator.js';
import { getGovernmentGuidance } from '../engine/governmentGuidance.js';
import path from 'path';
import fs from 'fs';
import type { Language } from '../../../shared/types.js';

function configureUnicodeFont(doc: PDFKit.PDFDocument, language: Language): { regular: string; bold: string } {
  const fontDirCandidates = [
    path.resolve(process.cwd(), 'fonts'),
    path.resolve(process.cwd(), 'backend/fonts'),
  ];
  const fontDir = fontDirCandidates.find((dir) => fs.existsSync(path.join(dir, 'NotoSans-Regular.ttf'))) || fontDirCandidates[0];
  const fontNames: Record<Language, { regular: string; bold: string }> = {
    en: { regular: 'NotoSans-Regular.ttf', bold: 'NotoSans-Bold.ttf' },
    hinglish: { regular: 'NotoSans-Regular.ttf', bold: 'NotoSans-Bold.ttf' },
    hi: { regular: 'NotoSansDevanagari-Regular.ttf', bold: 'NotoSansDevanagari-Bold.ttf' },
    sa: { regular: 'NotoSansDevanagari-Regular.ttf', bold: 'NotoSansDevanagari-Bold.ttf' },
    te: { regular: 'NotoSansTelugu-Regular.ttf', bold: 'NotoSansTelugu-Bold.ttf' },
    or: { regular: 'NotoSansOriya-Regular.ttf', bold: 'NotoSansOriya-Bold.ttf' },
    bn: { regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
    as: { regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
    ta: { regular: 'NotoSansTamil-Regular.ttf', bold: 'NotoSansTamil-Bold.ttf' },
    kn: { regular: 'NotoSansKannada-Regular.ttf', bold: 'NotoSansKannada-Bold.ttf' },
    ml: { regular: 'NotoSansMalayalam-Regular.ttf', bold: 'NotoSansMalayalam-Bold.ttf' },
    mr: { regular: 'NotoSansDevanagari-Regular.ttf', bold: 'NotoSansDevanagari-Bold.ttf' },
    gu: { regular: 'NotoSansGujarati-Regular.ttf', bold: 'NotoSansGujarati-Bold.ttf' },
    pa: { regular: 'NotoSansGurmukhi-Regular.ttf', bold: 'NotoSansGurmukhi-Bold.ttf' },
    ur: { regular: 'NotoSansArabic-Regular.ttf', bold: 'NotoSansArabic-Bold.ttf' },
  };
  const fonts = fontNames[language] || fontNames.en;
  const regularPath = path.join(fontDir, fonts.regular);
  const boldPath = path.join(fontDir, fonts.bold);
  if (fs.existsSync(regularPath) && fs.existsSync(boldPath)) {
    doc.registerFont('NotoRegular', regularPath);
    doc.registerFont('NotoBold', boldPath);
    return { regular: 'NotoRegular', bold: 'NotoBold' };
  }
  return { regular: 'Helvetica', bold: 'Helvetica-Bold' };
}

function addSectionHeader(
  doc: PDFKit.PDFDocument,
  title: string,
  fonts: { regular: string; bold: string } = { regular: 'Helvetica', bold: 'Helvetica-Bold' }
) {
  doc.moveDown(0.7);
  doc
    .font(fonts.bold)
    .fontSize(12)
    .fillColor('#0F294A')
    .text(title);
  doc
    .moveTo(50, doc.y + 2)
    .lineTo(545, doc.y + 2)
    .strokeColor('#CBD5E1')
    .lineWidth(0.8)
    .stroke();
  doc.moveDown(0.4);
  doc.font(fonts.regular).fontSize(10).fillColor('#1E293B');
}

export async function generateDisputeReportPdf(session: SessionState): Promise<Buffer> {
  const calc = calculateWages(session.workerInfo, session.payments, session.rateSegments);
  const analysis = generateDisputeIntelligence(session);
  const guidance = getGovernmentGuidance();

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const unicodeFonts = configureUnicodeFont(doc, session.language);
    doc.font(unicodeFonts.regular);
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 86).fill('#0F294A');
    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#FFFFFF')
      .text('KaamKaHisab AI – Wage Dispute Preparation Report', 50, 24);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#CBD5E1')
      .text(
        `Generated: ${new Date().toISOString().slice(0, 10)}  |  Session: ${session.sessionId}${session.isDemoMode ? '  |  SAMPLE DEMO MODE (Fictional)' : ''}`,
        50,
        52
      );

    doc.y = 102;
    if (session.isDemoMode) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#B45309')
        .text('NOTICE: SAMPLE / DEMO MODE — Fictional scenario for demonstration only. Not a verified worker claim.');
      doc.moveDown(0.4);
    }

    addSectionHeader(doc, '1. Worker & Employment Details (Worker-Reported)', unicodeFonts);
    const wi = session.workerInfo;
    doc.text(`Worker Name / Identifier: ${wi.name || 'Not provided'}`);
    doc.text(`Type of Work: ${wi.workType || 'Not provided'}`);
    doc.text(`Work Location: ${wi.workLocation || 'Not provided'}`);
    doc.text(`Employer / Contractor: ${wi.employerName || 'Not provided (Optional)'}`);
    doc.text(
      `Employment Period: ${wi.startDate || 'Not specified'} to ${wi.isOngoing ? 'Ongoing' : wi.endDate || 'Not specified'}`
    );

    addSectionHeader(doc, '2. Wage Agreement & Working-Day Summary');
    doc.text(
      `Agreed Wage: ${wi.agreedWage ? `${formatInr(wi.agreedWage)} (${wi.wageFrequency || 'daily'})` : 'Not provided'}`
    );
    doc.text(`Effective Daily Rate: ${formatInr(calc.effectiveDailyRate)}/day`);
    doc.text(
      `Working Days: ${calc.reportedWorkingDays} reported (${calc.confirmedWorkingDays} confirmed, ${calc.estimatedOrUnverifiedDays} uncertain/unverified, ${calc.nonWorkingDays} non-working days excluded)`
    );

    addSectionHeader(doc, '3. Step-by-Step Wage Calculation');
    for (const step of calc.steps) {
      doc.font('Helvetica-Bold').text(`• ${step.label}: `, { continued: true });
      doc.font('Helvetica').text(`${step.formula} => ${formatInr(Math.abs(step.amount))}`);
      if (step.note) {
        doc.fontSize(9).fillColor('#475569').text(`  Note: ${step.note}`).fontSize(10).fillColor('#1E293B');
      }
    }
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0F294A');
    if (calc.hasOverpaymentDiscrepancy) {
      doc.text(
        `Calculated Result: Payments exceed expected wages by ${formatInr(calc.overpaymentOrDiscrepancy)} (Clarification needed)`
      );
    } else {
      doc.text(`Potential Unpaid Amount (Subject to Verification): ${formatInr(calc.potentialUnpaidWages)}`);
    }
    doc.font('Helvetica').fontSize(10).fillColor('#1E293B');

    addSectionHeader(doc, '4. Payments Received');
    if (session.payments.length === 0) {
      doc.text('No payments reported (₹0).');
    } else {
      session.payments.forEach((p, idx) => {
        doc.text(
          `${idx + 1}. ${formatInr(p.amount)} — Type: ${p.type} | Method: ${p.method || 'unknown'}${p.date ? ` | Date: ${p.date}` : ''}${p.note ? ` (${p.note})` : ''}`
        );
      });
    }

    addSectionHeader(doc, '5. Evidence Summary & Missing Evidence');
    if (analysis.availableEvidenceSummary.length === 0) {
      doc.text('Uploaded Evidence: None uploaded yet.');
    } else {
      doc.font('Helvetica-Bold').text('Uploaded Evidence:');
      doc.font('Helvetica');
      analysis.availableEvidenceSummary.forEach((line) => doc.text(`• ${line}`));
    }
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').text('Missing / Needs-Verification Checklist Items:');
    doc.font('Helvetica');
    if (analysis.missingEvidenceSummary.length === 0) {
      doc.text('• All checklist items marked available.');
    } else {
      analysis.missingEvidenceSummary.forEach((line) => doc.text(`• ${line}`));
    }

    addSectionHeader(doc, '6. Dispute Explanation & Inconsistencies');
    doc.text(analysis.situationSummary);
    if (analysis.inconsistencies.length > 0) {
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').fillColor('#B45309').text('Items Requiring Clarification:');
      doc.font('Helvetica').fillColor('#1E293B');
      analysis.inconsistencies.forEach((item) => doc.text(`• ${item}`));
    }

    addSectionHeader(doc, '7. Suggested Next Steps & Official Grievance Channels');
    analysis.suggestedNextSteps.forEach((step, i) => doc.text(`${i + 1}. ${step}`));
    doc.moveDown(0.3);
    guidance.channels.slice(0, 3).forEach((ch) => {
      doc.text(`• ${ch.name}${ch.url ? ` (${ch.url})` : ''}: ${ch.whenApplicable}`);
    });

    doc.moveDown(0.8);
    doc
      .fontSize(8.5)
      .fillColor('#64748B')
      .text(guidance.disclaimer);

    doc.end();
  });
}

export async function generateComplaintPdf(session: SessionState): Promise<Buffer> {
  const draft = generateComplaintDraft(session);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const unicodeFonts = configureUnicodeFont(doc, session.language);
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, doc.page.width, 74).fill('#0F294A');
    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#FFFFFF')
      .text('KaamKaHisab AI – Draft Wage Dispute Complaint', 50, 22);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#FDE68A')
      .text('DRAFT DOCUMENT — REQUIRES WORKER REVIEW & SIGNATURE BEFORE SUBMISSION', 50, 46);

    doc.y = 92;
    doc.font(unicodeFonts.regular).fontSize(10).fillColor('#1E293B').text(
      session.language === 'en' || session.language === 'hinglish'
        ? draft.englishDraft
        : `${draft.localizedDraft}\n\n${draft.englishDraft}`,
      {
      lineGap: 3,
      }
    );

    doc.end();
  });
}
