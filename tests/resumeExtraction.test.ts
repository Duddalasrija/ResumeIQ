import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeResumeLocally,
  analyzeSkillGapLocally,
  improveSectionLocally,
  matchJobLocally,
  prepareInterviewLocally,
  recommendCareersLocally,
} from '../src/lib/localAnalysis';

test('keeps education and memberships out of projects and extracts project titles and details', () => {
  const resume = `Taylor Morgan
taylor@example.com | 555-555-5555

ACADEMIC BACKGROUND:
B.Tech in Computer Science | North Valley University | 2020–2024
GPA: 8.7/10

SELECTED PROJECTS
Campus Study Matcher (React, TypeScript, Express)
- Built a course matching web application for students.
- Added authenticated REST API endpoints.
Expense Ledger CLI
Developed a Python tool that categorizes transactions.

EXTRACURRICULAR ACTIVITIES
Computer Society of India (CSI) student member, 2022–2023

CERTIFICATIONS & ACHIEVEMENTS
- AWS Certified Cloud Practitioner (2024)
- Dean's List, 2023
`;
  const result = analyzeResumeLocally(resume);

  assert.deepEqual(result.projects.map((project) => project.name), ['Campus Study Matcher', 'Expense Ledger CLI']);
  assert.deepEqual(result.projects[0].highlights, [
    'Built a course matching web application for students.',
    'Added authenticated REST API endpoints.',
  ]);
  assert.ok(result.projects.every((project) => !/B\.Tech|Computer Society|CSI/i.test(project.name)));
  assert.equal(result.education.length, 1);
  assert.equal(result.education[0].institution, 'North Valley University');
  assert.match(result.education[0].degree, /B\s*\.?\s*Tech/i);
  assert.equal(result.education[0].field, 'Computer Science');
  assert.equal(result.education[0].duration, '2020–2024');
  assert.equal(result.education[0].gpaOrGrade, 'GPA: 8.7/10');
  assert.deepEqual(result.certifications, ['AWS Certified Cloud Practitioner (2024)']);
  assert.deepEqual(result.achievements, ["Dean's List, 2023"]);
});

test('accepts alternate headings, groups multiline education, and removes duplicate entries', () => {
  const resume = `Jordan Lee

EDUCATION:
Bachelor of Science in Information Systems
Central City College
Aug 2021 – May 2025
GPA: 3.8/4.0

PERSONAL PROJECTS:
Portfolio Dashboard | Vue, JavaScript | 2024
- Shows project metrics and links.
Portfolio Dashboard | Vue, JavaScript | 2024
- Shows project metrics and links.

LICENSES & CERTIFICATES:
First Aid Certificate

HONOURS:
Regional Design Award, 2022
`;
  const result = analyzeResumeLocally(resume);

  assert.equal(result.education.length, 1);
  assert.equal(result.education[0].institution, 'Central City College');
  assert.equal(result.education[0].field, 'Information Systems');
  assert.equal(result.education[0].duration, 'Aug 2021 – May 2025');
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].name, 'Portfolio Dashboard');
  assert.deepEqual(result.certifications, ['First Aid Certificate']);
  assert.deepEqual(result.achievements, ['Regional Design Award, 2022']);
});

test('extracts positions of responsibility with leadership titles and keeps their descriptions', () => {
  const result = analyzeResumeLocally(`Jordan Lee\nPOSITIONS OF RESPONSIBILITY\nPresident | Campus Computing Club | 2022-2023\n- Organized monthly coding workshops.\nTreasurer, Student Society, 2021-2022\n- Managed the club event budget.`);
  assert.equal(result.positionsOfResponsibility?.length, 2);
  assert.equal(result.positionsOfResponsibility?.[0].role, 'President');
  assert.equal(result.positionsOfResponsibility?.[0].company, 'Campus Computing Club');
  assert.deepEqual(result.positionsOfResponsibility?.[1].highlights, ['Managed the club event budget.']);
  assert.deepEqual(result.projects, []);
});

