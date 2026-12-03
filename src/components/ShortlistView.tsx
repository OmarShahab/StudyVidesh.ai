import { useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AGENTS } from '../data/defaultAgents';
import { runShortlistGenerator } from '../lib/agentApi';
import {
  addShortlistProgram,
  addTimelineTask,
  deleteResearchPathway,
  deleteShortlistProgram,
  togglePathwaySaved,
  updateShortlistStatus,
} from '../lib/firestoreService';
import {
  ChancesTier,
  ProgramStatus,
  ResearchPathway,
  ShortlistedProgram,
  UserProfileDoc,
} from '../types/admissions';

interface ShortlistViewProps {
  userId: string;
  profile: UserProfileDoc | null;
  shortlist: ShortlistedProgram[];
  pathways: ResearchPathway[];
  onDraftForProgram: (programName: string, university: string) => void;
}

const STATUS_OPTIONS: ProgramStatus[] = [
  'Researching',
  'Shortlisted',
  'In Progress',
  'Submitted',
  'Admitted',
  'Rejected',
];

export function ShortlistView({
  userId,
  profile,
  shortlist,
  pathways,
  onDraftForProgram,
}: ShortlistViewProps) {
  const [subTab, setSubTab] = useState<'programs' | 'pathways'>('programs');
  const [tierFilter, setTierFilter] = useState<'All' | ChancesTier>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [evalQuery, setEvalQuery] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [generatingShortlist, setGeneratingShortlist] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);

  const countries = useMemo(() => {
    const set = new Set(shortlist.map((p) => p.country).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [shortlist]);

  const filteredPrograms = useMemo(() => {
    return shortlist.filter((p) => {
      if (tierFilter !== 'All' && p.chancesTier !== tierFilter) return false;
      if (countryFilter !== 'All' && p.country !== countryFilter) return false;
      return true;
    });
  }, [shortlist, tierFilter, countryFilter]);

  const handleEvaluateSpecific = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalQuery.trim()) return;
    setEvaluating(true);
    setActionError(null);
    setActionInfo(null);
    try {
      const prompt =
        profile?.agentSystemPrompts?.evaluator || AGENTS.evaluator.defaultSystemPrompt;
      const items = await runShortlistGenerator({
        mode: 'evaluate',
        query: evalQuery.trim(),
        agentSystemPrompt: prompt,
        aboutMePrompt: profile?.aboutMePrompt || '',
        preferencesPrompt: profile?.preferencesPrompt || '',
      });
      for (const item of items) {
        await addShortlistProgram(userId, {
          ...item,
          status: 'Shortlisted',
          sourceAgent: 'evaluator',
        });
      }
      setEvalQuery('');
      setActionInfo(`Evaluated and saved ${items.length} program(s) to your shortlist.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleGenerateShortlist = async () => {
    setGeneratingShortlist(true);
    setActionError(null);
    setActionInfo(null);
    try {
      const prompt =
        profile?.agentSystemPrompts?.shortlister || AGENTS.shortlister.defaultSystemPrompt;
      const items = await runShortlistGenerator({
        mode: 'shortlist',
        query: '',
        agentSystemPrompt: prompt,
        aboutMePrompt: profile?.aboutMePrompt || '',
        preferencesPrompt: profile?.preferencesPrompt || '',
      });
      for (const item of items) {
        await addShortlistProgram(userId, {
          ...item,
          status: 'Shortlisted',
          sourceAgent: 'shortlister',
        });
      }
      setActionInfo(`Generated and saved ${items.length} matched programs.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Shortlist generation failed.');
    } finally {
      setGeneratingShortlist(false);
    }
  };

  const handlePushStepsToTasks = async (program: ShortlistedProgram) => {
    setActionInfo(null);
    for (const step of program.nextSteps.slice(0, 5)) {
      await addTimelineTask(userId, {
        title: step,
        category: 'Applications',
        programName: `${program.courseName} — ${program.university}`,
        dueDate: program.deadline || 'TBD',
        priority: 'High',
        completed: false,
        notes: `Generated from shortlist next steps for ${program.university}.`,
      });
    }
    setActionInfo(`Added ${Math.min(5, program.nextSteps.length)} tasks to your Timeline.`);
  };

  const tierTextColor = (tier: ChancesTier) => {
    if (tier === 'Safe') return 'text-emerald-700 dark:text-emerald-400';
    if (tier === 'Target') return 'text-amber-700 dark:text-amber-400';
    return 'text-red-700 dark:text-red-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Program Intelligence & Fit
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Shortlist, Chances & Funded Pathways
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every shortlisted or evaluated program stores your admission odds, price, 2-line fit rationale, alumni career trajectories, and immediate next steps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('programs')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
                subTab === 'programs'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Programs ({shortlist.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('pathways')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
                subTab === 'pathways'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Research & Adjacent ({pathways.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleGenerateShortlist}
            disabled={generatingShortlist}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px] whitespace-nowrap"
          >
            {generatingShortlist ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generatingShortlist ? 'Shortlisting...' : 'Auto-Shortlist 5 Programs'}</span>
          </button>
        </div>
      </div>

      {/* Direct Course / Uni Evaluator Bar */}
      <form
        onSubmit={handleEvaluateSpecific}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={evalQuery}
            onChange={(e) => setEvalQuery(e.target.value)}
            placeholder="Check a specific course or university (e.g., MSc Informatics at TU Munich or MSc AI at Trinity Dublin)..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
          />
        </div>
        <button
          type="submit"
          disabled={evaluating || !evalQuery.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors min-h-[44px] whitespace-nowrap"
        >
          {evaluating && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{evaluating ? 'Calculating Odds...' : 'Evaluate Chances'}</span>
        </button>
      </form>

      {actionError && (
        <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {actionError}
        </div>
      )}
      {actionInfo && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">
          {actionInfo}
        </div>
      )}

      {subTab === 'programs' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['All', 'Safe', 'Target', 'Reach'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[36px] ${
                    tierFilter === tier
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            {countries.length > 2 && (
              <div className="flex items-center gap-2 overflow-x-auto">
                {countries.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCountryFilter(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap min-h-[36px] ${
                      countryFilter === c
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredPrograms.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No shortlisted programs yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Click "Auto-Shortlist 5 Programs" above or enter any specific European university and course name to calculate your chances.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPrograms.map((p) => {
                const isExpanded = expandedId === p.id;
                return (
                  <article
                    key={p.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span>{p.country}</span>
                          <span aria-hidden="true">·</span>
                          <span>Deadline: {p.deadline}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">Source: {p.sourceAgent}</span>
                        </div>
                        <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {p.courseName}
                        </h2>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {p.university}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="text-left sm:text-right">
                          <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {p.chancesScore}%
                          </div>
                          <div className={`text-xs font-semibold ${tierTextColor(p.chancesTier)}`}>
                            {p.chancesTier} Match
                          </div>
                        </div>

                        <select
                          aria-label="Application status"
                          value={p.status}
                          onChange={(e) =>
                            updateShortlistStatus(userId, p.id, e.target.value as ProgramStatus)
                          }
                          className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 min-h-[38px]"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Price, 2-Line Why Good, Alumni Line */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Why It Fits You
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          1. {p.whyGoodLine1}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          2. {p.whyGoodLine2}
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            Price & Living Estimate
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {p.tuitionAndCost}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            Alumni Outcomes & Career Paths
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {p.alumniAndCareers}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : p.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline min-h-[40px]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>Hide Rationale & Next Steps</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>Show Chances Rationale & Next Steps ({p.nextSteps.length})</span>
                          </>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePushStepsToTasks(p)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors min-h-[38px]"
                        >
                          Add Steps to Timeline
                        </button>
                        <button
                          type="button"
                          onClick={() => onDraftForProgram(p.courseName, p.university)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors min-h-[38px]"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          <span>Draft SOP / Essay</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete shortlisted program"
                          onClick={() => deleteShortlistProgram(userId, p.id)}
                          className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                            Admission Chances Rationale
                          </div>
                          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {p.chancesRationale}
                          </p>
                        </div>
                        {p.nextSteps.length > 0 && (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                              Immediate Next Steps
                            </div>
                            <ol className="list-decimal pl-5 space-y-1 text-slate-600 dark:text-slate-400">
                              {p.nextSteps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {pathways.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No adjacent fields or funded research programs saved yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Open the "Research & Fields" agent in AI Agents and run "Discover & Save Pathways" to surface stipend-backed European tracks.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pathways.map((pw) => (
                <article
                  key={pw.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{pw.pathwayType}</span>
                      <span>{pw.institutionOrRegion}</span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {pw.title}
                    </h2>
                    <div className="text-xs space-y-2">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          Stipend & Funding:{' '}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {pw.stipendAndFunding}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          Exposure & Fit:{' '}
                        </span>
                        {pw.exposureAndFit}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          How to Qualify:{' '}
                        </span>
                        {pw.howToQualify}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => togglePathwaySaved(userId, pw.id, !pw.saved)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium min-h-[38px] px-3 py-1.5 rounded-lg border transition-colors ${
                        pw.saved
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{pw.saved ? 'Bookmarked' : 'Bookmark'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete pathway"
                      onClick={() => deleteResearchPathway(userId, pw.id)}
                      className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
