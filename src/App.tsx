import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Bot,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  Sliders,
  Sun,
} from 'lucide-react';
import { AgentsWorkspaceView } from './components/AgentsWorkspaceView';
import { AuthGate } from './components/AuthGate';
import { ContextView } from './components/ContextView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { ShortlistView } from './components/ShortlistView';
import { StudioView } from './components/StudioView';
import { TimelineView } from './components/TimelineView';
import { auth, signOutUser } from './lib/firebase';
import {
  ensureUserProfile,
  subscribeAgentChats,
  subscribeDocuments,
  subscribePathways,
  subscribeShortlist,
  subscribeTasks,
  subscribeUserProfile,
} from './lib/firestoreService';
import {
  AgentChat,
  AgentId,
  ApplicationDocument,
  ResearchPathway,
  ShortlistedProgram,
  TimelineTask,
  UserProfileDoc,
  WorkspaceTab,
} from './types/admissions';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'context', label: 'System Prompts', mobileLabel: 'Prompts', icon: Sliders },
  { id: 'agents', label: 'AI Agents', mobileLabel: 'Agents', icon: Bot },
  { id: 'shortlist', label: 'Shortlist & Chances', mobileLabel: 'Shortlist', icon: GraduationCap },
  { id: 'timeline', label: 'Timeline & Tasks', mobileLabel: 'Timeline', icon: ListChecks },
  { id: 'studio', label: 'Essays, SOP & LOR', mobileLabel: 'Studio', icon: FileText },
];

function WorkspaceShell() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [activeAgentId, setActiveAgentId] = useState<AgentId>('shortlister');
  const [darkMode, setDarkMode] = useState(false);

  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [shortlist, setShortlist] = useState<ShortlistedProgram[]>([]);
  const [pathways, setPathways] = useState<ResearchPathway[]>([]);
  const [tasks, setTasks] = useState<TimelineTask[]>([]);
  const [documents, setDocuments] = useState<ApplicationDocument[]>([]);
  const [chats, setChats] = useState<AgentChat[]>([]);

  const [studioPrefill, setStudioPrefill] = useState<{
    program: string;
    university: string;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        try {
          await ensureUserProfile(u);
        } catch (err) {
          console.error('Failed to ensure user profile:', err);
        }
      }
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setShortlist([]);
      setPathways([]);
      setTasks([]);
      setDocuments([]);
      setChats([]);
      return;
    }

    const uid = user.uid;
    const unsubProfile = subscribeUserProfile(uid, setProfile);
    const unsubShortlist = subscribeShortlist(uid, setShortlist);
    const unsubPathways = subscribePathways(uid, setPathways);
    const unsubTasks = subscribeTasks(uid, setTasks);
    const unsubDocs = subscribeDocuments(uid, setDocuments);
    const unsubChats = subscribeAgentChats(uid, setChats);

    return () => {
      unsubProfile();
      unsubShortlist();
      unsubPathways();
      unsubTasks();
      unsubDocs();
      unsubChats();
    };
  }, [authReady, user]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const handleOpenAgent = (agentId: AgentId) => {
    setActiveAgentId(agentId);
    setActiveTab('agents');
  };

  const handleDraftForProgram = (program: string, university: string) => {
    setStudioPrefill({ program, university });
    setActiveTab('studio');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            studyvidesh.ai
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors min-h-[44px] whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {profile?.displayName || user.displayName || 'Applicant'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[40px]"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => signOutUser()}
              aria-label="Sign out"
              className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 hover:text-red-600 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[40px] min-w-[40px]"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Compact Top App Bar (<= 52px, respects 15% mobile sticky cap alongside bottom bar) */}
        <header className="lg:hidden sticky top-0 z-30 h-13 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-4">
          <span className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            studyvidesh.ai
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              aria-label="Sign out"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'overview' && (
            <OverviewView
              profile={profile}
              shortlist={shortlist}
              pathways={pathways}
              tasks={tasks}
              documents={documents}
              chats={chats}
              onNavigate={setActiveTab}
              onOpenAgent={handleOpenAgent}
            />
          )}

          {activeTab === 'context' && (
            <ContextView userId={user.uid} profile={profile} />
          )}

          {activeTab === 'agents' && (
            <AgentsWorkspaceView
              userId={user.uid}
              profile={profile}
              shortlist={shortlist}
              chats={chats}
              activeAgentId={activeAgentId}
              onSelectAgent={setActiveAgentId}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'shortlist' && (
            <ShortlistView
              userId={user.uid}
              profile={profile}
              shortlist={shortlist}
              pathways={pathways}
              onDraftForProgram={handleDraftForProgram}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineView
              userId={user.uid}
              profile={profile}
              shortlist={shortlist}
              tasks={tasks}
            />
          )}

          {activeTab === 'studio' && (
            <StudioView
              userId={user.uid}
              profile={profile}
              shortlist={shortlist}
              documents={documents}
              prefillTarget={studioPrefill}
              onClearPrefill={() => setStudioPrefill(null)}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Thumb Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
        >
          <div className="grid grid-cols-6 items-center h-15">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[48px] px-1 transition-colors ${
                    active
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="text-[10px] font-medium tracking-tight mt-1 whitespace-nowrap">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceShell />
    </ErrorBoundary>
  );
}