test('extracts the attached resume structure: three education levels, two projects, credentials, and activities', () => {
  const resume = `SUMMARY
AI and machine learning undergraduate with hands-on academic project experience.
TECHNICAL SKILLS
Programming: Java, Python, SQL, HTML, CSS.

EDUCATION
Example Institute of Engineering for Women   Telangana, India
Bachelor of Technology - Computer Science and Engineering (AI & ML)   2024-2028
CGPA: 8.48/10
Narayana Junior College   Telangana, India
MPC - 98%   2022-2024
Sahiti Vidya Niketan High School   Telangana, India
SSC - 9.3 CGPA   2022

PROJECTS
Used Car Price Prediction System
- Collected used car data using Python and Selenium.
- Compared models using accuracy metrics.
Fake News Detection System
- Prepared text with TF-IDF and trained a Logistic Regression model.

CERTIFICATIONS
- Data Collection Techniques and Machine Learning Model Training
- Data Engineering Certificate

ACHIEVEMENTS / ACTIVITIES
- Member — Computer Society of India (CSI)
- Practicing coding and problem solving regularly.
- Exploring new technologies and building personal projects.
`;
  const result = analyzeResumeLocally(resume);

  assert.equal(result.education.length, 3);
  assert.deepEqual(result.education.map((item) => item.institution), [
    'Example Institute of Engineering for Women',
    'Narayana Junior College',
    'Sahiti Vidya Niketan High School',
  ]);
  assert.equal(result.education[0].field, 'Computer Science and Engineering (AI & ML)');
  assert.equal(result.education[0].duration, '2024-2028');
  assert.equal(result.education[1].degree, 'MPC');
  assert.equal(result.education[1].gpaOrGrade, '98%');
  assert.equal(result.education[2].degree, 'SSC');
  assert.equal(result.education[2].duration, '2022');
  assert.equal(result.education[2].gpaOrGrade, '9.3 CGPA');
  assert.ok(result.technicalSkills.includes('CSS'));
  assert.deepEqual(result.projects.map((item) => item.name), [
    'Used Car Price Prediction System',
    'Fake News Detection System',
  ]);
  assert.equal(result.projects[0].highlights.length, 2);
  assert.equal(result.projects[1].highlights.length, 1);
  assert.deepEqual(result.certifications, [
    'Data Collection Techniques and Machine Learning Model Training',
    'Data Engineering Certificate',
  ]);
  assert.deepEqual(result.achievements, []);
  assert.deepEqual(result.activities, [
    'Member — Computer Society of India (CSI)',
    'Practicing coding and problem solving regularly.',
    'Exploring new technologies and building personal projects.',
  ]);
  assert.ok(result.projects.every((item) => !/Computer Society|Narayana|SSC|Bachelor/i.test(item.name)));
});

test('classifies combined activities, genuine awards, and credentials without cross-category duplicates', () => {
  const resume = `Casey Example
SUMMARY
Software developer with Python and React experience.
EDUCATION
Example University — B.S. Computer Science — 2020-2024
ACHIEVEMENTS / ACTIVITIES
- Participated in a regional coding competition.
- Volunteered as a peer programming tutor.
- Organized weekly student coding meetups.
- Won first place in the campus hackathon.
- AWS Certified Cloud Practitioner.
- Participated in a regional coding competition.
CERTIFICATIONS
- Google Data Analytics Professional Certificate.
PROJECTS
Campus Event Planner (React, TypeScript)
- Built an event planning application for student organizations.
`;
  const result = analyzeResumeLocally(resume);

  assert.deepEqual(result.activities, [
    'Participated in a regional coding competition.',
    'Volunteered as a peer programming tutor.',
    'Organized weekly student coding meetups.',
  ]);
  assert.deepEqual(result.achievements, ['Won first place in the campus hackathon.']);
  assert.deepEqual(result.certifications, [
    'Google Data Analytics Professional Certificate.',
    'AWS Certified Cloud Practitioner.',
  ]);
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].name, 'Campus Event Planner');

  const categories = [result.activities, result.achievements, result.certifications]
    .map((items) => new Set(items.map((item) => item.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())));
  for (let left = 0; left < categories.length; left++) {
    for (let right = left + 1; right < categories.length; right++) {
      for (const item of categories[left]) assert.equal(categories[right].has(item), false);
    }
  }
});

test('keeps resume summaries and project text out of work and internship histories', () => {
  const resume = `SUMMARY
Software engineering intern who built projects with JavaScript and Python.

PROJECTS
Internship Tracker
- Built a tracker for internship applications.

PROFESSIONAL EXPERIENCE
Software Engineer | Northwind Labs | Jan 2025 – Present
- Delivered a reporting service and improved response time.
Data Analyst Intern — Contoso | May 2024 – Aug 2024
- Automated weekly SQL reporting.

INTERNSHIP EXPERIENCE
Research Intern at Example University (Jun 2023 – Sep 2023)
- Evaluated text classification methods.
`;
  const result = analyzeResumeLocally(resume);

  assert.equal(result.workExperience.length, 1);
  assert.equal(result.workExperience[0].role, 'Software Engineer');
  assert.equal(result.workExperience[0].company, 'Northwind Labs');
  assert.equal(result.workExperience[0].highlights[0], 'Delivered a reporting service and improved response time.');
  assert.equal(result.internships.length, 2);
  assert.ok(result.internships.some((item) => item.company === 'Contoso'));
  assert.ok(result.internships.some((item) => item.company === 'Example University'));
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].name, 'Internship Tracker');
});

