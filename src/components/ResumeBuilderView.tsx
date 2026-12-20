import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadBuilderDocx, downloadBuilderPdf } from '../lib/exporters';
import type {
  BuilderResumeData,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeTemplateId,
} from '../types/resume';

const EMPTY_RESUME: BuilderResumeData = {
  personalDetails: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
  },
  careerObjective: '',
  education: [
    {
      institution: '',
      degree: '',
      field: '',
      duration: '',
      gpaOrGrade: '',
    },
  ],
  skills: {
    technical: [],
    soft: [],
  },
  projects: [],
  internships: [],
  workExperience: [],
  certifications: [],
  achievements: [],
  activities: [],
  positionsOfResponsibility: [],
  publications: [],
  languages: [],
};

const TEMPLATES: { id: ResumeTemplateId; name: string; subtitle: string }[] = [
  { id: 'executive', name: 'Executive Classic', subtitle: 'Navy accents, authoritative serif-inspired spacing' },
  { id: 'modern', name: 'Modern Indigo', subtitle: 'Clean tech SaaS hierarchy with crisp rule lines' },
  { id: 'minimal', name: 'Minimal ATS', subtitle: 'Ultra-clean monochrome single-column layout' },
];

export const ResumeBuilderView: React.FC = () => {
  const { activeReport, drafts, saveDraftRecord, removeDraftRecord } = useApp();

  const [draftId, setDraftId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('My Professional Resume');
  const [templateId, setTemplateId] = useState<ResumeTemplateId>('executive');
  const [data, setData] = useState<BuilderResumeData>(EMPTY_RESUME);
  const [techInput, setTechInput] = useState('');
  const [softInput, setSoftInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [achInput, setAchInput] = useState('');
  const [activityInput, setActivityInput] = useState('');
  const [positionsInput, setPositionsInput] = useState('');
  const [publicationInput, setPublicationInput] = useState('');
  const [langInput, setLangInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);

  const handlePrefillFromActive = () => {
    if (!activeReport) return;
    setDraftId(undefined);
    const p = activeReport.analysisPayload;
    const next: BuilderResumeData = {
      personalDetails: {
        fullName: p.candidateName || '',
        email: p.contactDetails.email || '',
        phone: p.contactDetails.phone || '',
        location: p.contactDetails.location || '',
        linkedin: p.contactDetails.linkedin || '',
        portfolio: p.contactDetails.githubOrPortfolio || '',
      },
      careerObjective: p.professionalSummary || '',
      education: p.education.length ? p.education : EMPTY_RESUME.education,
      skills: {
        technical: p.technicalSkills,
        soft: p.softSkills,
      },
      projects: p.projects,
      internships: p.internships,
      workExperience: p.workExperience,
      certifications: p.certifications,
      achievements: p.achievements,
      activities: p.activities || [],
      positionsOfResponsibility: p.positionsOfResponsibility || [],
      publications: p.publications || [],
      languages: [],
    };
    setData(next);
    setTechInput(p.technicalSkills.join(', '));
    setSoftInput(p.softSkills.join(', '));
    setCertInput(p.certifications.join('\n'));
    setAchInput(p.achievements.join('\n'));
    setActivityInput(p.activities?.join('\n') || '');
    setPositionsInput((p.positionsOfResponsibility || []).map((item) => [item.role, item.company, item.duration, item.highlights.join('; ')].join(' | ')).join('\n'));
    setPublicationInput((p.publications || []).join('\n'));
    setLangInput('');
    setTitle(`${p.candidateName || 'Candidate'} — Resume`);
  };

  const syncCommaList = (raw: string, key: 'technical' | 'soft') => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setData((prev) => ({
      ...prev,
      skills: { ...prev.skills, [key]: items },
    }));
  };

  const syncLineList = (raw: string, key: 'certifications' | 'achievements' | 'activities' | 'languages') => {
    const items = raw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    setData((prev) => ({ ...prev, [key]: items }));
  };

  const syncPositions = (raw: string) => {
    const positions = raw.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [role = '', company = '', duration = '', ...description] = line.split('|').map((part) => part.trim());
      return { role, company, duration, location: '', highlights: description.join(' | ').split(';').map((part) => part.trim()).filter(Boolean) };
    });
    setData((prev) => ({ ...prev, positionsOfResponsibility: positions }));
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setSaveNotice(null);
    setBuilderError(null);
    try {
      const saved = await saveDraftRecord({
        id: draftId,
        title: title.trim() || 'Untitled Resume',
        templateId,
        resumeData: data,
      });
      setDraftId(saved.id);
      setSaveNotice('Draft saved to your workspace.');
      setTimeout(() => setSaveNotice(null), 2500);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to save this draft. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadDraft = (id: string) => {
    const found = drafts.find((d) => d.id === id);
    if (!found) return;
    setDraftId(found.id);
    setTitle(found.title);
    setTemplateId(found.templateId);
    setData(found.resumeData);
    setTechInput(found.resumeData.skills.technical.join(', '));
    setSoftInput(found.resumeData.skills.soft.join(', '));
    setCertInput(found.resumeData.certifications.join('\n'));
    setAchInput(found.resumeData.achievements.join('\n'));
    setActivityInput(found.resumeData.activities?.join('\n') || '');
    setPositionsInput((found.resumeData.positionsOfResponsibility || []).map((item) => [item.role, item.company, item.duration, item.highlights.join('; ')].join(' | ')).join('\n'));
    setPublicationInput((found.resumeData.publications || []).join('\n'));
    setLangInput(found.resumeData.languages.join('\n'));
  };

  const handleDownloadDocx = async () => {
    setBuilderError(null);
    setExportingDocx(true);
    try {
      await downloadBuilderDocx(data);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to create the DOCX file. Please retry.');
    } finally {
      setExportingDocx(false);
    }
  };

  const handleDownloadPdf = () => {
    setBuilderError(null);
    try {
      downloadBuilderPdf(data, templateId);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to create the PDF file. Please retry.');
    }
  };

  const handleDeleteDraft = async (id: string) => {
    setBuilderError(null);
    try {
      await removeDraftRecord(id);
      if (draftId === id) setDraftId(undefined);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to delete this draft. Please retry.');
    }
  };

  const updateEdu = (idx: number, field: keyof EducationItem, val: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((e, i) => (i === idx ? { ...e, [field]: val } : e)),
    }));
  };

  const updateExp = (
    listKey: 'workExperience' | 'internships',
    idx: number,
    patch: Partial<ExperienceItem>
  ) => {
    setData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const accentHex =
    templateId === 'executive'
      ? 'text-blue-900 border-blue-900'
      : templateId === 'modern'
        ? 'text-indigo-700 border-indigo-600'
        : 'text-slate-900 border-slate-800';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilePlus2 className="w-5 h-5 text-indigo-600" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Resume draft title"
            className="text-sm font-bold text-slate-950 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
          {activeReport && (
            <button
              type="button"
              onClick={handlePrefillFromActive}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8F9FC] hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Pre-fill from Active Resume
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {saveNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {saveNotice}
            </span>
          )}
          {builderError && <span role="alert" className="basis-full text-xs text-rose-700">{builderError}</span>}
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Draft
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            disabled={exportingDocx}
            onClick={handleDownloadDocx}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingDocx ? 'Generating...' : 'Download DOCX'}
          </button>
        </div>
      </div>

      {/* Saved Drafts & Template Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-700 mb-3">
            Select ATS-Friendly Template
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setTemplateId(tpl.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  templateId === tpl.id
                    ? 'border-indigo-600 bg-indigo-50/50'
                    : 'border-slate-200 bg-[#F8F9FC] hover:bg-white'
                }`}
              >
                <p className="text-sm font-semibold text-slate-950">{tpl.name}</p>
                <p className="text-[11px] text-slate-500 mt-1">{tpl.subtitle}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-700 mb-3">Saved Drafts ({drafts.length})</p>
          {drafts.length > 0 ? (
            <div className="space-y-2 max-h-28 overflow-y-auto">
              {drafts.map((dr) => (
                <div key={dr.id} className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleLoadDraft(dr.id)}
                    className="text-left font-medium text-indigo-700 hover:underline truncate cursor-pointer"
                  >
                    {dr.title}
                  </button>
                  <button
                    type="button"
                      onClick={() => void handleDeleteDraft(dr.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete draft"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Save your current resume to reopen or download later.
            </p>
          )}
        </div>
      </div>

      {/* Main Split Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Editor */}
        <div className="xl:col-span-6 space-y-5">
          {/* Personal Details */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-950">Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={data.personalDetails.fullName}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, fullName: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="email"
                placeholder="Email"
                value={data.personalDetails.email}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, email: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Phone"
                value={data.personalDetails.phone}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, phone: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Location (City, State)"
                value={data.personalDetails.location}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, location: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="LinkedIn URL"
                value={data.personalDetails.linkedin}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, linkedin: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="GitHub / Portfolio URL"
                value={data.personalDetails.portfolio}
                onChange={(e) =>
                  setData((p) => ({
                    ...p,
                    personalDetails: { ...p.personalDetails, portfolio: e.target.value },
                  }))
                }
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
          </div>

          {/* Career Objective */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-950">Career Objective / Summary</h3>
            <textarea
              rows={3}
              placeholder="Concise 2-3 sentence summary highlighting your education, core stack, and target role..."
              value={data.careerObjective}
              onChange={(e) => setData((p) => ({ ...p, careerObjective: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          {/* Skills */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-950">Skills (comma-separated)</h3>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Technical Skills</label>
              <input
                type="text"
                placeholder="TypeScript, React, Node.js, Python, SQL"
                value={techInput}
                onChange={(e) => {
                  setTechInput(e.target.value);
                  syncCommaList(e.target.value, 'technical');
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Soft Skills</label>
              <input
                type="text"
                placeholder="Team Collaboration, Technical Writing, Problem Solving"
                value={softInput}
                onChange={(e) => {
                  setSoftInput(e.target.value);
                  syncCommaList(e.target.value, 'soft');
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
          </div>

          {/* Education */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setData((p) => ({
                    ...p,
                    education: [
                      ...p.education,
                      { institution: '', degree: '', field: '', duration: '', gpaOrGrade: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
            </div>
            {data.education.map((edu, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-[#F8F9FC] border border-slate-200 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Institution"
                    value={edu.institution}
                    onChange={(e) => updateEdu(idx, 'institution', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Degree (e.g., B.S.)"
                    value={edu.degree}
                    onChange={(e) => updateEdu(idx, 'degree', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Field of Study"
                    value={edu.field}
                    onChange={(e) => updateEdu(idx, 'field', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Duration (e.g., 2022–2026)"
                    value={edu.duration}
                    onChange={(e) => updateEdu(idx, 'duration', e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    placeholder="GPA / Grade (optional)"
                    value={edu.gpaOrGrade}
                    onChange={(e) => updateEdu(idx, 'gpaOrGrade', e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  {data.education.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setData((p) => ({
                          ...p,
                          education: p.education.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs text-rose-600 px-2 py-1 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Work Experience */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950">Work Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setData((p) => ({
                    ...p,
                    workExperience: [
                      ...p.workExperience,
                      { role: '', company: '', duration: '', location: '', highlights: [''] },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            </div>
            {data.workExperience.map((exp, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-[#F8F9FC] border border-slate-200 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Job Title"
                    value={exp.role}
                    onChange={(e) => updateExp('workExperience', idx, { role: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => updateExp('workExperience', idx, { company: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Duration"
                    value={exp.duration}
                    onChange={(e) => updateExp('workExperience', idx, { duration: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location}
                    onChange={(e) => updateExp('workExperience', idx, { location: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Bullet highlights (one per line)"
                  value={exp.highlights.join('\n')}
                  onChange={(e) =>
                    updateExp('workExperience', idx, {
                      highlights: e.target.value.split('\n'),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      workExperience: p.workExperience.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-xs text-rose-600 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Internships */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950">Internships</h3>
              <button
                type="button"
                onClick={() =>
                  setData((p) => ({
                    ...p,
                    internships: [
                      ...p.internships,
                      { role: '', company: '', duration: '', location: '', highlights: [''] },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Internship
              </button>
            </div>
            {data.internships.map((exp, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-[#F8F9FC] border border-slate-200 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Internship Role"
                    value={exp.role}
                    onChange={(e) => updateExp('internships', idx, { role: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Organization"
                    value={exp.company}
                    onChange={(e) => updateExp('internships', idx, { company: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Duration"
                    value={exp.duration}
                    onChange={(e) => updateExp('internships', idx, { duration: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location}
                    onChange={(e) => updateExp('internships', idx, { location: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Bullet highlights (one per line)"
                  value={exp.highlights.join('\n')}
                  onChange={(e) =>
                    updateExp('internships', idx, {
                      highlights: e.target.value.split('\n'),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      internships: p.internships.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-xs text-rose-600 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Projects */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950">Projects</h3>
              <button
                type="button"
                onClick={() =>
                  setData((p) => ({
                    ...p,
                    projects: [
                      ...p.projects,
                      { name: '', technologies: [], duration: '', highlights: [''] },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>
            {data.projects.map((proj, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-[#F8F9FC] border border-slate-200 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Project Name"
                    value={proj.name}
                    onChange={(e) => updateProject(idx, { name: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Technologies (comma-separated)"
                    value={proj.technologies.join(', ')}
                    onChange={(e) =>
                      updateProject(idx, {
                        technologies: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Project highlights (one per line)"
                  value={proj.highlights.join('\n')}
                  onChange={(e) =>
                    updateProject(idx, { highlights: e.target.value.split('\n') })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      projects: p.projects.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-xs text-rose-600 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Certifications, Achievements, Leadership, Publications, Languages */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-950">
              Certifications, Achievements &amp; Additional Experience
            </h3>
            <textarea
              rows={2}
              placeholder="Certifications (one per line)"
              value={certInput}
              onChange={(e) => {
                setCertInput(e.target.value);
                syncLineList(e.target.value, 'certifications');
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Achievements (one per line)"
              value={achInput}
              onChange={(e) => {
                setAchInput(e.target.value);
                syncLineList(e.target.value, 'achievements');
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Activities (one per line)"
              value={activityInput}
              onChange={(e) => {
                setActivityInput(e.target.value);
                syncLineList(e.target.value, 'activities');
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={3}
              placeholder="Positions of responsibility (one per line: role | organization | dates | description; separate multiple description points with semicolons)"
              value={positionsInput}
              onChange={(e) => { setPositionsInput(e.target.value); syncPositions(e.target.value); }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Publications or presentations (one per line)"
              value={publicationInput}
              onChange={(e) => {
                setPublicationInput(e.target.value);
                setData((prev) => ({ ...prev, publications: e.target.value.split('\n').map((item) => item.trim()).filter(Boolean) }));
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Languages (one per line, e.g. English — Fluent)"
              value={langInput}
              onChange={(e) => {
                setLangInput(e.target.value);
                syncLineList(e.target.value, 'languages');
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
          </div>
        </div>

        {/* Live Resume Preview */}
        <div className="xl:col-span-6 sticky top-20">
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm min-h-[760px]">
            <div className="mb-4 pb-4 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-950">
                {data.personalDetails.fullName || 'Your Name'}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {[
                  data.personalDetails.email,
                  data.personalDetails.phone,
                  data.personalDetails.location,
                  data.personalDetails.linkedin,
                  data.personalDetails.portfolio,
                ]
                  .filter(Boolean)
                  .join('  |  ') || 'email@example.com  |  City, State  |  linkedin.com/in/you'}
              </p>
            </div>

            {data.careerObjective && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Professional Summary
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{data.careerObjective}</p>
              </div>
            )}

            {(data.skills.technical.length > 0 || data.skills.soft.length > 0) && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Skills
                </h3>
                {data.skills.technical.length > 0 && (
                  <p className="text-xs text-slate-700 mb-1">
                    <strong>Technical:</strong> {data.skills.technical.join(', ')}
                  </p>
                )}
                {data.skills.soft.length > 0 && (
                  <p className="text-xs text-slate-700">
                    <strong>Soft Skills:</strong> {data.skills.soft.join(', ')}
                  </p>
                )}
              </div>
            )}

            {data.workExperience.length > 0 && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Work Experience
                </h3>
                <div className="space-y-3">
                  {data.workExperience.map((exp, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between text-xs font-semibold text-slate-900">
                        <span>
                          {exp.role || 'Role'} — {exp.company || 'Company'}
                        </span>
                        <span className="text-slate-500 font-normal">{exp.duration}</span>
                      </div>
                      <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
                        {exp.highlights.filter(Boolean).map((h, i) => (
                          <li key={i}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.internships.length > 0 && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Internships
                </h3>
                <div className="space-y-3">
                  {data.internships.map((exp, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between text-xs font-semibold text-slate-900">
                        <span>
                          {exp.role || 'Intern'} — {exp.company || 'Organization'}
                        </span>
                        <span className="text-slate-500 font-normal">{exp.duration}</span>
                      </div>
                      <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
                        {exp.highlights.filter(Boolean).map((h, i) => (
                          <li key={i}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.projects.length > 0 && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Projects
                </h3>
                <div className="space-y-2.5">
                  {data.projects.map((proj, idx) => (
                    <div key={idx}>
                      <p className="text-xs font-semibold text-slate-900">
                        {proj.name || 'Project Name'}
                        {proj.technologies.length > 0 && (
                          <span className="font-normal text-slate-500">
                            {' '}
                            ({proj.technologies.join(', ')})
                          </span>
                        )}
                      </p>
                      <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
                        {proj.highlights.filter(Boolean).map((h, i) => (
                          <li key={i}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.education.some((e) => e.institution || e.degree) && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Education
                </h3>
                <div className="space-y-2">
                  {data.education
                    .filter((e) => e.institution || e.degree)
                    .map((edu, idx) => (
                      <div key={idx} className="flex justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-900">
                            {edu.degree}
                            {edu.field ? ` in ${edu.field}` : ''}
                          </span>
                          <span className="text-slate-600"> — {edu.institution}</span>
                          {edu.gpaOrGrade && (
                            <span className="text-slate-500"> · {edu.gpaOrGrade}</span>
                          )}
                        </div>
                        <span className="text-slate-500">{edu.duration}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {data.certifications.length > 0 && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Certifications
                </h3>
                <ul className="space-y-0.5 text-xs text-slate-700">
                  {data.certifications.map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
              </div>
            )}

            {data.achievements.length > 0 && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Achievements
                </h3>
                <ul className="space-y-0.5 text-xs text-slate-700">
                  {data.achievements.map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                </ul>
              </div>
            )}

            {!!data.activities?.length && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Activities
                </h3>
                <ul className="space-y-0.5 text-xs text-slate-700">
                  {data.activities.map((item, i) => <li key={i}>• {item}</li>)}
                </ul>
              </div>
            )}

            {!!data.positionsOfResponsibility?.length && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>Positions of Responsibility</h3>
                {data.positionsOfResponsibility.map((position, i) => <div key={i} className="mb-2 text-xs text-slate-700"><p className="font-semibold">{position.role}{position.company ? ` — ${position.company}` : ''}{position.duration ? ` · ${position.duration}` : ''}</p>{position.highlights.map((point, pi) => <p key={pi}>• {point}</p>)}</div>)}
              </div>
            )}

            {!!data.publications?.length && (
              <div className="mb-4">
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>Publications &amp; Presentations</h3>
                <ul className="space-y-0.5 text-xs text-slate-700">{data.publications.map((item, i) => <li key={i}>• {item}</li>)}</ul>
              </div>
            )}

            {data.languages.length > 0 && (
              <div>
                <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentHex}`}>
                  Languages
                </h3>
                <p className="text-xs text-slate-700">{data.languages.join(', ')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
