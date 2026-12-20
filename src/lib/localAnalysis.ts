import type {
  AreaEvaluation,
  AtsCategoryScore,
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
  const line = text.split(/\r?\n/).map((s) => s.trim()).slice(0, 8).find((s) => {
    return s.length > 2 && s.length < 80 && !/@|https?:\/\//i.test(s) &&
      !/^\+?[\d\s().-]{7,}$/.test(s) && !headingForLine(s) &&
      !/^(resume|curriculum vitae|professional profile)$/i.test(s);
  });
  return line || 'Resume';
}
function status(score: number, hasEvidence: boolean): 'Strong' | 'Good' | 'Average' | 'Weak' | 'Needs Improvement' {
  if (!hasEvidence) return 'Weak';
  return score >= 85 ? 'Strong' : score >= 70 ? 'Good' : score >= 50 ? 'Average' : score >= 30 ? 'Needs Improvement' : 'Weak';
}
function safeScore(value: number): number { return Math.max(0, Math.min(100, Math.round(value))); }
function sectionPresent(text: string, key: string): boolean {
  const section = SECTION_HEADINGS[normalizedHeading(key)];
  return section ? extractSections(text)[section].some((line) => cleanResumeLine(line).length > 0) : false;
}
type ResumeSection = 'summary' | 'experience' | 'internships' | 'education' | 'skills' | 'projects' | 'certifications' | 'achievements' | 'activities' | 'positions' | 'publications' | 'combinedAwards' | 'combinedActivities' | 'other';
type ResumeSections = Record<ResumeSection, string[]>;

