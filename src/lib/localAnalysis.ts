import type {
  CareerRecommendationsPayload,
  ImprovementSuggestionResult,
  InterviewFeedbackPayload,
  InterviewPrepPayload,
  JobMatchPayload,
  ResumeAnalysisPayload,
  SkillGapPayload,
} from '../types/resume';

const TECH_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby',
  'SQL', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Firebase', 'Firestore',
  'AWS', 'Azure', 'Google Cloud', 'GCP', 'Docker', 'Kubernetes', 'Git', 'GitHub',
  'GitHub Actions', 'CI/CD', 'Linux', 'REST', 'REST API', 'GraphQL', 'HTML', 'CSS',
  'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express', 'Django', 'Flask',
  'FastAPI', 'Spring', 'Tailwind CSS', 'Sass', 'Vite', 'Webpack', 'Jest', 'Vitest',
  'Playwright', 'Cypress', 'Selenium', 'Pandas', 'NumPy', 'scikit-learn', 'TensorFlow',
  'PyTorch', 'Machine Learning', 'Data Analysis', 'Power BI', 'Tableau', 'Excel',
  'Figma', 'Agile', 'Scrum', 'Jira', 'Terraform', 'Ansible', 'Kafka', 'Snowflake',
  'BigQuery', 'Kotlin', 'Swift', 'Dart', 'Flutter', 'Android', 'iOS', 'MATLAB',
  'Apache Spark', 'Hadoop', 'ETL', 'OAuth', 'JWT', 'Bash',
];
const SOFT_SKILLS = [
  'communication', 'leadership', 'teamwork', 'collaboration', 'problem solving',
  'critical thinking', 'adaptability', 'time management', 'project management',
  'mentoring', 'research', 'attention to detail', 'presentation', 'planning',
  'organization', 'customer service', 'decision making', 'creativity', 'writing',
];
const SECTION_PATTERNS: Record<string, RegExp> = {
  summary: /^(professional\s+)?(summary|profile|objective|about\s+me|career\s+objective)\s*:?\s*$/im,
  experience: /^(work\s+)?(professional\s+)?experience\s*:?\s*$|^employment\s+history\s*:?\s*$|^career\s+history\s*:?\s*$/im,
  education: /^(education|academic\s+background|education\s+and\s+training|qualifications)\s*:?\s*$/im,
  skills: /^(technical\s+)?skills|^core\s+competencies|^technologies/im,
  projects: /^(selected\s+|personal\s+|academic\s+|research\s+)?projects?(\s+experience)?\s*:?\s*$/im,
  certifications: /^(certifications?|certificates?|licenses?|licensure|certifications?\s+and\s+training)\s*:?\s*$/im,
  achievements: /^(achievements?|awards?|honou?rs?|accomplishments?|achievements?\s*[/&-]\s*activities)\s*:?\s*$/im,
};
const STOP = new Set(('a an and are as at be been being by for from has have in into is it its of on or that the their this to with will using used experience including required preferred skills ability work role responsibilities qualifications candidate team strong').split(' '));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function containsPhrase(text: string, phrase: string): boolean {
  return new RegExp(`(?<![a-z0-9])${esc(phrase)}(?![a-z0-9])`, 'i').test(text);
}
const SKILL_ALIASES: Record<string, string[]> = {
  JavaScript: ['JS', 'ECMAScript'], TypeScript: ['TS'], 'Node.js': ['NodeJS', 'Node'],
  React: ['React.js'], PostgreSQL: ['Postgres'], 'Google Cloud': ['GCP'],
  'C++': ['CPP'], 'C#': ['C sharp'], 'Machine Learning': ['ML'],
  'REST API': ['REST APIs', 'RESTful API', 'RESTful APIs'],
};
function extractSkills(text: string, list: string[]): string[] {
  return list.filter((skill) => containsPhrase(text, skill) || (SKILL_ALIASES[skill] || []).some((alias) => containsPhrase(text, alias)));
}
function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g) || []).filter((w) => !STOP.has(w));
}
function sentences(text: string): string[] {
  return text.split(/[.!?]+\s+/).map((s) => s.trim()).filter(Boolean);
}
function titleFrom(text: string): string {
  const line = text.split(/\r?\n/).map((s) => s.trim()).find((s) => s.length > 3 && s.length < 100 && !/@|https?:\/\//i.test(s));
  return line || 'Resume';
}
function status(score: number): 'Strong' | 'Needs Polish' | 'Critical Gap' {
  return score >= 75 ? 'Strong' : score >= 45 ? 'Needs Polish' : 'Critical Gap';
}
function safeScore(value: number): number { return Math.max(0, Math.min(100, Math.round(value))); }
function sectionPresent(text: string, key: string): boolean { return SECTION_PATTERNS[key].test(text); }
type ResumeSection = 'summary' | 'experience' | 'internships' | 'education' | 'skills' | 'projects' | 'certifications' | 'achievements' | 'activities' | 'combinedAwards' | 'combinedActivities' | 'other';
type ResumeSections = Record<ResumeSection, string[]>;

const SECTION_HEADINGS: Record<string, ResumeSection> = {
  summary: 'summary', 'professional summary': 'summary', profile: 'summary', objective: 'summary', 'career objective': 'summary',
  experience: 'experience', 'work experience': 'experience', 'professional experience': 'experience', 'employment history': 'experience', 'career history': 'experience',
  internships: 'internships', internship: 'internships', 'internship experience': 'internships', 'internship history': 'internships',
  education: 'education', 'academic background': 'education', 'education and training': 'education', qualifications: 'education',
  skills: 'skills', 'technical skills': 'skills', 'core competencies': 'skills', technologies: 'skills',
  projects: 'projects', 'selected projects': 'projects', 'personal projects': 'projects', 'academic projects': 'projects', 'research projects': 'projects', 'project experience': 'projects',
  certification: 'certifications', certifications: 'certifications', certificates: 'certifications', license: 'certifications', licenses: 'certifications', licensure: 'certifications', 'certifications and training': 'certifications', 'licenses and certificates': 'certifications', 'certificates and licenses': 'certifications',
  achievement: 'achievements', achievements: 'achievements', award: 'achievements', awards: 'achievements', honor: 'achievements', honors: 'achievements', honour: 'achievements', honours: 'achievements', accomplishments: 'achievements',
  'certifications and achievements': 'combinedAwards', 'certificates and awards': 'combinedAwards', 'awards and certifications': 'combinedAwards', 'certifications and awards': 'combinedAwards', 'honors and awards': 'achievements', 'honours and awards': 'achievements',
  'achievements and activities': 'combinedActivities', 'achievements activities': 'combinedActivities', 'activities and achievements': 'combinedActivities', 'achievements and extracurricular activities': 'combinedActivities',
  languages: 'other', interests: 'other', 'volunteer experience': 'other', volunteering: 'other', leadership: 'other', 'leadership and activities': 'other', 'extracurricular activities': 'other', 'activities and societies': 'other', memberships: 'other', publications: 'other', references: 'other',
};

function normalizedHeading(value: string): string {
  return value.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function headingForLine(line: string): { section: ResumeSection; inlineContent: string } | null {
  const cleaned = line.trim().replace(/^[\s|•▪*-]+/, '').replace(/^\d+[.)]\s*/, '');
  const colon = cleaned.indexOf(':');
  const headingPart = colon >= 0 ? cleaned.slice(0, colon) : cleaned;
  const key = normalizedHeading(headingPart);
  const section = SECTION_HEADINGS[key];
  return section ? { section, inlineContent: colon >= 0 ? cleaned.slice(colon + 1).trim() : '' } : null;
}

function extractSections(text: string): ResumeSections {
  const sections: ResumeSections = { summary: [], experience: [], internships: [], education: [], skills: [], projects: [], certifications: [], achievements: [], activities: [], combinedAwards: [], combinedActivities: [], other: [] };
  let active: ResumeSection | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const heading = headingForLine(line);
    if (heading) {
      active = heading.section;
      if (heading.inlineContent) sections[active].push(heading.inlineContent);
    } else if (active) sections[active].push(line);
  }
  return sections;
}