test('uses real project sections for matching and interview context, and keeps zero-overlap scores at zero', () => {
  const resume = `SUMMARY
An early career applicant interested in engineering.
PROJECTS
Transit Planner
- Built a route finder using JavaScript and React.
`;
  const match = matchJobLocally(resume, 'Role: Quantum Cartographer\nRequired: Fortran, Orbital Mechanics, Satellite Navigation');
  const prep = prepareInterviewLocally(resume);

  assert.equal(match.compatibilityScore, 0);
  assert.ok(match.relevantProjects.some((item) => item.startsWith('Transit Planner')));
  assert.ok(prep.questions.some((item) => item.contextFromResume.includes('Transit Planner')));
});

test('preserves existing punctuation in rule-based section improvements', () => {
  const result = improveSectionLocally('  delivered a project.  ', 'Summary');
  assert.equal(result.improvedContent, 'Delivered a project.');
  assert.ok(result.explanation.includes('Rule-based'));
});

test('does not treat education date ranges as phone numbers', () => {
  const result = analyzeResumeLocally(`Ada Example\nSUMMARY\nComputer science graduate with research and software development experience.\nEDUCATION\nExample University — B.S. — 2020-2024`);
  assert.equal(result.contactDetails.phone, '');
});

test('scores populated evidence, deduplicates repeated lines, and never rates an empty section strong', () => {
  const base = `Morgan Example\nmorgan@example.com\nEDUCATION\nExample University — B.S. Computer Science — 2020-2024\nSKILLS\nPython, React\nPROJECTS\nTransit Planner\n- Built a route service using Python and React.`;
  const once = analyzeResumeLocally(base);
  const repeated = analyzeResumeLocally(`${base}\n- Built a route service using Python and React.`);
  assert.equal(repeated.atsEvaluation.overallScore, once.atsEvaluation.overallScore);
  assert.equal(repeated.projects.length, 1);
  assert.equal(repeated.atsEvaluation.categories.reduce((sum, category) => sum + category.score, 0), repeated.atsEvaluation.overallScore);
  assert.ok(repeated.atsEvaluation.categories.every((category) => category.score <= category.maxScore));
  assert.ok(once.areaEvaluations.find((area) => area.area === 'Experience descriptions')?.status === 'Weak');

  const noSummary = analyzeResumeLocally(base);
  assert.match(noSummary.missingInformation.find((item) => /summary/i.test(item)) || '', /optional/i);
  assert.ok(!noSummary.atsEvaluation.categories.find((category) => category.category === 'Content Completeness')?.explanation.includes('of 4 core'));
});

test('job matching separates evidence-backed, listed-only, and missing skills with preferred weighting', () => {
  const resume = `SKILLS\nPython, React, Kubernetes\nPROJECTS\nTransit Planner\n- Built a web service using Python.`;
  const jd = `Software Engineer\nRequired: Python, React\nPreferred: Kubernetes, AWS`;
  const match = matchJobLocally(resume, jd);
  assert.equal(match.skillComparison.find((item) => item.skill === 'Python')?.candidateStatus, 'Matched');
  assert.equal(match.skillComparison.find((item) => item.skill === 'React')?.candidateStatus, 'Partial');
  assert.equal(match.skillComparison.find((item) => item.skill === 'Kubernetes')?.requiredImportance, 'Preferred');
  assert.equal(match.skillComparison.find((item) => item.skill === 'AWS')?.candidateStatus, 'Missing');
  assert.ok(match.compatibilityScore < 100);
  assert.ok(match.partialTechnicalSkills?.includes('React'));
  assert.ok(match.keywordsFound.includes('Python'));
});

