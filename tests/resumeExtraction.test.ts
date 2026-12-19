import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeResumeLocally,
  improveSectionLocally,
  matchJobLocally,
  prepareInterviewLocally,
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
