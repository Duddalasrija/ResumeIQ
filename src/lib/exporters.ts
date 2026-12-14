import { jsPDF } from 'jspdf';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { saveAs } from 'file-saver';
import type {
  BuilderResumeData,
  JobMatchRecord,
  ResumeReportRecord,
  ResumeTemplateId,
} from '../types/resume';

export function downloadAnalysisPdfReport(
  report: ResumeReportRecord,
  jobMatch?: JobMatchRecord | null
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(32);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addBody = (text: string, indent = 0, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    lines.forEach((line) => {
      ensureSpace(15);
      doc.text(line, margin + indent, y);
      y += 14;
    });
  };

  const addBulletList = (items: string[]) => {
    if (!items.length) {
      addBody('None identified.', 8, [100, 116, 139]);
      return;
    }
    items.forEach((item) => {
      addBody(`•  ${item}`, 8);
    });
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('ResumeIQ Analysis Report', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Candidate: ${report.candidateName}   |   File: ${report.fileName}   |   Generated: ${new Date(report.createdAtMs).toLocaleDateString()}`,
    margin,
    58
  );
  y = 108;

  // Overview & ATS Score
  const payload = report.analysisPayload;
  addHeading('1. Resume Overview & ATS Compatibility');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(67, 56, 202);
  doc.text(`Estimated ATS Score: ${report.atsScore} / 100`, margin, y);
  y += 16;
  addBody(payload.atsEvaluation.disclaimer, 0, [100, 116, 139]);
  y += 4;
  if (payload.professionalSummary) {
    addBody(`Summary: ${payload.professionalSummary}`);
  }
  addBody(
    `Technical Skills (${payload.technicalSkills.length}): ${payload.technicalSkills.join(', ') || 'None detected'}`
  );

  // Score Breakdown
  addHeading('2. ATS Category Breakdown');
  payload.atsEvaluation.categories.forEach((cat) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`${cat.category}: ${cat.score} / ${cat.maxScore}`, margin, y);
    y += 13;
    addBody(cat.explanation, 8);
  });

  // Strengths & Weaknesses
  addHeading('3. Resume Strengths');
  addBulletList(payload.strengths);

  addHeading('4. Areas for Improvement & Weaknesses');
  addBulletList(payload.weaknesses);

  addHeading('5. Missing Information & ATS Issues');
  addBulletList([...payload.missingInformation, ...payload.atsEvaluation.issues]);

  // Job Match Section (when available)
  if (jobMatch) {
    addHeading(`6. Job Match Analysis — ${jobMatch.jobTitle}`);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(67, 56, 202);
    doc.text(`Compatibility Score: ${jobMatch.compatibilityScore}%`, margin, y);
    y += 16;
    addBody(
      `Matching Technical Skills: ${jobMatch.matchPayload.matchingTechnicalSkills.join(', ') || 'None'}`
    );
    addBody(
      `Missing Keywords: ${jobMatch.matchPayload.keywordsMissing.join(', ') || 'None'}`
    );
    addBulletList(jobMatch.matchPayload.alignmentSuggestions);
  }

  // Actionable Recommendations
  addHeading(jobMatch ? '7. Improvement Recommendations' : '6. Improvement Recommendations');
  addBulletList([
    ...payload.improvementRecommendations,
    ...payload.actionableSuggestions,
  ]);

  const safeName = report.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`ResumeIQ_Report_${safeName}.pdf`);
}

export function downloadBuilderPdf(
  data: BuilderResumeData,
  templateId: ResumeTemplateId
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 46;

  const accentRgb: [number, number, number] =
    templateId === 'executive'
      ? [30, 58, 138]
      : templateId === 'modern'
        ? [79, 70, 229]
        : [15, 23, 42];

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 40) {
      doc.addPage();
      y = 44;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(28);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...accentRgb);
    doc.text(title.toUpperCase(), margin, y);
    y += 4;
    doc.setDrawColor(...accentRgb);
    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 13;
  };

  const drawText = (text: string, opts?: { bold?: boolean; size?: number; indent?: number; color?: [number, number, number] }) => {
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(opts?.size ?? 9.5);
    doc.setTextColor(...(opts?.color ?? [30, 41, 59]));
    const indent = opts?.indent ?? 0;
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    lines.forEach((line) => {
      ensureSpace(14);
      doc.text(line, margin + indent, y);
      y += 13;
    });
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(data.personalDetails.fullName || 'Your Name', margin, y);
  y += 16;

  const contactParts = [
    data.personalDetails.email,
    data.personalDetails.phone,
    data.personalDetails.location,
    data.personalDetails.linkedin,
    data.personalDetails.portfolio,
  ].filter(Boolean);
  if (contactParts.length) {
    drawText(contactParts.join('  |  '), { size: 9, color: [71, 85, 105] });
  }

  if (data.careerObjective.trim()) {
    drawSectionTitle('Professional Summary');
    drawText(data.careerObjective.trim());
  }

  if (data.skills.technical.length || data.skills.soft.length) {
    drawSectionTitle('Skills');
    if (data.skills.technical.length) {
      drawText(`Technical: ${data.skills.technical.join(', ')}`);
    }
    if (data.skills.soft.length) {
      drawText(`Soft Skills: ${data.skills.soft.join(', ')}`);
    }
  }

  if (data.workExperience.length) {
    drawSectionTitle('Work Experience');
    data.workExperience.forEach((exp) => {
      ensureSpace(32);
      drawText(`${exp.role} — ${exp.company}`, { bold: true, size: 10 });
      drawText(`${exp.duration}${exp.location ? ` · ${exp.location}` : ''}`, {
        size: 8.5,
        color: [100, 116, 139],
      });
      exp.highlights.filter(Boolean).forEach((h) => drawText(`•  ${h}`, { indent: 10 }));
      y += 4;
    });
  }

  if (data.internships.length) {
    drawSectionTitle('Internships');
    data.internships.forEach((intern) => {
      ensureSpace(30);
      drawText(`${intern.role} — ${intern.company}`, { bold: true, size: 10 });
      drawText(`${intern.duration}${intern.location ? ` · ${intern.location}` : ''}`, {
        size: 8.5,
        color: [100, 116, 139],
      });
      intern.highlights.filter(Boolean).forEach((h) => drawText(`•  ${h}`, { indent: 10 }));
      y += 4;
    });
  }

  if (data.projects.length) {
    drawSectionTitle('Projects');
    data.projects.forEach((proj) => {
      ensureSpace(28);
      const tech = proj.technologies.length ? ` (${proj.technologies.join(', ')})` : '';
      drawText(`${proj.name}${tech}`, { bold: true, size: 10 });
      if (proj.duration) {
        drawText(proj.duration, { size: 8.5, color: [100, 116, 139] });
      }
      proj.highlights.filter(Boolean).forEach((h) => drawText(`•  ${h}`, { indent: 10 }));
      y += 4;
    });
  }

  if (data.education.length) {
    drawSectionTitle('Education');
    data.education.forEach((edu) => {
      ensureSpace(24);
      drawText(`${edu.degree}${edu.field ? ` in ${edu.field}` : ''} — ${edu.institution}`, {
        bold: true,
        size: 10,
      });
      drawText(
        `${edu.duration}${edu.gpaOrGrade ? ` · Grade: ${edu.gpaOrGrade}` : ''}`,
        { size: 8.5, color: [100, 116, 139] }
      );
    });
  }

  if (data.certifications.length) {
    drawSectionTitle('Certifications');
    data.certifications.filter(Boolean).forEach((c) => drawText(`•  ${c}`, { indent: 8 }));
  }

  if (data.achievements.length) {
    drawSectionTitle('Achievements');
    data.achievements.filter(Boolean).forEach((a) => drawText(`•  ${a}`, { indent: 8 }));
  }

  if (data.languages.length) {
    drawSectionTitle('Languages');
    drawText(data.languages.filter(Boolean).join(', '));
  }

  const fileSlug = (data.personalDetails.fullName || 'Resume').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${fileSlug}_ResumeIQ.pdf`);
}

export async function downloadBuilderDocx(data: BuilderResumeData): Promise<void> {
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      text: data.personalDetails.fullName || 'Your Name',
      heading: HeadingLevel.TITLE,
    })
  );

  const contacts = [
    data.personalDetails.email,
    data.personalDetails.phone,
    data.personalDetails.location,
    data.personalDetails.linkedin,
    data.personalDetails.portfolio,
  ].filter(Boolean);

  if (contacts.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: contacts.join(' | '), size: 20, color: '475569' })],
        spacing: { after: 200 },
      })
    );
  }

  const addSec = (heading: string) => {
    children.push(
      new Paragraph({
        text: heading,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
      })
    );
  };

  if (data.careerObjective.trim()) {
    addSec('PROFESSIONAL SUMMARY');
    children.push(new Paragraph({ text: data.careerObjective.trim() }));
  }

  if (data.skills.technical.length || data.skills.soft.length) {
    addSec('SKILLS');
    if (data.skills.technical.length) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Technical Skills: ', bold: true }),
            new TextRun({ text: data.skills.technical.join(', ') }),
          ],
        })
      );
    }
    if (data.skills.soft.length) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Soft Skills: ', bold: true }),
            new TextRun({ text: data.skills.soft.join(', ') }),
          ],
        })
      );
    }
  }

  if (data.workExperience.length) {
    addSec('WORK EXPERIENCE');
    data.workExperience.forEach((exp) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${exp.role} — ${exp.company}`, bold: true }),
            new TextRun({ text: `  (${exp.duration})`, color: '64748B' }),
          ],
        })
      );
      exp.highlights.filter(Boolean).forEach((h) => {
        children.push(new Paragraph({ text: h, bullet: { level: 0 } }));
      });
    });
  }

  if (data.internships.length) {
    addSec('INTERNSHIPS');
    data.internships.forEach((intern) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${intern.role} — ${intern.company}`, bold: true }),
            new TextRun({ text: `  (${intern.duration})`, color: '64748B' }),
          ],
        })
      );
      intern.highlights.filter(Boolean).forEach((h) => {
        children.push(new Paragraph({ text: h, bullet: { level: 0 } }));
      });
    });
  }

  if (data.projects.length) {
    addSec('PROJECTS');
    data.projects.forEach((proj) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: proj.name, bold: true }),
            new TextRun({
              text: proj.technologies.length ? ` (${proj.technologies.join(', ')})` : '',
              color: '64748B',
            }),
          ],
        })
      );
      proj.highlights.filter(Boolean).forEach((h) => {
        children.push(new Paragraph({ text: h, bullet: { level: 0 } }));
      });
    });
  }

  if (data.education.length) {
    addSec('EDUCATION');
    data.education.forEach((edu) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${edu.degree}${edu.field ? ` in ${edu.field}` : ''} — ${edu.institution}`,
              bold: true,
            }),
            new TextRun({
              text: ` (${edu.duration}${edu.gpaOrGrade ? `, ${edu.gpaOrGrade}` : ''})`,
              color: '64748B',
            }),
          ],
        })
      );
    });
  }

  if (data.certifications.length) {
    addSec('CERTIFICATIONS');
    data.certifications.filter(Boolean).forEach((c) => {
      children.push(new Paragraph({ text: c, bullet: { level: 0 } }));
    });
  }

  if (data.achievements.length) {
    addSec('ACHIEVEMENTS');
    data.achievements.filter(Boolean).forEach((a) => {
      children.push(new Paragraph({ text: a, bullet: { level: 0 } }));
    });
  }

  if (data.languages.length) {
    addSec('LANGUAGES');
    children.push(new Paragraph({ text: data.languages.filter(Boolean).join(', ') }));
  }

  const doc = new Document({
    sections: [{ children }],
  });
  const blob = await Packer.toBlob(doc);
  const fileSlug = (data.personalDetails.fullName || 'Resume').replace(/[^a-zA-Z0-9_-]/g, '_');
  saveAs(blob, `${fileSlug}_ResumeIQ.docx`);
}