const SECTION_HEADINGS: Record<string, ResumeSection> = {
  summary: 'summary', 'professional summary': 'summary', 'profile summary': 'summary', 'career profile': 'summary', profile: 'summary', objective: 'summary', 'career objective': 'summary',
  experience: 'experience', 'work experience': 'experience', 'professional experience': 'experience', 'employment history': 'experience', 'career history': 'experience',
  internships: 'internships', internship: 'internships', 'internship experience': 'internships', 'internship history': 'internships', 'industrial training': 'internships',
  education: 'education', 'academic background': 'education', 'academic history': 'education', 'academic qualifications': 'education', 'educational background': 'education', 'education and training': 'education', qualifications: 'education',
  skills: 'skills', 'technical skills': 'skills', 'core competencies': 'skills', technologies: 'skills', 'key skills': 'skills', 'areas of expertise': 'skills', 'technical expertise': 'skills',
  projects: 'projects', 'selected projects': 'projects', 'personal projects': 'projects', 'academic projects': 'projects', 'research projects': 'projects', 'project experience': 'projects', 'project portfolio': 'projects', 'projects and portfolio': 'projects',
  certification: 'certifications', certifications: 'certifications', certificates: 'certifications', license: 'certifications', licenses: 'certifications', licensure: 'certifications', 'certifications and training': 'certifications', 'licenses and certificates': 'certifications', 'certificates and licenses': 'certifications',
  achievement: 'achievements', achievements: 'achievements', award: 'achievements', awards: 'achievements', honor: 'achievements', honors: 'achievements', honour: 'achievements', honours: 'achievements', accomplishments: 'achievements',
  'certifications and achievements': 'combinedAwards', 'certificates and awards': 'combinedAwards', 'awards and certifications': 'combinedAwards', 'certifications and awards': 'combinedAwards', 'honors and awards': 'achievements', 'honours and awards': 'achievements',
  'achievements and activities': 'combinedActivities', 'achievements activities': 'combinedActivities', 'activities and achievements': 'combinedActivities', 'achievements and extracurricular activities': 'combinedActivities', 'awards and activities': 'combinedActivities', 'awards activities': 'combinedActivities', 'extracurricular achievements and activities': 'combinedActivities',
  activities: 'activities', 'extracurricular activities': 'activities', 'activities and societies': 'activities', volunteering: 'activities', 'volunteer experience': 'activities', memberships: 'activities', 'professional memberships': 'activities', 'community involvement': 'activities',
  'positions of responsibility': 'positions', 'positions of leadership': 'positions', 'leadership positions': 'positions', 'leadership experience': 'positions', 'leadership and responsibilities': 'positions', 'positions held': 'positions', 'leadership': 'positions',
  publications: 'publications', 'selected publications': 'publications', 'research publications': 'publications', 'papers and publications': 'publications', presentations: 'publications',
  languages: 'other', interests: 'other', references: 'other', 'additional information': 'other',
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
  const sections: ResumeSections = { summary: [], experience: [], internships: [], education: [], skills: [], projects: [], certifications: [], achievements: [], activities: [], positions: [], publications: [], combinedAwards: [], combinedActivities: [], other: [] };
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
    const hasRoleCue = /\b(engineer|developer|analyst|manager|designer|consultant|specialist|coordinator|director|assistant|lead|intern|architect|scientist|administrator|associate|technician|officer|teacher|researcher|executive|president|chair(?:person)?|treasurer|secretary|captain|representative|founder|mentor)\b/i.test(withoutDuration);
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

function descriptiveEvidence(resume: string): string[] {
  const sections = extractSections(resume);
  const experiences = [
    ...parseExperience(sections.experience),
    ...parseExperience(sections.internships),
    ...parseExperience(sections.positions),
  ];
  const projects = parseProjects(sections.projects);
  return uniqueLines([
    ...experiences.flatMap((item) => item.highlights),
    ...projects.flatMap((item) => [
      ...item.highlights,
      ...(item.technologies.length ? [`${item.name} technology list: ${item.technologies.join(', ')}`] : []),
    ]),
  ]);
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
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const contactScan = text
    .replace(new RegExp(DATE_RANGE.source, 'gi'), ' ')
    .replace(/\b(?:19|20)\d{2}\b/g, ' ');
  const phone = contactScan.match(/(?:\+?\d[\d\s().-]{5,}\d)/g)?.find((candidate) => {
    const digits = candidate.match(/\d/g)?.length || 0;
    return digits >= 7 && digits <= 15;
  })?.trim() || '';
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[\w/-]+/i)?.[0] || '';
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com|gitlab\.com)\/[\w/-]+/i)?.[0] || '';
  const location = text.split(/\r?\n/).find((line) => /\b(street|road|avenue|,\s*[A-Z]{2}\b|\b(?:CA|NY|TX|WA|ON|UK|India|Canada|USA)\b)\b/i.test(line) && line.length < 120)?.trim() || '';
  const technicalSkills = extractSkills(text, TECH_SKILLS);
  const softSkills = extractSkills(text, SOFT_SKILLS).map(sentenceCaseFirst);
  const sections = extractSections(text);
  const detectedSections = new Set<ResumeSection>();
  for (const line of text.split(/\r?\n/)) {
    const heading = headingForLine(line);
    if (heading) detectedSections.add(heading.section);
  }
  const headingGroups = ['summary', 'experience', 'internships', 'education', 'skills', 'projects', 'certifications', 'achievements', 'combinedAwards'] as ResumeSection[];
  const headings = headingGroups.filter((section) => detectedSections.has(section));
  const sourceLines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const seenScoringLines = new Set<string>();
  const lines = sourceLines.filter((line) => {
    const key = cleanResumeLine(line).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seenScoringLines.has(key)) return false;
    seenScoringLines.add(key);
    return true;
  });
  const education = parseEducation(sections.education);
  const projects = parseProjects(sections.projects);
  const { certifications, achievements, activities } = classifyAwards(
    sections.certifications,
    sections.achievements,
    sections.combinedAwards,
    [...sections.combinedActivities, ...sections.activities]
  );
  const { workExperience, internships } = splitExperienceSections(sections.experience, sections.internships);
  const positionsOfResponsibility = parseExperience(sections.positions);
  const publications = uniqueLines(sections.publications);
  const otherInformation = uniqueLines(sections.other);
  const bulletLines = lines.filter((line) => /^\s*[-•*▪◦‣]+\s+/.test(line));
  const strongVerbs = ['built', 'developed', 'led', 'designed', 'implemented', 'improved', 'created', 'reduced', 'increased', 'launched', 'automated', 'delivered', 'managed', 'analyzed', 'optimized', 'published', 'organized', 'coordinated', 'presented', 'mentored', 'achieved'];
  const descriptionLines = uniqueLines([
    ...workExperience.flatMap((item) => item.highlights),
    ...internships.flatMap((item) => item.highlights),
    ...projects.flatMap((item) => item.highlights),
    ...positionsOfResponsibility.flatMap((item) => item.highlights),
  ]);
  const actionVerbCount = strongVerbs.filter((verb) => descriptionLines.some((line) => new RegExp(`\\b${verb}\\b`, 'i').test(line))).length;
  const contentLines = lines.filter((line) => !headingForLine(line) && !/@|https?:\/\//i.test(line));
  const lineWordCounts = contentLines.map((line) => words(line).length).filter(Boolean);
  const longLines = contentLines.filter((line) => words(line).length > 32).length;
  const repeatedPunctuation = /([!?.,])\1{2,}/.test(lines.join('\n'));
  const allCapsLines = lines.filter((line) => line.length > 3 && line === line.toUpperCase()).length;
  const scoringText = lines.join('\n');
  const wordCount = words(scoringText).length;
  const hasEmail = Boolean(email), hasPhone = Boolean(phone);
  const populated = {
    summary: sections.summary.some((line) => cleanResumeLine(line).length > 0),
    education: education.some((item) => item.institution || item.degree || item.field),
    skills: technicalSkills.length + softSkills.length > 0,
    experience: workExperience.length + internships.length + positionsOfResponsibility.length > 0,
    projects: projects.length > 0,
    extras: certifications.length + achievements.length + activities.length + publications.length + otherInformation.length > 0,
  };
  const populatedCount = Object.values(populated).filter(Boolean).length;
  const hasExamples = descriptionLines.length > 0;
  const supportedTechnicalSkills = technicalSkills.filter((skill) => containsPhrase([
    ...workExperience.flatMap((item) => item.highlights),
    ...internships.flatMap((item) => item.highlights),
    ...positionsOfResponsibility.flatMap((item) => item.highlights),
    ...projects.flatMap((item) => [item.name, ...item.highlights, ...item.technologies]),
  ].join('\n'), skill));
  const listedTechnicalSkills = extractSkills(sections.skills.join('\n'), TECH_SKILLS);
  const summaryText = sections.summary.join(' ').trim();
  const experienceText = sections.experience.concat(sections.internships).join('\n');
  const experienceRecordCount = workExperience.length + internships.length;
  const describedExperienceCount = [...workExperience, ...internships].filter((item) => item.highlights.length > 0).length;
  const describedProjectCount = projects.filter((item) => item.highlights.length > 0).length;
  const avgLineWords = lineWordCounts.reduce((sum, count) => sum + count, 0) / Math.max(1, lineWordCounts.length);
  const readability = safeScore(100 - Math.max(0, avgLineWords - 22) * 2 - longLines * 10 - (repeatedPunctuation ? 10 : 0) - (wordCount < 60 ? 20 : 0));
  const descriptionQuality = (items: string[]) => {
    const unique = uniqueLines(items);
    if (!unique.length) return 0;
    const actionRatio = unique.filter((line) => strongVerbs.some((verb) => new RegExp(`\\b${verb}\\b`, 'i').test(line))).length / unique.length;
    const detailRatio = unique.filter((line) => words(line).length >= 7).length / unique.length;
    const outcomeRatio = unique.filter((line) => /\b\d+(?:\.\d+)?\s*%|\b(?:reduced|increased|improved|saved|delivered|achieved|resulted|launched)\b/i.test(line)).length / unique.length;
    return safeScore(30 + actionRatio * 30 + detailRatio * 25 + outcomeRatio * 15);
  };
  const experienceDescriptionScore = descriptionQuality([...workExperience, ...internships].flatMap((item) => item.highlights));
  const projectDescriptionScore = descriptionQuality(projects.flatMap((item) => item.highlights));
  const verbCount = actionVerbCount;
  // Summary is optional and must not lower the core completeness score.
  const populatedCoreSections = [populated.education, populated.skills, populated.experience || populated.projects].filter(Boolean).length;
  const populatedNonSummaryGroups = [populated.education, populated.skills, populated.experience, populated.projects, populated.extras].filter(Boolean).length;
  const structure = safeScore(populatedCoreSections / 3 * 75 + populatedNonSummaryGroups / 5 * 25);
  const standardHeadingGroups = [
    detectedSections.has('experience') || detectedSections.has('internships'),
    detectedSections.has('education'), detectedSections.has('skills'), detectedSections.has('projects'),
    detectedSections.has('certifications') || detectedSections.has('achievements') || detectedSections.has('combinedAwards'),
  ].filter(Boolean).length;
  const standardHeadingCount = 5;
  const standardHeadings = safeScore(standardHeadingGroups / standardHeadingCount * 100);
  const keywordScore = safeScore(Math.min(100, technicalSkills.length * 12));
  const skillsScore = safeScore(Math.min(50, listedTechnicalSkills.length * 12) + Math.min(50, supportedTechnicalSkills.length * 15));
  const contactScore = safeScore((hasEmail ? 40 : 0) + (hasPhone ? 30 : 0) + (linkedin || github ? 15 : 0) + (location ? 15 : 0));
  const formatting = safeScore((bulletLines.length ? 30 : 10) + (headings.length >= 4 ? 25 : headings.length * 5) + (allCapsLines > 0 ? 15 : 0) + (!scoringText.includes('\t') ? 15 : 0) + (lines.length >= 8 ? 15 : 0));
  const completeness = safeScore(populatedCoreSections / 4 * 100);
  const missingInformation = [
    !email && 'Email address not detected in extracted text',
    !phone && 'Phone number not detected in extracted text',
    !populated.education && 'Education details not detected in extracted text',
    !populated.skills && 'Technical or soft skills not detected in extracted text',
    !populated.summary && 'Professional summary or objective not detected (optional)',
    !experienceRecordCount && !projects.length && 'Work experience, internship, or project entries not detected',
  ].filter(Boolean) as string[];
  const requiredMissingInformation = missingInformation.filter((item) => !/\(optional\)/i.test(item));
  const informationDetectionScore = safeScore(100 - requiredMissingInformation.length * 20);
  const detectedLabels = [
    populated.summary && 'summary', populated.education && 'education', populated.skills && 'skills',
    experienceRecordCount > 0 && 'work/internship entries', populated.projects && 'projects', populated.extras && 'additional sections',
  ].filter(Boolean) as string[];
  const descriptionEvidence = descriptionLines.slice(0, 3);
  const category = (name: string, maxScore: number, rawScore: number, explanation: string, evidence: string[], missing: string[], recommendation: string): AtsCategoryScore => ({
    category: name,
    score: Math.round(safeScore(rawScore) * maxScore / 100),
    maxScore,
    explanation: `${Math.round(safeScore(rawScore))}/100 for this check; contributes up to ${maxScore} points to the total. ${explanation}`,
    evidence,
    missing,
    recommendation,
  });
  const categories = [
    category('Resume Structure', 15, structure, `Content was detected in ${populatedCount} section groups (${detectedLabels.join(', ') || 'none'}). Structure weights education, skills, and experience/projects as core signals; an optional summary does not affect this score. Empty headings do not count.`, detectedLabels, populatedCoreSections < 3 ? ['One or more core content groups are not detected.'] : [], 'Use clear, populated sections; headings alone do not raise this score.'),
    category('Standard Section Headings', 10, standardHeadings, `Recognized ${standardHeadingGroups} of ${standardHeadingCount} common heading groups: ${headings.filter((heading) => heading !== 'summary').join(', ') || 'none'}. The summary heading is optional and is not counted.`, headings.filter((heading) => heading !== 'summary'), standardHeadingGroups < standardHeadingCount ? ['Some common headings are not present or not recognized.'] : [], 'Use conventional headings where they fit your actual background; optional sections are not required.'),
    category('Searchable Skill Terms', 15, keywordScore, `Detected ${technicalSkills.length} distinct technical skill phrases from the built-in vocabulary. This is phrase coverage only, not proof of competency or a job-specific match.`, technicalSkills.slice(0, 8), technicalSkills.length ? [] : ['No terms from the local skill vocabulary were found.'], 'Only list skills you can support with real experience; compare against a job description for relevance.'),
    category('Skills Supported by Content', 15, skillsScore, `${listedTechnicalSkills.length} technical terms appear in the skills section and ${supportedTechnicalSkills.length} also appear in experience, internship, project, or leadership examples.`, supportedTechnicalSkills.slice(0, 8), listedTechnicalSkills.length > supportedTechnicalSkills.length ? ['Some listed technical skills have no matching example in extracted descriptions.'] : [], 'Add truthful examples showing how relevant skills were used.'),
    category('Readability Signals', 15, readability, `Average ${Math.round(avgLineWords)} words per extracted content line; ${longLines} long lines and ${repeatedPunctuation ? 'repeated punctuation found' : 'no repeated punctuation found'}. This does not run a full grammar or spelling checker.`, [`Average line length: ${Math.round(avgLineWords)} words`, `Long lines: ${longLines}`], longLines ? ['Some extracted lines are long and may be harder to scan.'] : [], 'Keep bullets concise and review grammar and spelling manually.'),
    category('Contact Information', 10, contactScore, `Email ${hasEmail ? 'detected' : 'not detected'}, phone ${hasPhone ? 'detected' : 'not detected'}, profile link ${linkedin || github ? 'detected' : 'not detected'}, location ${location ? 'detected' : 'not detected'}.`, [email, phone, linkedin, github, location].filter(Boolean), [!hasEmail && 'Email', !hasPhone && 'Phone'].filter(Boolean) as string[], 'Place current contact details near the top of the resume.'),
    category('Text Formatting Compatibility', 10, formatting, `Checks extracted headings, bullet markers, tabs, and line structure only. Visual layout, columns, fonts, and tables cannot be reliably judged from plain text.`, [`Recognized headings: ${headings.length}`, `Bullets: ${bulletLines.length}`], [], 'Use a simple, selectable-text layout and verify the exported document visually.'),
    category('Content Completeness', 10, completeness, `${populatedCoreSections} of 3 core groups contain data: education, skills, and experience or projects. A summary is optional and does not reduce this score.`, detectedLabels, missingInformation, 'Review items marked not detected; they may be absent or missed by text extraction.'),
  ];
  const overallScore = categories.reduce((sum, item) => sum + item.score, 0);
  const actionVerbLines = descriptionLines.filter((line) => strongVerbs.some((verb) => new RegExp(`\\b${verb}\\b`, 'i').test(line)));
  const strengths = [
    hasEmail && 'An email address is present in the extracted text.',
    hasPhone && 'A phone number is present in the extracted text.',
    education.length > 0 && `Education details were detected: ${education.slice(0, 2).map((item) => [item.degree, item.institution].filter(Boolean).join(' at ')).join('; ')}.`,
    projects.length > 0 && `${projects.length} project${projects.length === 1 ? '' : 's'} detected${projects[0]?.name ? `, including “${projects[0].name}”` : ''}.`,
    supportedTechnicalSkills.length > 0 && `These skills also appear in experience or project descriptions: ${supportedTechnicalSkills.slice(0, 5).join(', ')}.`,
    describedExperienceCount > 0 && `${describedExperienceCount} of ${experienceRecordCount} work/internship entries include extracted descriptions.`,
  ].filter(Boolean) as string[];
  const weaknesses = [
    !hasEmail && 'No email address was detected in extracted text.',
    !hasPhone && 'No phone number was detected in extracted text.',
    missingInformation.length > 0 && `Not detected in extracted text: ${missingInformation.join('; ')}.`,
    experienceRecordCount > 0 && describedExperienceCount < experienceRecordCount && 'Some work or internship entries have no extracted description bullets.',
    projects.length > 0 && describedProjectCount < projects.length && 'Some project entries have no extracted description bullets.',
    longLines > 0 && `${longLines} extracted line(s) exceed 32 words and may be difficult to scan.`,
    technicalSkills.length > listedTechnicalSkills.length && 'Some detected technical terms appear outside a dedicated skills section.',
  ].filter(Boolean) as string[];
  const improvementRecommendations = [
    !populated.summary ? 'A summary was not detected. Add one only if useful for the target role; this section is optional.' : '',
    !hasEmail || !hasPhone ? 'Verify that current contact details are present in selectable text near the top of the resume.' : '',
    describedExperienceCount < experienceRecordCount ? 'Add concise, factual bullets to work or internship entries that currently have no descriptions.' : '',
    describedProjectCount < projects.length ? 'Add a short description of your actual contribution to projects that currently have no details.' : '',
    technicalSkills.length > listedTechnicalSkills.length ? 'Move relevant, substantiated technical skills into a clearly labeled skills section.' : '',
    longLines > 0 ? 'Review the long extracted lines and split them into shorter points where that preserves the original meaning.' : '',
  ].filter(Boolean);
  if (!improvementRecommendations.length) improvementRecommendations.push('No high-priority issue was found by these text-based checks; review the extracted content for accuracy and tailor it to a specific role.');
  const actionableSuggestions = [
    'Check every extracted entry against the source document; text extraction may miss content in columns, tables, or image-only areas.',
    'Do not add a skill, achievement, qualification, or metric unless it accurately reflects your experience.',
  ];
  const areaEvaluations: AreaEvaluation[] = [
    { area: 'Resume structure', score: structure, status: status(structure, populatedCount > 0), findings: `Content detected in ${populatedCount} section groups; empty headings do not count.`, evidence: detectedLabels, recommendation: 'Populate relevant standard sections and check the extracted text.' },
    { area: 'Readability signals', score: readability, status: status(readability, contentLines.length > 0), findings: `Average ${Math.round(avgLineWords)} words per content line; ${longLines} lines exceed 32 words. Full grammar/spelling validation is not available.`, evidence: [`${Math.round(avgLineWords)} words per line on average`, `${longLines} long lines`], recommendation: 'Review long lines and proofread manually.' },
    { area: 'Evidence-based writing', score: descriptionQuality(descriptionLines), status: status(descriptionQuality(descriptionLines), hasExamples), findings: `${actionVerbLines.length} of ${descriptionLines.length} distinct experience/project/leadership description lines use a detected action verb. Numeric results are not required, but must be verifiable if included.`, evidence: descriptionEvidence, recommendation: 'Use clear action and task details; include outcomes only when you can verify them.' },
    { area: 'Skills presentation', score: skillsScore, status: status(skillsScore, technicalSkills.length + softSkills.length > 0), findings: `${listedTechnicalSkills.length} detected technical terms are listed in the skills section; ${supportedTechnicalSkills.length} also appear in experience/project evidence. Terms alone do not establish proficiency.`, evidence: supportedTechnicalSkills.slice(0, 5), recommendation: 'Show truthful examples for the most relevant listed skills.' },
    { area: 'Experience descriptions', score: experienceDescriptionScore, status: status(experienceDescriptionScore, experienceRecordCount > 0 && describedExperienceCount > 0), findings: `${describedExperienceCount} of ${experienceRecordCount} detected work/internship entries include descriptions.`, evidence: uniqueLines([...workExperience, ...internships].flatMap((item) => item.highlights)).slice(0, 3), recommendation: 'Describe actual responsibilities and outcomes for roles with no extracted bullets.' },
    { area: 'Project descriptions', score: projectDescriptionScore, status: status(projectDescriptionScore, projects.length > 0 && describedProjectCount > 0), findings: `${describedProjectCount} of ${projects.length} detected projects include descriptions.`, evidence: uniqueLines(projects.flatMap((item) => item.highlights)).slice(0, 3), recommendation: 'Explain your contribution and the tools used, if those details are in the source or can be verified.' },
    { area: 'Formatting compatibility', score: formatting, status: status(formatting, lines.length > 0), findings: `Plain-text checks found ${headings.length} standard headings and ${bulletLines.length} bullets. Columns, tables, fonts, and visual alignment are not evaluated.`, evidence: [`${headings.length} recognized headings`, `${bulletLines.length} bullet markers`], recommendation: 'Use clear headings and selectable text; inspect PDF/DOCX layout separately.' },
    { area: 'Information detection', score: informationDetectionScore, status: status(informationDetectionScore, populatedCoreSections > 0 && requiredMissingInformation.length === 0), findings: `${requiredMissingInformation.length} required details or sections and ${missingInformation.length - requiredMissingInformation.length} optional item(s) were not detected in the extracted text. This does not prove they are absent from the original file.`, evidence: detectedLabels, recommendation: 'Compare each not-detected item with the source before deciding it is missing.' },
  ];
  return {
    candidateName: titleFrom(text), contactDetails: { email, phone, location, linkedin, githubOrPortfolio: github },
    professionalSummary: summaryText.split('\n').slice(0, 8).join(' ').slice(0, 1500),
    education, technicalSkills, softSkills, workExperience, internships, projects, certifications, achievements, activities,
    positionsOfResponsibility, publications, otherInformation,
    analysisNotes: ['These are local text heuristics, not an official ATS result or a full grammar check.', 'Items marked “not detected” may be absent or may have been missed by document text extraction; verify them against the original resume.'],
    areaEvaluations, strengths: strengths.length ? strengths : ['No specific strengths could be substantiated by the current text checks.'],
    weaknesses: weaknesses.length ? weaknesses : ['No specific weaknesses were detected by these limited text checks.'],
    missingInformation, improvementRecommendations, actionableSuggestions,
    atsEvaluation: {
      overallScore,
      disclaimer: 'This 0–100 score is a weighted, reproducible text heuristic, not an official ATS result. Categories show their point contribution, evidence, missing signals, and a next step. Skill phrases are not proof of competency; use Job Matching for role-specific comparison.',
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
  const evidenceLines = descriptiveEvidence(resume);
  const evidenceText = evidenceLines.join('\n');
  const classify = (skill: string): 'Matched' | 'Partial' | 'Missing' => !containsPhrase(resume, skill) ? 'Missing' : containsPhrase(evidenceText, skill) ? 'Matched' : 'Partial';
  const importance = (skill: string): 'Must Have' | 'Preferred' => {
    const lines = jd.split(/\r?\n/);
    const relevantLines = lines.filter((line) => containsPhrase(line, skill));
    if (relevantLines.some((line) => /\b(preferred|nice to have|bonus|desirable|desired|optional|plus)\b/i.test(line))) return 'Preferred';
    if (relevantLines.some((line) => /\b(required|must have|minimum qualifications|basic qualifications|essential)\b/i.test(line))) return 'Must Have';
    return 'Must Have'; // Explicit or unmarked requirements are conservatively treated as required.
  };
  const technicalStatus = new Map(jobTech.map((skill) => [skill, classify(skill)]));
  const softStatus = new Map(jobSoft.map((skill) => [skill, classify(skill)]));
  const allJobTerms = extractKeywords(jd);
  const matchedKeywords = allJobTerms.filter((term) => containsPhrase(resume, term));
  const weighted = [...jobTech, ...jobSoft].reduce((total, skill) => {
    const isTechnical = jobTech.includes(skill);
    const priority = isTechnical ? importance(skill) : 'Preferred';
    const weight = priority === 'Must Have' ? 2 : 1;
    const state = isTechnical ? technicalStatus.get(skill) : softStatus.get(skill);
    return total + weight * (state === 'Matched' ? 1 : state === 'Partial' ? 0.5 : 0);
  }, 0);
  const totalWeight = [...jobTech, ...jobSoft].reduce((total, skill) => total + ((jobTech.includes(skill) && importance(skill) === 'Must Have') ? 2 : 1), 0);
  const compatibilityScore = totalWeight ? safeScore(weighted / totalWeight * 100) : 0;
  const title = jd.split(/\r?\n/).map(s=>s.trim()).find(s=>s.length>5 && s.length<120) || 'Target role';
  const missing = jobTech.filter((skill) => technicalStatus.get(skill) === 'Missing');
  const present = jobTech.filter((skill) => technicalStatus.get(skill) === 'Matched');
  const partialTechnical = jobTech.filter((skill) => technicalStatus.get(skill) === 'Partial');
  const partialSoft = jobSoft.filter((skill) => softStatus.get(skill) === 'Partial');
  const skillComparison: JobMatchPayload['skillComparison'] = jobTech.map((skill) => {
    const state = technicalStatus.get(skill)!;
    const evidence = state === 'Missing' ? 'No phrase match found in extracted resume text.' : state === 'Partial' ? `“${skill}” appears in the resume, but no matching example was found in experience, project, leadership, achievement, or publication text.` : (evidenceText.split(/\r?\n/).find((line) => containsPhrase(line, skill)) || '').slice(0, 220);
    return { skill, category: 'Technical', requiredImportance: importance(skill), candidateStatus: state, evidenceInResume: evidence };
  });
  jobSoft.forEach((skill) => {
    const state = softStatus.get(skill)!;
    const evidence = state === 'Missing' ? 'No phrase match found in extracted resume text.' : state === 'Partial' ? `“${skill}” appears in the resume, but no matching example was found in experience, project, leadership, achievement, or publication text.` : (evidenceText.split(/\r?\n/).find((line) => containsPhrase(line, skill)) || '').slice(0, 220);
    skillComparison.push({ skill, category: 'Soft', requiredImportance: 'Preferred', candidateStatus: state, evidenceInResume: evidence });
  });
  const recommendations = [
    `The ${compatibilityScore}% heuristic weights required skill phrases twice as heavily as preferred phrases; a skill-list-only mention receives partial credit, while an example in extracted experience/project text receives full credit. This is not a hiring prediction.`,
    partialTechnical.length || partialSoft.length ? `Add a factual example for listed skills that currently lack supporting descriptions: ${[...partialTechnical, ...partialSoft].join(', ')}.` : '',
    missing.length ? `If you genuinely have these skills, add truthful evidence for currently undetected requirements: ${missing.join(', ')}.` : 'No technical requirement phrase was completely absent; review whether each match is supported by the original resume.',
    'Do not add a keyword unless it accurately describes your skills or experience.',
  ];
  return {
    jobTitle: title.slice(0, 160), compatibilityScore,
    matchingTechnicalSkills: present, missingTechnicalSkills: missing,
    matchingSoftSkills: jobSoft.filter((s) => softStatus.get(s) === 'Matched'),
    missingSoftSkills: jobSoft.filter((s) => softStatus.get(s) === 'Missing'),
    relevantExperience: evidenceLines.slice(0, 5),
    relevantProjects: parseProjects(extractSections(resume).projects).map((project) => `${project.name}${project.highlights.length ? ` — ${project.highlights.slice(0, 2).join(' ')}` : ''}`).slice(0, 5),
    keywordsFound: matchedKeywords, keywordsMissing: allJobTerms.filter((t) => !containsPhrase(resume, t)).slice(0,25),
    alignmentSuggestions: recommendations.filter(Boolean), skillComparison,
    requiredTechnicalSkills: jobTech.filter((skill) => importance(skill) === 'Must Have'),
    preferredTechnicalSkills: jobTech.filter((skill) => importance(skill) === 'Preferred'),
    partialTechnicalSkills: partialTechnical,
    partialSoftSkills: partialSoft,
  };
}

export function analyzeSkillGapLocally(resume: string, jd: string): SkillGapPayload {
  const matched = extractSkills(resume, TECH_SKILLS), all = extractSkills(jd, TECH_SKILLS);
  const lines = jd.split(/\r?\n/);
  const preferredSkills = all.filter((skill) => lines.some((line) => containsPhrase(line, skill) && /\b(preferred|nice to have|bonus|desirable|desired|optional|plus)\b/i.test(line)));
  const requiredSkills = all.filter((skill) => !preferredSkills.includes(skill));
  const missing = all.filter((s) => !matched.includes(s));
  const missingRequiredSkills = requiredSkills.filter((s) => !matched.includes(s));
  const missingPreferredSkills = preferredSkills.filter((s) => !matched.includes(s));
  return {
    existingSkills: matched,
    missingSkills: missing,
    requiredSkills, preferredSkills, missingRequiredSkills, missingPreferredSkills,
    skillsNeedingImprovement: matched.filter((skill) => lines.some((line) => containsPhrase(line, skill) && /\b(beginner|familiar|basic|learning|exposure)\b/i.test(line))),
    learningPriorities: missing.slice(0, 12).map((skill) => ({ skill, level: 'Unclassified', rationale: `${preferredSkills.includes(skill) ? 'Preferred' : 'Required'} job-description phrase “${skill}” was not found in the resume text. Verify whether this is a real gap before prioritizing it.`, estimatedFocus: 'Self-assess' })),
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
  const descriptionSignals = cleaned.map((line) => ({
    hasAction: /\b(built|developed|led|designed|implemented|improved|created|reduced|increased|launched|automated|delivered|managed|analyzed|optimized|organized|coordinated|presented|mentored)\b/i.test(line),
    long: words(line).length > 32,
    hasOutcome: /\b\d+(?:\.\d+)?\s*%|\b(?:reduced|increased|improved|saved|delivered|achieved)\b/i.test(line),
  }));
  if (descriptionSignals.some((item) => !item.hasAction)) changes.push(`Review “${section}” points without a clear action verb; state what you personally did, if that detail is accurate.`);
  if (descriptionSignals.some((item) => item.long)) changes.push('Split unusually long points into shorter statements while preserving the facts.');
  if (descriptionSignals.length && descriptionSignals.every((item) => !item.hasOutcome)) changes.push('No outcome signal was detected; include a result only when it is factual and verifiable.');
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
  const evidenceLines = descriptiveEvidence(resume);
  const evidenceText = evidenceLines.join('\n');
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
    const evidencedSkills = relevantSkills.filter((skill) => containsPhrase(evidenceText, skill));
    const skillsToDevelop = required.filter(s=>!skills.includes(s));
    const fit = evidencedSkills.length >= 3 && relevantSkills.length >= 4 ? 'Strong Alignment' : evidencedSkills.length > 0 || relevantSkills.length >= 2 ? 'Growing Fit' : 'Stretch Opportunity';
    return { jobTitle, fitLevel: fit as 'Strong Alignment'|'Growing Fit'|'Stretch Opportunity', whyItMatches: `${evidencedSkills.length} of ${required.length} role-associated phrases appear in project, experience, or leadership descriptions; ${relevantSkills.length} appear anywhere in the resume. Listed terms without an example are not treated as demonstrated proficiency.`, relevantSkills, skillsToDevelop, evidence: evidenceLines.filter((line) => required.some((skill) => evidencedSkills.includes(skill) && containsPhrase(line, skill))).slice(0, 4), suggestedNextSteps: ['Compare these exploratory signals with actual job requirements and your interests.', evidencedSkills.length ? `Prepare examples showing your own use of ${evidencedSkills.slice(0,3).join(', ')}.` : relevantSkills.length ? 'Add factual project or work examples for listed skills, if you have them.' : 'Review entry-level role requirements before investing in new training.'] };
  }).sort((a,b)=>b.relevantSkills.length-a.relevantSkills.length).slice(0,5);
  return { disclaimer: 'Exploratory role suggestions from exact local skill phrase matches only. They do not predict job eligibility or hiring outcomes.', roles };
}
