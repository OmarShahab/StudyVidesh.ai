import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, FileText, GraduationCap, ListChecks, Search } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  const capabilities = [
    {
      icon: Compass,
      title: 'Two Global Context Prompts',
      detail: 'Define your exact academic history (strictly grounded, no invented facts) plus target countries, budget, and scholarships.',
    },
    {
      icon: GraduationCap,
      title: 'Shortlister & Chance Scoring',
      detail: 'Matched programs across Germany, Italy, France, Ireland, and UK with tuition, 2-line fit, alumni outcomes, and next steps.',
    },
    {
      icon: Search,
      title: 'Adjacent Fields & Stipends',
      detail: 'Discover interdisciplinary pivots and funded European research programs offering stipends or tuition waivers.',
    },
    {
      icon: ListChecks,
      title: 'Timeline & Profile Coach',
      detail: 'Country-specific portal guides (Uni-Assist, Campus France, Universitaly) and saved milestone checklists.',
    },
    {
      icon: FileText,
      title: 'Essay, SOP & LOR Studios',
      detail: 'Co-write tailored SOPs, Academic/Industry LORs, and scholarship essays stored in your cross-device vault.',
    },
    {
      icon: BookOpen,
      title: 'Saved Agent Threads',
      detail: 'Customize every agent’s system prompt and resume your previous chats seamlessly across mobile and desktop.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            studyvidesh.ai
          </span>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            {loading ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Study Abroad Masters Admissions Workspace
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.12]">
              Six specialized Gemini agents calibrated to your exact academic record.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Set your own system prompts for background, budget, and individual agents. Evaluate admission chances globally, track deadlines, draft SOPs and LORs, and pick up every conversation on mobile or desktop.
            </p>

            {error && (
              <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[48px] w-full sm:w-auto"
              >
                <span>{loading ? 'Connecting Workspace...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Your profile prompts, shortlists, essays, and agent chats sync privately to your account.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
                >
                  <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <h2 className="text-sm font-semibold">{item.title}</h2>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>studyvidesh.ai · Germany · UK · Ireland · USA · Canada · France · Italy</span>
          <span>Cross-device cloud workspace</span>
        </div>
      </footer>
    </div>
  );
}
