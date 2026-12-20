export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'upload'
  | 'analyzer'
  | 'ats'
  | 'job-match'
  | 'improve'
  | 'builder'
  | 'skill-gap'
  | 'interview'
  | 'careers'
  | 'history'
  | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  targetRole: string;
  experienceLevel: 'student' | 'graduate' | 'mid' | 'senior';
  storeResumeText: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EducationItem {
  institution: string;
  degree: string;
  field: string;
  duration: string;
  gpaOrGrade: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  duration: string;
  location: string;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  technologies: string[];
  duration: string;
  highlights: string[];
}

export interface AreaEvaluation {
  area: string;
  score: number;
  status: 'Strong' | 'Good' | 'Average' | 'Weak' | 'Needs Improvement' | 'Needs Polish' | 'Critical Gap';
  findings: string;
  evidence?: string[];
  recommendation?: string;
}

export interface AtsCategoryScore {
  category: string;
  score: number;
  maxScore: number;
  explanation: string;
  evidence?: string[];
  missing?: string[];
  recommendation?: string;
}

export interface AtsEvaluation {
  overallScore: number;
  disclaimer: string;
  categories: AtsCategoryScore[];
  strengths: string[];
  issues: string[];
  suggestions: string[];
}

export interface ResumeAnalysisPayload {
  candidateName: string;
  contactDetails: {
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    githubOrPortfolio: string;
  };
  professionalSummary: string;
  education: EducationItem[];
  technicalSkills: string[];
  softSkills: string[];
  workExperience: ExperienceItem[];
  internships: ExperienceItem[];
  projects: ProjectItem[];
  certifications: string[];
  achievements: string[];
  activities?: string[];
  positionsOfResponsibility?: ExperienceItem[];
  publications?: string[];
  otherInformation?: string[];
  analysisNotes?: string[];
  areaEvaluations: AreaEvaluation[];
  strengths: string[];
  weaknesses: string[];
  missingInformation: string[];
  improvementRecommendations: string[];
  actionableSuggestions: string[];
  atsEvaluation: AtsEvaluation;
}

export interface ResumeReportRecord {
  id: string;
  userId: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'builder';
  fileSize: number;
  atsScore: number;
  candidateName: string;
  extractedTextStored: boolean;
  extractedText?: string;
  analysisPayload: ResumeAnalysisPayload;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SkillComparisonItem {
  skill: string;
  category: 'Technical' | 'Soft' | 'Domain';
  requiredImportance: 'Must Have' | 'Preferred';
  candidateStatus: 'Matched' | 'Partial' | 'Missing';
  evidenceInResume: string;
}

export interface JobMatchPayload {
  jobTitle: string;
  compatibilityScore: number;
  matchingTechnicalSkills: string[];
  missingTechnicalSkills: string[];
  matchingSoftSkills: string[];
  missingSoftSkills: string[];
  relevantExperience: string[];
  relevantProjects: string[];
  keywordsFound: string[];
  keywordsMissing: string[];
  alignmentSuggestions: string[];
  skillComparison: SkillComparisonItem[];
  requiredTechnicalSkills?: string[];
  preferredTechnicalSkills?: string[];
  partialTechnicalSkills?: string[];
  partialSoftSkills?: string[];
}

export interface JobMatchRecord {
  id: string;
  userId: string;
  reportId: string;
  jobTitle: string;
  compatibilityScore: number;
  matchPayload: JobMatchPayload;
  createdAtMs: number;
}

export interface ImprovementSuggestionResult {
  improvedContent: string;
  explanation: string;
  keyChanges: string[];
}

export interface ImprovementRecord {
  id: string;
  userId: string;
  reportId: string;
  section: string;
  originalContent: string;
  improvedContent: string;
  explanation: string;
  applied: boolean;
  createdAtMs: number;
}

export interface LearningPriorityItem {
  skill: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Unclassified';
  rationale: string;
  estimatedFocus: string;
}

export interface LearningResourceItem {
  skill: string;
  resourceTitle: string;
  resourceType: string;
  description: string;
}

export interface SkillGapPayload {
  existingSkills: string[];
  missingSkills: string[];
  skillsNeedingImprovement: string[];
  learningPriorities: LearningPriorityItem[];
  recommendedResources: LearningResourceItem[];
  requiredSkills?: string[];
  preferredSkills?: string[];
  missingRequiredSkills?: string[];
  missingPreferredSkills?: string[];
}

export interface InterviewQuestionItem {
  id: string;
  category: 'Technical' | 'HR' | 'Project' | 'Skill';
  question: string;
  contextFromResume: string;
  suggestedAnswer: string;
  explanation: string;
}

export interface InterviewPrepPayload {
  questions: InterviewQuestionItem[];
}

export interface InterviewFeedbackPayload {
  clarityScore: number;
  relevanceScore: number;
  strengths: string[];
  improvements: string[];
  constructiveFeedback: string;
  refinedExampleAnswer: string;
}

export interface CareerRoleItem {
  jobTitle: string;
  fitLevel: 'Strong Alignment' | 'Growing Fit' | 'Stretch Opportunity';
  whyItMatches: string;
  relevantSkills: string[];
  skillsToDevelop: string[];
  suggestedNextSteps: string[];
  evidence?: string[];
}

export interface CareerRecommendationsPayload {
  disclaimer: string;
  roles: CareerRoleItem[];
}

export interface BuilderResumeData {
  personalDetails: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    portfolio: string;
  };
  careerObjective: string;
  education: EducationItem[];
  skills: {
    technical: string[];
    soft: string[];
  };
  projects: ProjectItem[];
  internships: ExperienceItem[];
  workExperience: ExperienceItem[];
  certifications: string[];
  achievements: string[];
  activities?: string[];
  positionsOfResponsibility?: ExperienceItem[];
  publications?: string[];
  languages: string[];
}

export type ResumeTemplateId = 'executive' | 'modern' | 'minimal';

export interface ResumeDraftRecord {
  id: string;
  userId: string;
  title: string;
  templateId: ResumeTemplateId;
  resumeData: BuilderResumeData;
  createdAtMs: number;
  updatedAtMs: number;
}
