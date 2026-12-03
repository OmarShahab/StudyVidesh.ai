import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  ListChecks,
  Sliders,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS, DEFAULT_ABOUT_ME_TEMPLATE } from '../data/defaultAgents';
import {
  AgentChat,
  AgentId,
  ApplicationDocument,
  ResearchPathway,
  ShortlistedProgram,
  TimelineTask,
  UserProfileDoc,
  WorkspaceTab,
} from '../types/admissions';

interface OverviewViewProps {
  profile: UserProfileDoc | null;
  shortlist: ShortlistedProgram[];
  pathways: ResearchPathway[];
  tasks: TimelineTask[];
  documents: ApplicationDocument[];
  chats: AgentChat[];
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenAgent: (agentId: AgentId) => void;
}

export function OverviewView({
  profile,
  shortlist,
  pathways,
  tasks,
  documents,
  chats,
  onNavigate,
  onOpenAgent,
}: OverviewViewProps) {
  const isProfileCustomized =
    Boolean(profile?.aboutMePrompt) &&
    profile?.aboutMePrompt.trim() !== DEFAULT_ABOUT_ME_TEMPLATE.trim();

  const completedTasks = tasks.filter((t) => t.completed).length;
  const avgChance =
    shortlist.length > 0
      ? Math.round(shortlist.reduce((acc, p) => acc + p.chancesScore, 0) / shortlist.length)
      : null;

  const upcomingTasks = tasks.filter((t) => !t.completed).slice(0, 4);
  const topPrograms = shortlist.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Header & Context Readiness */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Admissions Command Center
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {profile?.displayName || 'Applicant'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every agent reads your strictly grounded About Me prompt and Preferences prompt before scoring chances, finding funded research, or drafting essays.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('context')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Sliders className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{isProfileCustomized ? 'Edit System Prompts' : 'Setup About Me & Preferences'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAgent('shortlister')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Bot className="w-4 h-4" />
            <span>Run Shortlister Agent</span>
          </button>
        </div>
      </div>

      {/* Onboarding Banner if default prompts untouched */}
      {!isProfileCustomized && (
        <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
              Start by filling in your "About Me" & "Preferences" System Prompts
            </h2>
            <p className="text-xs text-amber-800 dark:text-amber-300/90 max-w-2xl leading-relaxed">
              Your agents use strictly what you enter about your degree, GPA, projects, test scores, countries, and budget—no outside assumptions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('context')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-700 hover:bg-amber-800 text-white transition-colors min-h-[44px] shrink-0 whitespace-nowrap"
          >
            <span>Open Prompts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('shortlist')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Shortlisted Courses</span>
            <GraduationCap className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {shortlist.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {pathways.length} research pathways saved
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('shortlist')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Mean Admission Chance</span>
            <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {avgChance !== null ? `${avgChance}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {avgChance !== null ? 'Across saved shortlist' : 'Shortlist or evaluate a course'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('timeline')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Application Timeline</span>
            <ListChecks className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {completedTasks}/{tasks.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Milestones completed
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Essay & SOP Vault</span>
            <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {documents.length}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {chats.length} saved agent chats
          </p>
        </button>
      </div>

      {/* 6 Specialized Agents Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Your 6 Gemini Admissions Agents
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any agent to chat, customize its system prompt, or run structured generators.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AGENT_ORDER.map((agentId, index) => {
            const agent = AGENTS[agentId];
            const agentChatCount = chats.filter((c) => c.agentId === agentId).length;
            const hasCustomPrompt = Boolean(profile?.agentSystemPrompts?.[agentId]?.trim());
            return (
              <div
                key={agentId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">0{index + 1}</span>
                    <span>
                      {agentChatCount} {agentChatCount === 1 ? 'chat' : 'chats'}
                      {hasCustomPrompt ? ' · Custom prompt' : ''}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {agent.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {agent.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAgent(agentId)}
                  className="inline-flex items-center justify-between w-full px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 bg-slate-50 dark:bg-slate-950 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors min-h-[44px]"
                >
                  <span>Open {agent.shortLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Column Summary: Top Shortlist + Upcoming Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top Shortlisted Programs
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('shortlist')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline min-h-[36px]"
            >
              View all
            </button>
          </div>
          {topPrograms.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No courses shortlisted yet. Let the Shortlister or Evaluator score programs for you.
              </p>
              <button
                type="button"
                onClick={() => onOpenAgent('shortlister')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[44px]"
              >
                Generate Shortlist
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topPrograms.map((p) => (
                <div key={p.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {p.courseName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {p.university} · {p.country} · {p.status}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {p.chancesScore}%
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.chancesTier}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Next Application Milestones
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('timeline')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline min-h-[36px]"
            >
              Manage timeline
            </button>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your timeline is clear. Use the Roadmap Coach to generate step-by-step deadlines and profile-building tasks.
              </p>
              <button
                type="button"
                onClick={() => onOpenAgent('roadmap')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[44px]"
              >
                Build My Roadmap
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingTasks.map((t) => (
                <div key={t.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-slate-300 dark:text-slate-600 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {t.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t.category} · {t.programName} · Due {t.dueDate}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
