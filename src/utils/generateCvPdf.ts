import {jsPDF} from 'jspdf';
import {PORTFOLIO_OWNER} from '../data/portfolio';
import type {CvDocument} from '../data/portfolio';

export function downloadCvPdf(cv: CvDocument): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 20;

  const ensurePageSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 16) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensurePageSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 61, 48);
    doc.text(title, marginX, cursorY);
    cursorY += 2.2;
    doc.setDrawColor(222, 222, 211);
    doc.setLineWidth(0.3);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 5.5;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(168, 137, 82);
  doc.text('CURRICULUM VITAE', marginX, cursorY);
  cursorY += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(23, 61, 48);
  doc.text(PORTFOLIO_OWNER.fullName, marginX, cursorY);
  cursorY += 6.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(40, 91, 71);
  const headlineLines = doc.splitTextToSize(cv.headline, contentWidth);
  doc.text(headlineLines, marginX, cursorY);
  cursorY += headlineLines.length * 4.8 + 1.5;

  // Contact line
  const contactParts = [
    PORTFOLIO_OWNER.email,
    `Cilacap, ${PORTFOLIO_OWNER.domicileDetail}`,
  ];
  if (cv.phone.trim()) contactParts.push(cv.phone.trim());
  if (cv.portfolioLink.trim()) {
    contactParts.push(cv.portfolioLink.trim().replace(/^https?:\/\//, ''));
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 86, 79);
  const contactLines = doc.splitTextToSize(contactParts.join('   |   '), contentWidth);
  doc.text(contactLines, marginX, cursorY);
  cursorY += contactLines.length * 4.2 + 3;

  doc.setDrawColor(23, 61, 48);
  doc.setLineWidth(0.7);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 8;

  // Ringkasan Profil
  drawSectionHeading('RINGKASAN PROFIL');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(46, 54, 49);
  const summaryLines = doc.splitTextToSize(cv.summary, contentWidth);
  doc.text(summaryLines, marginX, cursorY);
  cursorY += summaryLines.length * 4.7 + 6;

  // Pendidikan
  drawSectionHeading('PENDIDIKAN');
  cv.education.forEach((edu) => {
    ensurePageSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(32, 42, 36);
    doc.text(edu.institution, marginX, cursorY);

    if (edu.period.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(40, 91, 71);
      doc.text(edu.period, pageWidth - marginX, cursorY, {align: 'right'});
    }
    cursorY += 4.6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(93, 104, 96);
    const programLabel = edu.level
      ? `${edu.program} · ${edu.level}`
      : edu.program;
    doc.text(programLabel, marginX, cursorY);
    cursorY += 4.5;

    if (edu.description.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.4);
      doc.setTextColor(56, 67, 60);
      const descLines = doc.splitTextToSize(edu.description, contentWidth);
      doc.text(descLines, marginX, cursorY);
      cursorY += descLines.length * 4.4 + 4;
    } else {
      cursorY += 2;
    }
  });
  cursorY += 2;

  // Pengalaman
  drawSectionHeading('PENGALAMAN');
  cv.experience.forEach((exp) => {
    ensurePageSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(32, 42, 36);
    doc.text(exp.role, marginX, cursorY);

    const rightMeta = [exp.location, exp.period].filter(Boolean).join(' · ');
    if (rightMeta) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(93, 104, 96);
      doc.text(rightMeta, pageWidth - marginX, cursorY, {align: 'right'});
    }
    cursorY += 4.6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(40, 91, 71);
    const orgLine = exp.division
      ? `${exp.division} — ${exp.organization}`
      : exp.organization;
    doc.text(orgLine, marginX, cursorY);
    cursorY += 4.6;

    if (exp.description.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.4);
      doc.setTextColor(56, 67, 60);
      const expDescLines = doc.splitTextToSize(exp.description, contentWidth);
      doc.text(expDescLines, marginX, cursorY);
      cursorY += expDescLines.length * 4.4 + 4;
    } else {
      cursorY += 2;
    }
  });
  cursorY += 2;

  // Keahlian & Bahasa (2 kolom)
  ensurePageSpace(38);
  const colGap = 10;
  const colWidth = (contentWidth - colGap) / 2;
  const col2X = marginX + colWidth + colGap;

  const startSkillsY = cursorY;

  // Kolom 1: Keahlian Teknis
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 61, 48);
  doc.text('KEAHLIAN TEKNIS', marginX, cursorY);
  doc.setDrawColor(222, 222, 211);
  doc.line(marginX, cursorY + 2, marginX + colWidth, cursorY + 2);

  let col1Y = cursorY + 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.4);
  doc.setTextColor(56, 67, 60);
  cv.technicalSkills.forEach((skill) => {
    const lines = doc.splitTextToSize(`•  ${skill}`, colWidth);
    doc.text(lines, marginX, col1Y);
    col1Y += lines.length * 4.5 + 0.8;
  });

  // Kolom 2: Kolaborasi & Bahasa
  let col2Y = startSkillsY;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 61, 48);
  doc.text('KOLABORASI & ADMINISTRASI', col2X, col2Y);
  doc.line(col2X, col2Y + 2, col2X + colWidth, col2Y + 2);
  col2Y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.4);
  doc.setTextColor(56, 67, 60);
  cv.softSkills.forEach((skill) => {
    const lines = doc.splitTextToSize(`•  ${skill}`, colWidth);
    doc.text(lines, col2X, col2Y);
    col2Y += lines.length * 4.5 + 0.8;
  });

  col2Y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 61, 48);
  doc.text('BAHASA', col2X, col2Y);
  doc.line(col2X, col2Y + 2, col2X + colWidth, col2Y + 2);
  col2Y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.4);
  doc.setTextColor(56, 67, 60);
  const langLines = doc.splitTextToSize(cv.languages.join(' · '), colWidth);
  doc.text(langLines, col2X, col2Y);

  doc.save('CV-Ghaitsa-Kesyafa-Syahlarana.pdf');
}
