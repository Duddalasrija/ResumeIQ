import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface ExtractedDocumentText {
  text: string;
  pageCount: number;
  extractionMethod: 'pdf-text' | 'docx';
}

export async function extractPdfText(buffer: Uint8Array): Promise<ExtractedDocumentText> {
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
    disableFontFace: true,
    useSystemFonts: true,
  }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    let pageText = '';
    for (const item of content.items) {
      if ('str' in item) pageText += `${item.str}${item.hasEOL ? '\n' : ' '}`;
    }
    pages.push(pageText.trim());
  }
  return {
    text: pages.filter(Boolean).join('\n\n').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
    pageCount: pdf.numPages || 1,
    extractionMethod: 'pdf-text',
  };
}

export async function extractDocxText(buffer: Uint8Array): Promise<ExtractedDocumentText> {
  const result = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
  return {
    text: (result.value || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
    pageCount: 1,
    extractionMethod: 'docx',
  };
}