test('skill gaps preserve required and preferred groups and career suggestions require descriptive evidence', () => {
  const resume = `SKILLS\nReact, TypeScript, Node.js`;
  const jd = `Frontend Developer\nRequired: React, TypeScript\nPreferred: Kubernetes`;
  const gaps = analyzeSkillGapLocally(resume, jd);
  assert.deepEqual(gaps.requiredSkills, ['TypeScript', 'React']);
  assert.deepEqual(gaps.missingRequiredSkills, []);
  assert.deepEqual(gaps.preferredSkills, ['Kubernetes']);
  assert.deepEqual(gaps.missingPreferredSkills, ['Kubernetes']);

  const roles = recommendCareersLocally(resume).roles;
  const frontend = roles.find((role) => role.jobTitle === 'Frontend Developer');
  assert.equal(frontend?.fitLevel, 'Growing Fit');
  assert.match(frontend?.whyItMatches || '', /without an example are not treated as demonstrated proficiency/i);
  assert.deepEqual(frontend?.evidence, []);
});

test('skill-gap proficiency clues apply only to the requirement line that names the skill', () => {
  const result = analyzeSkillGapLocally(
    'SKILLS\nPython, React',
    'Required: Python (basic familiarity)\nPreferred: React',
  );
  assert.deepEqual(result.skillsNeedingImprovement, ['Python']);
  assert.deepEqual(result.preferredSkills, ['React']);
});

test('section improvement preserves claims and points out evidence gaps without generating resume facts', () => {
  const result = improveSectionLocally('created a dashboard for staff', 'Project Description');
  assert.equal(result.improvedContent, 'Created a dashboard for staff.');
  assert.ok(result.keyChanges.some((change) => /result|outcome/i.test(change)));
  assert.ok(result.keyChanges.some((change) => /no qualifications.*invented/i.test(change)));
});

test('realistic resume fixture extracts distinct sections, keeps undetailed projects, and ties ratings to evidence', () => {
  const resume = `Riley Example
riley@example.test | 555-010-2020
CAREER PROFILE
Software engineer focused on reliable services and accessible web tools.
ACADEMIC HISTORY
Example Institute — B.S. Computer Science — 2018-2022
SKILLS
Python, React, TypeScript, AWS, communication
EXPERIENCE
Software Engineer | Northwind Labs | 2022-Present
- Built a Python reporting service used by 4 teams and reduced weekly processing time by 30%.
Internship Experience
Software Engineer Intern | Contoso | 2021-2022
- Developed React components and added automated tests for 12 workflows.
PROJECT PORTFOLIO
Transit Insights (Python, React)
- Designed a route dashboard, documented APIs, and improved report load time by 25%.
Quiet Project (TypeScript)
CERTIFICATIONS
- AWS Certified Cloud Practitioner
AWARDS / ACTIVITIES
- Won the 2022 regional civic technology award after the team shipped a public transit prototype.
- Participated in a regional coding competition.
POSITIONS OF RESPONSIBILITY
President | Campus Computing Club | 2020-2021
- Organized 8 workshops attended by 120 students.
PUBLICATIONS
- Practical Transit Insights, Student Engineering Review, 2022
`;
  const result = analyzeResumeLocally(resume);
  const repeated = analyzeResumeLocally(resume);

  assert.equal(result.professionalSummary, 'Software engineer focused on reliable services and accessible web tools.');
  assert.deepEqual(result.projects.map((item) => item.name), ['Transit Insights', 'Quiet Project']);
  assert.deepEqual(result.projects[1].highlights, []);
  assert.deepEqual(result.projects[0].technologies, ['Python', 'React']);
  assert.equal(result.workExperience.length, 1);
  assert.equal(result.workExperience[0].company, 'Northwind Labs');
  assert.equal(result.internships.length, 1);
  assert.equal(result.internships[0].company, 'Contoso');
  assert.deepEqual(result.certifications, ['AWS Certified Cloud Practitioner']);
  assert.deepEqual(result.achievements, ['Won the 2022 regional civic technology award after the team shipped a public transit prototype.']);
  assert.deepEqual(result.activities, ['Participated in a regional coding competition.']);
  assert.equal(result.positionsOfResponsibility?.[0].role, 'President');
  assert.deepEqual(result.publications, ['Practical Transit Insights, Student Engineering Review, 2022']);
  assert.equal(result.atsEvaluation.overallScore, repeated.atsEvaluation.overallScore);
  assert.equal(result.atsEvaluation.categories.reduce((sum, item) => sum + item.score, 0), result.atsEvaluation.overallScore);
  assert.ok(result.areaEvaluations.filter((item) => item.status === 'Strong').every((item) => item.evidence?.length));
  assert.notEqual(result.areaEvaluations.find((item) => item.area === 'Information detection')?.status, 'Strong');
  assert.ok(result.areaEvaluations.find((item) => item.area === 'Project descriptions')?.findings.includes('1 of 2'));
});