function sectionText(text: string, key: string): string {
  const section = SECTION_HEADINGS[normalizedHeading(key)];
  return section ? extractSections(text)[section].join('\n').trim() : '';
}

function cleanResumeLine(line: string): string {
  return line.replace(/^\s*(?:[-*•▪◦‣]+|\d+[.)])\s*/, '').replace(/\s+/g, ' ').trim();
}

function uniqueLines(lines: string[]): string[] {
  const seen = new Set<string>();
  return lines.map(cleanResumeLine).filter((line) => {
    const key = line.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const DATE_RANGE = /(?:\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+)?(?:19|20)\d{2}\s*(?:[-–—]|\bto\b)\s*(?:(?:\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+)?(?:19|20)\d{2}|present|current|expected|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(?:19|20)\d{2})/i;
const DEGREE_PATTERN = /\b(?:B\s*\.?\s*Tech\.?|M\s*\.?\s*Tech\.?|B\s*\.?\s*E\.?|M\s*\.?\s*E\.?|B\s*\.?\s*Sc\.?|M\s*\.?\s*Sc\.?|B\s*\.?\s*A\.?|M\s*\.?\s*A\.?|B\s*\.?\s*Com\.?|M\s*\.?\s*Com\.?|B\s*\.?\s*\.?(?:S|A)\.?|M\s*\.?\s*\.?(?:S|A)\.?|MBA|Ph\s*\.?\s*D\.?|diploma|associate(?:'s)?(?:\s+degree)?|bachelor(?:'s)?(?:\s+of\s+(?:arts|science|engineering|technology|business administration|computer science|fine arts))?(?:\s+degree)?|master(?:'s)?(?:\s+of\s+(?:arts|science|engineering|technology|business administration|computer science|fine arts))?(?:\s+degree)?|doctorate)\b/i;
const INSTITUTION_PATTERN = /\b(?:[A-Z][\w&.'’-]*(?:\s+(?:of|the|and|at|[A-Z][\w&.'’-]*)){0,8}\s+)?(?:University|College|Institute|School|Polytechnic|Academy)\b(?:\s+of\s+[A-Z][\w&.'’-]*(?:\s+[A-Z][\w&.'’-]*){0,4})?/i;

function parseEducation(lines: string[]): ResumeAnalysisPayload['education'] {
  const records: ResumeAnalysisPayload['education'] = [];
  let current: ResumeAnalysisPayload['education'][number] | null = null;
  const flush = () => {
    if (current && (current.degree || current.institution || current.field || current.duration || current.gpaOrGrade)) records.push(current);
    current = null;
  };
  for (const raw of uniqueLines(lines)) {
    const line = raw.replace(/[|•]+/g, ' | ').trim();
    const degreeMatch = DEGREE_PATTERN.exec(line);
    const institutionMatch = INSTITUTION_PATTERN.exec(line);
    const dateMatch = DATE_RANGE.exec(line) || line.match(/\b(?:19|20)\d{2}\s*[-–—]\s*\d{2}\b/) || line.match(/\b(?:19|20)\d{2}\b/);
    const gpaMatch = line.match(/\b\d+(?:\.\d+)?\s*(?:GPA|CGPA)\b|\b(?:GPA|CGPA)\s*[:\-]?\s*[\d.]+(?:\s*\/\s*[\d.]+)?|\b\d+(?:\.\d+)?\s*%/i);
    const hasDegree = Boolean(degreeMatch);
    const institution = institutionMatch?.[0].replace(/\s+(?:Telangana|Andhra Pradesh|Karnataka|Tamil Nadu|Maharashtra|India)$/i, '').replace(/\s+/g, ' ').trim() || '';
    const hasInstitution = Boolean(institution);
    if (current && ((hasDegree && current.degree) || (hasInstitution && current.institution && institution !== current.institution && (current.degree || current.duration || current.gpaOrGrade)))) flush();
    if (!current) current = { institution: '', degree: '', field: '', duration: '', gpaOrGrade: '' };

    if (degreeMatch && !current.degree) {
      const rawDegree = degreeMatch[0].trim();
      current.degree = rawDegree.replace(/\s+/g, ' ');
      const suffix = line.slice(degreeMatch.index + degreeMatch[0].length);
      const fieldMatch = suffix.match(/^\s*(?:(?:in|of)\s+|[-–—]\s*)(.+?)(?=\s+(?:19|20)\d{2}\b|\s*[|;,]|$)/i);
      if (fieldMatch) current.field = fieldMatch[1].replace(/[–—-]+\s*$/, '').trim();
    }
    if (hasInstitution && !current.institution) current.institution = institution;
    if (dateMatch && !current.duration) current.duration = dateMatch[0].trim();
    if (gpaMatch && !current.gpaOrGrade) current.gpaOrGrade = gpaMatch[0].trim();

    if (!hasDegree && current.institution && !current.degree) {
      const qualification = line.split(/\s*[|–—-]\s*/)[0].trim();
      if (/^(?:MPC|CEC|BiPC|HEC|SSC|CBSE|ICSE|HSC|10th|12th|intermediate|high\s+school|secondary\s+school)\b/i.test(qualification)) {
        current.degree = qualification;
      }
    }

    if (!hasDegree && !hasInstitution && !dateMatch && !gpaMatch && current && !current.degree && !current.institution) {
      // Keep unlabelled institution/degree lines together; do not treat coursework as a project.
      if (/\b(?:computer|engineering|science|arts|business|technology|commerce|mathematics|biology|physics|chemistry|information systems)\b/i.test(line)) current.field ||= line;
      else current.institution = line;
    }
  }
  flush();
  const seen = new Set<string>();
  return records.filter((record) => {
    const key = [record.institution, record.degree, record.field, record.duration, record.gpaOrGrade].join('|').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseProjects(lines: string[]): ResumeAnalysisPayload['projects'] {
  const items: ResumeAnalysisPayload['projects'] = [];
  let current: ResumeAnalysisPayload['projects'][number] | null = null;
  const flush = () => { if (current?.name) items.push(current); current = null; };
  const isBullet = (line: string) => /^\s*(?:[-*•▪◦‣]+|\d+[.)])\s+/.test(line);
  const titleParts = (line: string) => {
    const paren = line.match(/\(([^()]*)\)/);
    const pipeParts = line.split('|').map((part) => part.trim()).filter(Boolean);
    const techText = [paren?.[1] || '', ...pipeParts.slice(1)].join(' ');
    let name = (pipeParts.length > 1 ? pipeParts[0] : line.replace(/\s*\([^()]*\)\s*/g, ' ')).trim();
    name = name.replace(/\s*[|–—]\s*$/, '').trim();
    const duration = DATE_RANGE.exec(line)?.[0] || line.match(/\b(?:19|20)\d{2}\b/)?.[0] || '';
    if (duration) name = name.replace(duration, '').replace(/[|,–—-]+\s*$/, '').trim();
    return { name: name || line, technologies: extractSkills(`${techText} ${line}`, TECH_SKILLS), duration };
  };
  for (const raw of lines) {
    const value = raw.trim();
    if (!value) continue;
    const line = cleanResumeLine(value);
    if (/\b(?:member|membership|member of)\b/i.test(line) || (!isBullet(value) && /\b(?:society|association|chapter|student organization|club)\b/i.test(line))) {
      continue;
    }
    if (isBullet(value)) {
      if (!current) continue;
      current.highlights.push(line);
      continue;
    }
    const looksLikeTitle = Boolean(value.match(/\([^)]{2,}\)/) || /\b(?:19|20)\d{2}\b/.test(value) || /\s[|–—]\s/.test(value));
    const unbulletedTitle = value.length < 90 && !/[.!?;]$/.test(value) && !/^(?:and|with|using|which|that|responsible)\b/i.test(value);
    if (!current || ((looksLikeTitle || (current.highlights.length > 0 && unbulletedTitle)) && (current.highlights.length > 0 || value.length < 100))) {
      flush();
      const parsed = titleParts(line);
      current = { name: parsed.name.slice(0, 100), technologies: parsed.technologies, duration: parsed.duration, highlights: [] };
    } else {
      current.highlights.push(line);
    }
  }
  flush();
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    item.highlights = uniqueLines(item.highlights);
    return true;
  });
}

function parseExperience(lines: string[]): ResumeAnalysisPayload['workExperience'] {
  const records: ResumeAnalysisPayload['workExperience'] = [];
  let current: ResumeAnalysisPayload['workExperience'][number] | null = null;
  const flush = () => { if (current?.role) records.push(current); current = null; };
  for (const raw of lines) {
    const value = raw.trim();
    if (!value) continue;
    const bullet = /^\s*(?:[-*•▪◦‣]+|\d+[.)])\s+/.test(value);
    const line = cleanResumeLine(value);
    if (bullet) {
      if (current) current.highlights.push(line);
      continue;
    }
    const duration = DATE_RANGE.exec(line)?.[0] || line.match(/\b(?:19|20)\d{2}\s*[-–—]\s*\d{2}\b/)?.[0] || '';
    const withoutDuration = (duration ? line.replace(duration, '') : line).replace(/\([^)]*\)/g, '').replace(/[|–—-]+\s*$/, '').trim();
    const hasRoleCue = /\b(engineer|developer|analyst|manager|designer|consultant|specialist|coordinator|director|assistant|lead|intern|architect|scientist|administrator|associate|technician|officer|teacher|researcher|executive)\b/i.test(withoutDuration);
    const hasTitleSeparator = /\s(?:[|–—]|\bat\b)\s/i.test(withoutDuration);
    const startsNew = hasRoleCue && (!current || current.highlights.length > 0 || hasTitleSeparator || Boolean(duration));
    if (startsNew) {
      flush();
      let role = withoutDuration;
      let company = '';
      const pipe = withoutDuration.split('|').map((part) => part.trim()).filter(Boolean);
      if (pipe.length > 1) {
        role = pipe[0];
        company = pipe.slice(1).join(' ');
      } else {
        const at = withoutDuration.match(/^(.+?)\s+at\s+(.+)$/i);
        const dash = withoutDuration.match(/^(.+?)\s+[–—-]\s+(.+)$/);
        const split = at || dash;
        if (split) { role = split[1].trim(); company = split[2].trim(); }
      }
      current = { role: role.slice(0, 100), company: company.slice(0, 120), duration, location: '', highlights: [] };
    } else if (current) {
      current.highlights.push(line);
    }
  }
  flush();
  const seen = new Set<string>();
  return records.filter((record) => {
    const key = `${record.role}|${record.company}|${record.duration}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    record.highlights = uniqueLines(record.highlights);
    return true;
  });
}

function splitExperienceSections(experienceLines: string[], internshipLines: string[]) {
  const workExperience: ResumeAnalysisPayload['workExperience'] = [];
  const internships: ResumeAnalysisPayload['internships'] = [];
  for (const record of parseExperience(experienceLines)) {
    ( /\bintern\b/i.test(record.role) ? internships : workExperience).push(record);
  }
  internships.push(...parseExperience(internshipLines));
  return {
    workExperience: workExperience.filter((record) => !/\bintern\b/i.test(record.role)),
    internships: internships.filter((record, index, list) => list.findIndex((other) => `${other.role}|${other.company}|${other.duration}`.toLowerCase() === `${record.role}|${record.company}|${record.duration}`.toLowerCase()) === index),
  };
}

function classifyAwards(certificationLines: string[], achievementLines: string[], combinedLines: string[], combinedActivityLines: string[]) {
  const certs: string[] = [];
  const achievements: string[] = [];
  const activities: string[] = [];
  const seen = new Set<string>();
  const add = (target: string[], value: string) => {
    const item = cleanResumeLine(value);
    const key = item.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (key && !seen.has(key)) {
      seen.add(key);
      target.push(item);
    }
  };
  const isCertification = (item: string) => /\b(certified|certification|certificate|license|licence|credential)\b/i.test(item);
  const isAchievement = (item: string) => /\b(award|awarded|honou?r|achievement|winner|won|finalist|scholarship|ranked|prize|dean'?s\s+list|first\s+place|placed\s+(?:first|second|third))\b/i.test(item);

  // Explicit headings are the strongest evidence. De-duplicate across all
  // output categories so the same resume line cannot appear in two sections.
  certificationLines.forEach((item) => add(certs, item));
  achievementLines.forEach((item) => add(achievements, item));

  for (const item of combinedLines) {
    if (isCertification(item)) add(certs, item);
    else add(achievements, item);
  }
  for (const item of combinedActivityLines) {
    if (isCertification(item)) add(certs, item);
    else if (isAchievement(item)) add(achievements, item);
    else add(activities, item);
  }
  return { certifications: certs, achievements, activities };
}
function sentenceCaseFirst(text: string): string { return text ? text[0].toUpperCase() + text.slice(1) : text; }

export function analyzeResumeLocally(resume: string): ResumeAnalysisPayload {
  const text = resume.replace(/\u0000/g, '').replace(/\r/g, '').trim();
  const lower = text.toLowerCase();
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const phone = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g)?.find((candidate) => {
    const digits = candidate.match(/\d/g)?.length || 0;
    return digits >= 7 && !/^(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)?\d{2}|present)$/i.test(candidate.trim());
  })?.trim() || '';
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[\w/-]+/i)?.[0] || '';
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com|gitlab\.com)\/[\w/-]+/i)?.[0] || '';
  const location = text.split(/\r?\n/).find((line) => /\b(street|road|avenue|,\s*[A-Z]{2}\b|\b(?:CA|NY|TX|WA|ON|UK|India|Canada|USA)\b)\b/i.test(line) && line.length < 120)?.trim() || '';
  const technicalSkills = extractSkills(text, TECH_SKILLS);
  const softSkills = extractSkills(text, SOFT_SKILLS).map(sentenceCaseFirst);
  const sections = extractSections(text);
  const headings = Object.keys(SECTION_PATTERNS).filter((k) => sectionPresent(text, k));
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const education = parseEducation(sections.education);
  const projects = parseProjects(sections.projects);
  const { certifications, achievements, activities } = classifyAwards(sections.certifications, sections.achievements, sections.combinedAwards, sections.combinedActivities);
  const { workExperience, internships } = splitExperienceSections(sections.experience, sections.internships);
  const bulletLines = lines.filter((line) => /^[-•*▪]\s+/.test(line));
  void lower;
  const strongVerbs = ['built', 'developed', 'led', 'designed', 'implemented', 'improved', 'created', 'reduced', 'increased', 'launched', 'automated', 'delivered', 'managed', 'analyzed', 'optimized'];
  const verbCount = strongVerbs.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(text)).length;
  const avgSentenceWords = sentences(text).reduce((n, s) => n + words(s).length, 0) / Math.max(1, sentences(text).length);
  const longSentences = sentences(text).filter((s) => s.split(/\s+/).length > 30).length;
  const repeatedPunctuation = /([!?.,])\1{2,}/.test(text);
  const allCapsLines = lines.filter((line) => line.length > 3 && line === line.toUpperCase()).length;
  const wordCount = words(text).length;
  const hasEmail = Boolean(email), hasPhone = Boolean(phone);
  const standardHeadingCount = Object.keys(SECTION_PATTERNS).length;
  const structure = safeScore((headings.length / standardHeadingCount) * 100 + (bulletLines.length ? 8 : 0) + (text.length > 600 && text.length < 12000 ? 8 : 0));
  const standardHeadings = safeScore((headings.length / standardHeadingCount) * 100);
  const keywordScore = safeScore(Math.min(100, technicalSkills.length * 12 + (verbCount ? 20 : 0) + (wordCount > 150 ? 20 : 0)));
  const skillsScore = safeScore(Math.min(100, technicalSkills.length * 14 + softSkills.length * 5));
  const readability = safeScore(100 - Math.max(0, avgSentenceWords - 22) * 2 - longSentences * 8 - (repeatedPunctuation ? 10 : 0) - (wordCount < 100 ? 20 : 0));
  const contactScore = safeScore((hasEmail ? 45 : 0) + (hasPhone ? 35 : 0) + (linkedin || github || location ? 20 : 0));
  const formatting = safeScore((bulletLines.length ? 30 : 10) + (allCapsLines > 0 ? 20 : 0) + (text.includes('\t') ? 5 : 25) + (lines.length >= 5 ? 25 : 0) + (text.length < 12000 ? 20 : 0));
  const completeness = safeScore((sectionPresent(text, 'education') ? 30 : 0) + (sectionPresent(text, 'experience') ? 35 : 0) + (sectionPresent(text, 'projects') ? 20 : 0) + (sectionPresent(text, 'summary') ? 15 : 0));
  const categories = [
    { category: 'Resume Structure', score: Math.round(structure * 0.15), maxScore: 15, explanation: `Worth up to 15 points. Based on detected standard sections (${headings.length}/${standardHeadingCount}), bullet usage, and document length.` },
    { category: 'Standard Section Headings', score: Math.round(standardHeadings * 0.10), maxScore: 10, explanation: `Worth up to 10 points. Detected ${headings.length} of ${standardHeadingCount} common headings: ${headings.join(', ') || 'none'}.` },
    { category: 'Keyword Relevance', score: Math.round(keywordScore * 0.15), maxScore: 15, explanation: `Worth up to 15 points. Uses ${technicalSkills.length} terms from the built-in technical vocabulary and ${verbCount} distinct action verb${verbCount === 1 ? '' : 's'}; this is not job-specific without a job description.` },
    { category: 'Skills Alignment', score: Math.round(skillsScore * 0.15), maxScore: 15, explanation: `Worth up to 15 points. Detected ${technicalSkills.length} technical and ${softSkills.length} soft skill terms from a transparent local phrase list.` },
    { category: 'Readability & Clarity', score: Math.round(readability * 0.15), maxScore: 15, explanation: `Worth up to 15 points. Estimated from average sentence length (${Math.round(avgSentenceWords)} words), very long sentences, and repeated punctuation.` },
    { category: 'Contact Information', score: Math.round(contactScore * 0.10), maxScore: 10, explanation: `Worth up to 10 points. Email ${hasEmail ? 'found' : 'not found'}, phone ${hasPhone ? 'found' : 'not found'}, and a profile/location ${linkedin || github || location ? 'found' : 'not found'}.` },
    { category: 'Formatting Compatibility', score: Math.round(formatting * 0.10), maxScore: 10, explanation: `Worth up to 10 points. Checks plain-text line structure, bullet use, tabs, all-caps headings, and length; visual layout is not available from extracted text.` },
    { category: 'Education & Experience Completeness', score: Math.round(completeness * 0.10), maxScore: 10, explanation: 'Worth up to 10 points. Checks whether education, experience, projects, and summary sections are present.' },
  ];
  const overallScore = categories.reduce((sum, c) => sum + c.score, 0);
  const missingInformation = [
    !email && 'Email address', !phone && 'Phone number', !sectionPresent(text, 'summary') && 'Professional summary or objective',
    !sectionPresent(text, 'experience') && 'Work experience', !sectionPresent(text, 'education') && 'Education',
    !technicalSkills.length && 'Technical skills', !sectionPresent(text, 'projects') && 'Projects (if relevant)',
  ].filter(Boolean) as string[];
  const strengths = [
    technicalSkills.length > 0 && `Lists ${technicalSkills.length} detectable technical skills.`,
    bulletLines.length > 0 && `Uses ${bulletLines.length} bullet point${bulletLines.length === 1 ? '' : 's'} to separate content.`,
    verbCount > 2 && `Includes ${verbCount} different action verbs.`,
    hasEmail && hasPhone && 'Includes both an email address and phone number.',
    headings.length >= 4 && 'Uses several recognizable resume section headings.',
  ].filter(Boolean) as string[];
  const weaknesses = [
    !hasEmail && 'No email address was detected.', !hasPhone && 'No phone number was detected.',
    missingInformation.length > 0 && `Missing or undetected sections/details: ${missingInformation.join(', ')}.`,
    longSentences > 0 && `${longSentences} sentence(s) exceed 30 words and may be hard to scan.`,
    !bulletLines.length && 'No bullet points were detected in the extracted text.',
    wordCount < 150 && 'The extracted resume is short; confirm that parsing captured all pages and content.',
  ].filter(Boolean) as string[];
  const improvementRecommendations = [
    !sectionPresent(text, 'summary') ? 'Add a short professional summary tailored to the roles you want.' : 'Keep the summary specific and use evidence already present in the experience section.',
    !bulletLines.length ? 'Use concise bullets for responsibilities and achievements.' : 'Start bullets with clear action verbs and keep each bullet focused on one outcome.',
    !email || !phone ? 'Add current contact information that recruiters can use.' : 'Keep contact details in selectable text near the top of the resume.',
  ];
  const actionableSuggestions = [
    technicalSkills.length ? `Review the skills list for role-relevant terms already supported by your experience: ${technicalSkills.slice(0, 8).join(', ')}.` : 'Add a skills section containing only tools and skills you can substantiate.',
    'Add measurable outcomes only when you can verify the numbers from your own work.',
    'Use a simple single-column layout and standard headings for reliable text extraction.',
  ];
  const areaEvaluations = [
    ['Resume structure', structure, `Detected ${headings.length} standard sections and ${bulletLines.length} bullets.`],
    ['Grammar and spelling', readability, `Automated proxy only: average sentence length ${Math.round(avgSentenceWords)} words; spelling is not fully checked.`],
    ['Professional language', safeScore(40 + verbCount * 7), `Found ${verbCount} distinct action verbs from a local list.`],
    ['Skills presentation', skillsScore, `Detected ${technicalSkills.length} technical and ${softSkills.length} soft skills.`],
    ['Experience descriptions', safeScore((sectionPresent(text, 'experience') ? 50 : 0) + Math.min(50, bulletLines.length * 8)), `${workExperience.length + internships.length} role entries and ${bulletLines.length} bullets detected.`],
    ['Project descriptions', safeScore((sectionPresent(text, 'projects') ? 60 : 0) + Math.min(40, projects.length * 15)), `${projects.length} project-like lines detected.`],
    ['Formatting and readability', safeScore((formatting + readability) / 2), 'Estimated from extracted text only; visual formatting cannot be assessed here.'],
    ['Missing or incomplete sections', safeScore(100 - missingInformation.length * 18), `${missingInformation.length} missing or undetected items.`],
  ].map(([area, score, findings]) => ({ area: String(area), score: Number(score), status: status(Number(score)), findings: String(findings) }));
  return {
    candidateName: titleFrom(text), contactDetails: { email, phone, location, linkedin, githubOrPortfolio: github },
    professionalSummary: sectionText(text, 'summary').split('\n').slice(0, 5).join(' ').slice(0, 1000),
    education, technicalSkills, softSkills, workExperience, internships, projects, certifications, achievements, activities,
    areaEvaluations, strengths: strengths.length ? strengths : ['Resume text was extracted and evaluated using local checks.'],
    weaknesses: weaknesses.length ? weaknesses : ['No major issue was detected by the limited local checks.'],
    missingInformation, improvementRecommendations, actionableSuggestions,
    atsEvaluation: {
      overallScore,
      disclaimer: 'This 0–100 score is a transparent heuristic calculated from the category checks shown. It is not an official score and does not represent any specific ATS platform. Keyword relevance is not job-specific unless you also compare a job description.',
      categories,
      strengths,
      issues: weaknesses,
      suggestions: improvementRecommendations,
    },
  };
}

function extractKeywords(text: string): string[] {
  const tokens = words(text);
  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length; i++) {
    counts.set(tokens[i], (counts.get(tokens[i]) || 0) + 1);
    if (i < tokens.length - 1) {
      const phrase = `${tokens[i]} ${tokens[i + 1]}`;
      if (TECH_SKILLS.some((s) => s.toLowerCase() === phrase)) counts.set(phrase, (counts.get(phrase) || 0) + 1);
    }
  }
  const skillMatches = extractSkills(text, TECH_SKILLS);
  return [...new Set([...skillMatches, ...[...counts].filter(([, n]) => n >= 2).sort((a,b) => b[1]-a[1]).slice(0, 20).map(([w]) => w)])].slice(0, 40);
}

export function matchJobLocally(resume: string, jd: string): JobMatchPayload {
  const resumeTech = extractSkills(resume, TECH_SKILLS), jobTech = extractSkills(jd, TECH_SKILLS);
  const resumeSoft = extractSkills(resume, SOFT_SKILLS).map(sentenceCaseFirst), jobSoft = extractSkills(jd, SOFT_SKILLS).map(sentenceCaseFirst);
  const allJobTerms = extractKeywords(jd);
  const resumeTokens = new Set(words(resume)), jobTokens = [...new Set(words(jd))];
  const matchedKeywords = allJobTerms.filter((term) => containsPhrase(resume, term));
  const requiredCount = Math.max(1, jobTokens.length);
  const overlap = jobTokens.filter((t) => resumeTokens.has(t)).length / requiredCount;
  const skillsRatio = jobTech.length ? jobTech.filter((s) => resumeTech.includes(s)).length / jobTech.length : overlap;
  const softRatio = jobSoft.length ? jobSoft.filter((s) => resumeSoft.includes(s)).length / jobSoft.length : overlap;
  const compatibilityScore = safeScore(overlap * 45 + skillsRatio * 45 + softRatio * 10);
  const title = jd.split(/\r?\n/).map(s=>s.trim()).find(s=>s.length>5 && s.length<120) || 'Target role';
  const missing = jobTech.filter((s) => !resumeTech.includes(s));
  const present = jobTech.filter((s) => resumeTech.includes(s));
  const skillComparison: JobMatchPayload['skillComparison'] = jobTech.map((skill) => ({ skill, category: 'Technical', requiredImportance: 'Must Have', candidateStatus: resumeTech.includes(skill) ? 'Matched' : 'Missing', evidenceInResume: resumeTech.includes(skill) ? `Found “${skill}” in resume text.` : 'No exact phrase match found in resume text.' }));
  jobSoft.forEach((skill) => skillComparison.push({ skill: sentenceCaseFirst(skill), category: 'Soft', requiredImportance: 'Preferred', candidateStatus: resumeSoft.includes(skill) ? 'Matched' : 'Missing', evidenceInResume: resumeSoft.includes(skill) ? `Found “${skill}” in resume text.` : 'No exact phrase match found in resume text.' }));
  const recommendations = [
    `The resume and job description share about ${Math.round(overlap * 100)}% of normalized non-stopword terms. Review the overlapping terms for context, not just repetition.`,
    missing.length ? `If truthful, describe relevant experience with these currently undetected requirements: ${missing.join(', ')}.` : 'The listed technical requirements were found; make sure each is supported by a concrete experience or project example.',
    'Do not add a keyword unless it accurately describes your skills or experience.',
  ];
  return {
    jobTitle: title.slice(0, 160), compatibilityScore,
    matchingTechnicalSkills: present, missingTechnicalSkills: missing,
    matchingSoftSkills: jobSoft.filter((s) => resumeSoft.includes(s)).map(sentenceCaseFirst),
    missingSoftSkills: jobSoft.filter((s) => !resumeSoft.includes(s)).map(sentenceCaseFirst),
    relevantExperience: resume.split(/\r?\n/).filter(l => /\b(experience|engineer|developer|analyst|intern|manager|lead)\b/i.test(l)).slice(0,5),
    relevantProjects: parseProjects(extractSections(resume).projects).map((project) => `${project.name}${project.highlights.length ? ` — ${project.highlights.slice(0, 2).join(' ')}` : ''}`).slice(0, 5),
    keywordsFound: matchedKeywords, keywordsMissing: allJobTerms.filter((t) => !containsPhrase(resume, t)).slice(0,25),
    alignmentSuggestions: recommendations, skillComparison,
  };
}

export function analyzeSkillGapLocally(resume: string, jd: string): SkillGapPayload {
  const matched = extractSkills(resume, TECH_SKILLS), required = extractSkills(jd, TECH_SKILLS);
  const missing = required.filter((s) => !matched.includes(s));
  return {
    existingSkills: matched,
    missingSkills: missing,
    skillsNeedingImprovement: matched.filter((s) => containsPhrase(jd, s) && new RegExp(`\\b(beginner|familiar|basic|learning|exposure)\\b`, 'i').test(jd)),
    learningPriorities: missing.slice(0, 12).map((skill) => ({ skill, level: 'Unclassified', rationale: `The job description mentions ${skill}, but no exact match was found in the resume. Verify whether this is a real gap before prioritizing it.`, estimatedFocus: 'Self-assess' })),
    recommendedResources: missing.slice(0, 12).map((skill) => ({ skill, resourceTitle: `${skill} official documentation`, resourceType: 'Official documentation', description: `Search for the official ${skill} documentation or a hands-on beginner tutorial. Resource links are not generated or verified by this local analyzer.` })),
  };
}

export function improveSectionLocally(content: string, section: string): ImprovementSuggestionResult {
  const cleaned = content.split(/\r?\n/).map(s=>s.trim().replace(/^[-•*▪]+\s*/, '')).filter(Boolean);
  const improveLine = (line: string) => {
    const value = sentenceCaseFirst(line.trim());
    return /[.!?]$/.test(value) ? value : `${value}.`;
  };
  const improvedContent = cleaned.length > 1 ? cleaned.map(line => `• ${improveLine(line)}`).join('\n') : improveLine(cleaned[0] || content.trim());
  const changes = [];
  if (content !== content.trim()) changes.push('Removed leading or trailing whitespace.');
  if (/\n/.test(content) && cleaned.length) changes.push('Kept separate points as individual bullets.');
  if (cleaned.some(s => /^[a-z]/.test(s))) changes.push('Capitalized the first character of each point.');
  if (!changes.length) changes.push('Kept the wording close to your original text; no facts or metrics were added.');
  return { improvedContent, explanation: `Rule-based formatting suggestions for “${section}”. This does not use a generative model; review every edit and keep only changes that preserve your meaning.`, keyChanges: [...changes, 'No qualifications, responsibilities, or metrics were invented.'] };
}

export function prepareInterviewLocally(resume: string, jobDescription = ''): InterviewPrepPayload {
  const foundSkills = extractSkills(resume, TECH_SKILLS).slice(0, 8);
  const jobSkills = extractSkills(jobDescription, TECH_SKILLS).filter(s => !foundSkills.includes(s)).slice(0, 4);
  const projectContexts = parseProjects(extractSections(resume).projects).map((project) => `Project: ${project.name}${project.highlights[0] ? ` — ${project.highlights[0]}` : ''}`).slice(0, 3);
  const contexts = [...projectContexts, ...foundSkills.map(s => `Skill: ${s}`), ...resume.split(/\r?\n/).filter(l=>/^[-•*▪]/.test(l)).slice(0,5), ...jobSkills.map(s => `Job requirement to self-assess: ${s}`)].slice(0,10);
  const prompts = [
    ['Technical', 'Explain how you used {context} and what trade-offs you considered.'],
    ['HR', 'Describe a situation where you had to collaborate or adapt. Use a real example from your background.'],
    ['Project', 'What was the goal of {context}, what did you personally contribute, and what would you improve?'],
    ['Skill', 'How have you applied {context} in a project or role?'],
  ] as const;
  return { questions: contexts.map((context, i) => {
    const [category, template] = prompts[i % prompts.length];
    const subject = context.replace(/^(Skill:|Job requirement to self-assess:)\s*/,'');
    return { id: `local-${i+1}`, category, question: template.replace('{context}', subject), contextFromResume: context, suggestedAnswer: `Prepare a truthful answer using a specific example from your resume. Explain the situation, your own actions, and the outcome. Add measurable results only if you can verify them.`, explanation: 'Rule-based practice prompt grounded in a detected resume line or skill; the suggested answer is a structure, not generated personal content.' };
  }) };
}

export function evaluateInterviewLocally(question: string, answer: string, resume: string): InterviewFeedbackPayload {
  const answerWords = [...new Set(words(answer))], qTerms = new Set(words(question)), resumeTerms = new Set(words(resume));
  const overlapQ = answerWords.filter(w=>qTerms.has(w)).length / Math.max(1, answerWords.length);
  const overlapR = answerWords.filter(w=>resumeTerms.has(w)).length / Math.max(1, answerWords.length);
  const clarityScore = safeScore(Math.min(100, answerWords.length * 2.5) - (sentences(answer).some(s=>s.split(/\s+/).length>35)?15:0) + (/[.!?]/.test(answer)?10:0));
  const relevanceScore = safeScore(overlapQ*45 + overlapR*55);
  const strengths = [answerWords.length >= 30 && 'Provides enough detail to evaluate.', /[.!?]/.test(answer) && 'Uses sentence punctuation.', overlapR > 0.08 && 'Includes terms also present in the resume context.'].filter(Boolean) as string[];
  const improvements = [answerWords.length < 30 && 'Add a specific example and explain your own contribution.', answerWords.length > 180 && 'Shorten the answer to its most relevant details.', overlapR < 0.08 && 'Connect the answer to a concrete example already represented in your resume.', !/\b(result|impact|improved|reduced|increased|delivered|learned)\b/i.test(answer) && 'Explain the outcome or what you learned, using facts you can support.'].filter(Boolean) as string[];
  return { clarityScore, relevanceScore, strengths: strengths.length ? strengths : ['The answer is available for review.'], improvements: improvements.length ? improvements : ['Use a concise STAR structure and verify all details.'], constructiveFeedback: `Local text checks estimate clarity at ${clarityScore}/100 and resume/ question term overlap at ${relevanceScore}/100. These are simple length and word-overlap indicators, not a human or AI assessment.`, refinedExampleAnswer: 'No rewritten personal answer is generated. Reorganize your own facts as: Situation and task → actions you personally took → verifiable result → what you learned.' };
}

export function recommendCareersLocally(resume: string): CareerRecommendationsPayload {
  const skills = extractSkills(resume, TECH_SKILLS);
  const groups: [string,string[]][] = [
    ['Frontend Developer', ['React','Vue','Angular','JavaScript','TypeScript','HTML','CSS']],
    ['Backend Developer', ['Node.js','Express','Python','Java','SQL','PostgreSQL','REST API','Django','FastAPI']],
    ['Data Analyst', ['SQL','Python','Excel','Power BI','Tableau','Pandas','Data Analysis']],
    ['Cloud / DevOps Engineer', ['AWS','Azure','Google Cloud','Docker','Kubernetes','Linux','Terraform','CI/CD']],
    ['QA / Test Engineer', ['Jest','Vitest','Playwright','Cypress','Selenium','Python','Java']],
    ['Machine Learning Engineer', ['Python','Machine Learning','TensorFlow','PyTorch','scikit-learn','Pandas']],
  ];
  const roles = groups.map(([jobTitle, required]) => {
    const relevantSkills = required.filter(s=>skills.includes(s));
    const skillsToDevelop = required.filter(s=>!skills.includes(s));
    const fit = relevantSkills.length >= 4 ? 'Strong Alignment' : relevantSkills.length >= 2 ? 'Growing Fit' : 'Stretch Opportunity';
    return { jobTitle, fitLevel: fit as 'Strong Alignment'|'Growing Fit'|'Stretch Opportunity', whyItMatches: `${relevantSkills.length} of ${required.length} role-associated terms were found in the resume text. This is vocabulary overlap, not a qualification assessment.`, relevantSkills, skillsToDevelop, suggestedNextSteps: ['Compare this role’s real requirements with your interests and experience.', relevantSkills.length ? `Prepare examples showing how you used ${relevantSkills.slice(0,3).join(', ')}.` : 'Review entry-level role requirements before investing in new training.'] };
  }).sort((a,b)=>b.relevantSkills.length-a.relevantSkills.length).slice(0,5);
  return { disclaimer: 'Exploratory role suggestions from exact local skill phrase matches only. They do not predict job eligibility or hiring outcomes.', roles };
}
