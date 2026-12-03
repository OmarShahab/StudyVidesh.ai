import { useEffect, useState } from 'react';
import { Check, RefreshCw, Save } from 'lucide-react';
import {
  DEFAULT_PREFERENCES_STRUCTURED,
  DEFAULT_PROFILE_STRUCTURED,
} from '../data/defaultAgents';
import {
  saveAboutMeContext,
  savePreferencesContext,
} from '../lib/firestoreService';
import {
  PreferencesStructured,
  ProfileStructured,
  UserProfileDoc,
} from '../types/admissions';

interface ContextViewProps {
  userId: string;
  profile: UserProfileDoc | null;
}

const COUNTRY_OPTIONS = [
  'Germany',
  'Italy',
  'France',
  'Ireland',
  'United Kingdom',
  'Netherlands',
  'Switzerland',
  'Sweden',
  'Denmark',
  'Belgium',
  'Spain',
  'Austria',
];

const SCHOLARSHIP_OPTIONS = [
  'DAAD',
  'Erasmus Mundus',
  'Eiffel Excellence',
  'DSU / MAECI Italy',
  'Chevening',
  'GREAT Scholarships',
  'Govt of Ireland IES',
  'ETH / EPFL Excellence',
  'Deutschlandstipendium',
];

export function ContextView({ userId, profile }: ContextViewProps) {
  const [activeSection, setActiveSection] = useState<'about' | 'preferences'>('about');

  const [aboutPrompt, setAboutPrompt] = useState('');
  const [profileFields, setProfileFields] = useState<ProfileStructured>(
    DEFAULT_PROFILE_STRUCTURED
  );
  const [savingAbout, setSavingAbout] = useState(false);
  const [savedAboutMsg, setSavedAboutMsg] = useState(false);

  const [prefPrompt, setPrefPrompt] = useState('');
  const [prefFields, setPrefFields] = useState<PreferencesStructured>(
    DEFAULT_PREFERENCES_STRUCTURED
  );
  const [customCountryInput, setCustomCountryInput] = useState('');
  const [savingPref, setSavingPref] = useState(false);
  const [savedPrefMsg, setSavedPrefMsg] = useState(false);

  useEffect(() => {
    if (profile) {
      setAboutPrompt(profile.aboutMePrompt || '');
      setProfileFields({
        ...DEFAULT_PROFILE_STRUCTURED,
        ...(profile.profileStructured || {}),
      });
      setPrefPrompt(profile.preferencesPrompt || '');
      setPrefFields({
        ...DEFAULT_PREFERENCES_STRUCTURED,
        ...(profile.preferencesStructured || {}),
      });
    }
  }, [profile]);

  const syncAboutFieldsToPrompt = () => {
    const compiled = `Strictly use ONLY the following verified facts about my academic and personal background. Never assume or invent unstated qualifications.

- Current / Completed Degree: ${profileFields.currentDegree || 'Not specified'}
- Institution: ${profileFields.institution || 'Not specified'}
- GPA / Percentage: ${profileFields.gpaOrPercentage || 'Not specified'}
- Graduation Year: ${profileFields.gradYear || 'Not specified'}
- Language Proficiency Tests (IELTS/TOEFL/etc.): ${profileFields.languageTests || 'Not yet taken'}
- GRE / GMAT / TestAS: ${profileFields.greOrGmat || 'Not yet taken'}
- Work Experience & Internships: ${profileFields.workAndInternships || 'None listed'}
- Research, Thesis & Projects: ${profileFields.researchAndProjects || 'None listed'}
- Languages Spoken: ${profileFields.spokenLanguages || 'English'}
- Awards, Certifications & Extracurriculars: ${profileFields.achievements || 'None listed'}`;
    setAboutPrompt(compiled);
  };

  const syncPrefFieldsToPrompt = () => {
    const compiled = `Apply these applicant preferences, constraints, and goals across every recommendation:

- Target Countries: ${prefFields.targetCountries.join(', ') || 'Europe'}
- Preferred Fields & Specializations: ${prefFields.targetFields || 'Open to matching recommendations'}
- Target Intake: ${prefFields.intakeTerm || 'Autumn 2027'}
- Annual Tuition Budget: ${prefFields.tuitionBudgetEur || 'Low-tuition or scholarship'}
- Monthly Living Budget: ${prefFields.livingBudgetMonthlyEur || '1,000 EUR/month'}
- Target Scholarships: ${prefFields.targetScholarships.join(', ') || 'Merit & government scholarships'}
- Preferred Instruction Language: ${prefFields.instructionLanguage || 'English'}
- Post-Masters Career Goal: ${prefFields.careerGoal || 'High-impact industry or funded research roles'}`;
    setPrefPrompt(compiled);
  };

  const handleSaveAbout = async () => {
    setSavingAbout(true);
    setSavedAboutMsg(false);
    try {
      await saveAboutMeContext(userId, aboutPrompt, profileFields);
      setSavedAboutMsg(true);
      setTimeout(() => setSavedAboutMsg(false), 3000);
    } finally {
      setSavingAbout(false);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPref(true);
    setSavedPrefMsg(false);
    try {
      await savePreferencesContext(userId, prefPrompt, prefFields);
      setSavedPrefMsg(true);
      setTimeout(() => setSavedPrefMsg(false), 3000);
    } finally {
      setSavingPref(false);
    }
  };

  const toggleCountry = (country: string) => {
    setPrefFields((prev) => {
      const exists = prev.targetCountries.includes(country);
      return {
        ...prev,
        targetCountries: exists
          ? prev.targetCountries.filter((c) => c !== country)
          : [...prev.targetCountries, country],
      };
    });
  };

  const handleAddCustomCountry = () => {
    const trimmed = customCountryInput.trim();
    if (!trimmed) return;
    setPrefFields((prev) => {
      if (prev.targetCountries.map((c) => c.toLowerCase()).includes(trimmed.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        targetCountries: [...prev.targetCountries, trimmed],
      };
    });
    setCustomCountryInput('');
  };

  const toggleScholarship = (sch: string) => {
    setPrefFields((prev) => {
      const exists = prev.targetScholarships.includes(sch);
      return {
        ...prev,
        targetScholarships: exists
          ? prev.targetScholarships.filter((s) => s !== sch)
          : [...prev.targetScholarships, sch],
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Global Agent Memory
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            System Prompts: About Me & Preferences
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every Gemini agent receives these two system prompts automatically. No external profile guessing is allowed—only what you provide here.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveSection('about')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
              activeSection === 'about'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            01. About Me Prompt
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('preferences')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
              activeSection === 'preferences'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            02. Preferences Prompt
          </button>
        </div>
      </div>

      {activeSection === 'about' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Structured Academic & Experience Builder
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fill in your facts, then click Sync to update your About Me system prompt.
                </p>
              </div>
              <button
                type="button"
                onClick={syncAboutFieldsToPrompt}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors whitespace-nowrap min-h-[40px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync to Prompt</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Degree & Major
                </span>
                <input
                  type="text"
                  value={profileFields.currentDegree}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, currentDegree: e.target.value }))
                  }
                  placeholder="e.g., B.Tech Computer Science"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  University / Institution
                </span>
                <input
                  type="text"
                  value={profileFields.institution}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, institution: e.target.value }))
                  }
                  placeholder="e.g., Delhi Technological University"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  GPA / Percentage
                </span>
                <input
                  type="text"
                  value={profileFields.gpaOrPercentage}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, gpaOrPercentage: e.target.value }))
                  }
                  placeholder="e.g., 8.6 / 10 (First Class)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Graduation Year
                </span>
                <input
                  type="text"
                  value={profileFields.gradYear}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, gradYear: e.target.value }))
                  }
                  placeholder="e.g., 2026"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  IELTS / TOEFL / Language Tests
                </span>
                <input
                  type="text"
                  value={profileFields.languageTests}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, languageTests: e.target.value }))
                  }
                  placeholder="e.g., IELTS 7.5 (S:7, W:7)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  GRE / GMAT / TestAS
                </span>
                <input
                  type="text"
                  value={profileFields.greOrGmat}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, greOrGmat: e.target.value }))
                  }
                  placeholder="e.g., GRE 321 (Q166, V155)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Work Experience & Internships
              </span>
              <textarea
                rows={2}
                value={profileFields.workAndInternships}
                onChange={(e) =>
                  setProfileFields((p) => ({ ...p, workAndInternships: e.target.value }))
                }
                placeholder="List roles, duration, and actual responsibilities..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Research, Thesis, Projects & Relevant Coursework
              </span>
              <textarea
                rows={3}
                value={profileFields.researchAndProjects}
                onChange={(e) =>
                  setProfileFields((p) => ({ ...p, researchAndProjects: e.target.value }))
                }
                placeholder="Key undergrad projects, coursework credits (e.g., math/CS credits), papers..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Spoken Languages
                </span>
                <input
                  type="text"
                  value={profileFields.spokenLanguages}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, spokenLanguages: e.target.value }))
                  }
                  placeholder="e.g., English (C1), German (A2)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Awards & Extracurriculars
                </span>
                <input
                  type="text"
                  value={profileFields.achievements}
                  onChange={(e) =>
                    setProfileFields((p) => ({ ...p, achievements: e.target.value }))
                  }
                  placeholder="e.g., Hackathon winner, Dean's list"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  System Prompt 1: About Me (Injected Into All Agents)
                </h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {aboutPrompt.length} chars
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You can edit this directly in freeform prose or sync from the structured fields on the left. Agents are strictly prohibited from assuming facts not written here.
              </p>
              <textarea
                value={aboutPrompt}
                onChange={(e) => setAboutPrompt(e.target.value)}
                rows={18}
                className="flex-1 w-full px-3.5 py-3 text-sm font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {savedAboutMsg ? (
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved to your cloud profile
                  </span>
                ) : (
                  <span className="text-slate-400">Auto-loaded on mobile & desktop</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveAbout}
                disabled={savingAbout}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
              >
                <Save className="w-4 h-4" />
                <span>{savingAbout ? 'Saving...' : 'Save About Me Prompt'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Target Countries, Budget & Scholarships
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select your targets, then click Sync to update your Preferences prompt.
                </p>
              </div>
              <button
                type="button"
                onClick={syncPrefFieldsToPrompt}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors whitespace-nowrap min-h-[40px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync to Prompt</span>
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                  Target Countries
                </span>
                <span className="text-[11px] text-slate-400">Select preset or add any country</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {COUNTRY_OPTIONS.map((country) => {
                  const selected = prefFields.targetCountries.includes(country);
                  return (
                    <button
                      key={country}
                      type="button"
                      onClick={() => toggleCountry(country)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors min-h-[38px] ${
                        selected
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      {country}
                    </button>
                  );
                })}
              </div>

              {/* Custom country input */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={customCountryInput}
                  onChange={(e) => setCustomCountryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomCountry();
                    }
                  }}
                  placeholder="Add custom country (e.g. USA, Canada, Australia)..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[40px] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={handleAddCustomCountry}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px] shrink-0"
                >
                  Add Country
                </button>
              </div>

              {/* Active target countries badges */}
              {prefFields.targetCountries.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Active targets:</span>
                  {prefFields.targetCountries.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-md"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => toggleCountry(c)}
                        className="hover:text-red-600 dark:hover:text-red-400 font-bold px-0.5"
                        aria-label={`Remove ${c}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Scholarships Aimed For
              </span>
              <div className="flex flex-wrap gap-2">
                {SCHOLARSHIP_OPTIONS.map((sch) => {
                  const selected = prefFields.targetScholarships.includes(sch);
                  return (
                    <button
                      key={sch}
                      type="button"
                      onClick={() => toggleScholarship(sch)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors min-h-[38px] ${
                        selected
                          ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      {sch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Preferred Fields / Courses
                </span>
                <input
                  type="text"
                  value={prefFields.targetFields}
                  onChange={(e) =>
                    setPrefFields((p) => ({ ...p, targetFields: e.target.value }))
                  }
                  placeholder="e.g., AI, Data Science, FinTech"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target Intake Term
                </span>
                <input
                  type="text"
                  value={prefFields.intakeTerm}
                  onChange={(e) =>
                    setPrefFields((p) => ({ ...p, intakeTerm: e.target.value }))
                  }
                  placeholder="e.g., Autumn 2027"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Annual Tuition Budget
                </span>
                <input
                  type="text"
                  value={prefFields.tuitionBudgetEur}
                  onChange={(e) =>
                    setPrefFields((p) => ({ ...p, tuitionBudgetEur: e.target.value }))
                  }
                  placeholder="e.g., Max 10,000 EUR/year"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Monthly Living Budget
                </span>
                <input
                  type="text"
                  value={prefFields.livingBudgetMonthlyEur}
                  onChange={(e) =>
                    setPrefFields((p) => ({ ...p, livingBudgetMonthlyEur: e.target.value }))
                  }
                  placeholder="e.g., 1,000 EUR/month"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Career Goals & Desired Outcomes
              </span>
              <textarea
                rows={2}
                value={prefFields.careerGoal}
                onChange={(e) =>
                  setPrefFields((p) => ({ ...p, careerGoal: e.target.value }))
                }
                placeholder="e.g., High-paying ML engineering or quant roles in Munich/London/Dublin, or funded PhD track..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  System Prompt 2: My Preferences (Injected Into All Agents)
                </h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {prefPrompt.length} chars
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize exact constraints, scholarships, visa preferences, or dealbreakers here.
              </p>
              <textarea
                value={prefPrompt}
                onChange={(e) => setPrefPrompt(e.target.value)}
                rows={18}
                className="flex-1 w-full px-3.5 py-3 text-sm font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {savedPrefMsg ? (
                  <span className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Preferences saved
                  </span>
                ) : (
                  <span className="text-slate-400">Shared across all 6 Gemini agents</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={savingPref}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
              >
                <Save className="w-4 h-4" />
                <span>{savingPref ? 'Saving...' : 'Save Preferences Prompt'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