test('missing an optional summary is fair, while required missing details are never rated Strong', () => {
  const resume = `Sam Example
EDUCATION
Example University — B.S. Computer Science — 2020-2024
SKILLS
Python, React
PROJECTS
Campus Planner
- Built a planner using Python and React.`;
  const result = analyzeResumeLocally(resume);
  const info = result.areaEvaluations.find((item) => item.area === 'Information detection');
  assert.ok(result.missingInformation.some((item) => /summary.*optional/i.test(item)));
  assert.notEqual(info?.status, 'Strong');
  assert.match(info?.findings || '', /required details or sections/);
});

test('job matches ignore unrelated overlap and distinguish strong, partial and missing requirements across descriptions', () => {
  const resume = `SUMMARY
A candidate with Java experience.
SKILLS
React, Python
EDUCATION
Python and React coursework at Example University.
PROJECTS
Transit Planner
- Built a Python service that reduced processing time by 20%.`;
  const relevant = matchJobLocally(resume, `Backend Engineer
Required: Python, Kubernetes
Preferred: React`);
  const unrelated = matchJobLocally(resume, `Satellite Cartographer
Required: Fortran, Orbital Mechanics, Satellite Navigation
Preferred: Kubernetes`);
  assert.equal(relevant.skillComparison.find((item) => item.skill === 'Python')?.candidateStatus, 'Matched');
  assert.equal(relevant.skillComparison.find((item) => item.skill === 'React')?.candidateStatus, 'Partial');
  assert.equal(relevant.skillComparison.find((item) => item.skill === 'Kubernetes')?.candidateStatus, 'Missing');
  assert.equal(unrelated.compatibilityScore, 0);
  assert.deepEqual(unrelated.matchingTechnicalSkills, []);
  assert.ok(relevant.compatibilityScore > unrelated.compatibilityScore);
});

test('optional summary does not lower structural categories, and a brief concrete bullet is not labelled Weak', () => {
  const core = `Avery Example
avery@example.test | 555-010-8989
EDUCATION
Example University — B.S. Computer Science — 2020-2024
SKILLS
Python, React
EXPERIENCE
Software Developer | Northwind | 2022-2024
- Built a Python service.`;
  const withoutSummary = analyzeResumeLocally(core);
  const withSummary = analyzeResumeLocally(core.replace('EDUCATION', 'SUMMARY\nEarly career developer interested in dependable software.\nEDUCATION'));
  for (const categoryName of ['Resume Structure', 'Standard Section Headings', 'Content Completeness']) {
    assert.equal(
      withSummary.atsEvaluation.categories.find((item) => item.category === categoryName)?.score,
      withoutSummary.atsEvaluation.categories.find((item) => item.category === categoryName)?.score,
    );
  }
  const evidence = withoutSummary.areaEvaluations.find((item) => item.area === 'Evidence-based writing');
  assert.equal(evidence?.status, 'Average');
  assert.notEqual(evidence?.status, 'Weak');
});

test('a complete evidence-rich resume scores above a short incomplete resume on the same rubric', () => {
  const brief = `Taylor Example\ntaylor@example.test\nSKILLS\nPython\nPROJECTS\nDemo\n- Built a demo.`;
  const detailed = `Taylor Example\ntaylor@example.test | 555-010-2424\nSUMMARY\nSoftware engineer with experience building Python tools for operational reporting.\nEDUCATION\nExample University — B.S. Computer Science — 2020-2024\nSKILLS\nPython, React, SQL\nEXPERIENCE\nSoftware Engineer | Northwind Labs | 2022-Present\n- Built Python reporting tools used by four teams and reduced weekly processing time by 30%.\nPROJECTS\nTransit Insights (Python, React)\n- Designed a dashboard, tested route workflows, and improved load time by 25%.\nCERTIFICATIONS\n- Python Application Development Certificate`;
  const briefResult = analyzeResumeLocally(brief);
  const detailedResult = analyzeResumeLocally(detailed);
  assert.ok(detailedResult.atsEvaluation.overallScore > briefResult.atsEvaluation.overallScore);
  assert.equal(detailedResult.atsEvaluation.overallScore, analyzeResumeLocally(detailed).atsEvaluation.overallScore);
});
