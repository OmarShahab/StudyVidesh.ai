import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { AGENTS } from '../data/defaultAgents';
import { runTasksGenerator } from '../lib/agentApi';
import {
  addTimelineTask,
  deleteTimelineTask,
  toggleTimelineTask,
} from '../lib/firestoreService';
import {
  ShortlistedProgram,
  TaskCategory,
  TaskPriority,
  TimelineTask,
  UserProfileDoc,
} from '../types/admissions';

interface TimelineViewProps {
  userId: string;
  profile: UserProfileDoc | null;
  shortlist: ShortlistedProgram[];
  tasks: TimelineTask[];
}

const CATEGORIES: TaskCategory[] = [
  'Documents',
  'Exams',
  'Applications',
  'Essays',
  'Scholarships',
  'Visa & Prep',
  'Profile Building',
];

export function TimelineView({
  userId,
  profile,
  shortlist,
  tasks,
}: TimelineViewProps) {
  const [catFilter, setCatFilter] = useState<'All' | TaskCategory>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Applications');
  const [programName, setProgramName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [notes, setNotes] = useState('');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => catFilter === 'All' || t.category === catFilter);
  }, [tasks, catFilter]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addTimelineTask(userId, {
      title: title.trim(),
      category,
      programName: programName.trim() || 'All European Applications',
      dueDate: dueDate.trim() || 'TBD',
      priority,
      completed: false,
      notes: notes.trim(),
    });
    setTitle('');
    setProgramName('');
    setDueDate('');
    setNotes('');
    setShowAddForm(false);
  };

  const handleGenerateRoadmap = async () => {
    setGenerating(true);
    setError(null);
    try {
      const shortlistContext = shortlist
        .map((p) => `${p.courseName} at ${p.university} (${p.country}, deadline: ${p.deadline})`)
        .join('\n');
      const prompt =
        profile?.agentSystemPrompts?.roadmap || AGENTS.roadmap.defaultSystemPrompt;
      const items = await runTasksGenerator({
        query: '',
        agentSystemPrompt: prompt,
        aboutMePrompt: profile?.aboutMePrompt || '',
        preferencesPrompt: profile?.preferencesPrompt || '',
        shortlistContext,
      });
      for (const item of items) {
        await addTimelineTask(userId, {
          ...item,
          completed: false,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap tasks.');
    } finally {
      setGenerating(false);
    }
  };

  const priorityColor = (p: TaskPriority) => {
    if (p === 'High') return 'text-red-700 dark:text-red-400';
    if (p === 'Medium') return 'text-amber-700 dark:text-amber-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Execution & Profile Building
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Application Timeline & Milestones
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Track exams, Uni-Assist / Campus France / Universitaly steps, scholarship deadlines, and profile-building actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateRoadmap}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px] whitespace-nowrap"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generating ? 'Generating Plan...' : 'Generate AI Roadmap'}</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Overall Progress
          </span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {completedCount} / {tasks.length} completed ({pct}%)
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-700 dark:bg-blue-500 transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddTask}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            New Application or Profile-Building Task
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title (e.g., Apply for Uni-Assist VPD)"
              className="sm:col-span-2 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <input
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="Program / Country (optional)"
              className="sm:col-span-2 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
            />
            <input
              type="text"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              placeholder="Due date (e.g., Jan 15, 2027)"
              className="sm:col-span-2 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
            />
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes, portal link details, or required documents..."
            className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px]"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap min-h-[38px] ${
              catFilter === cat
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No tasks in this category yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click "Generate AI Roadmap" to populate country-specific deadlines, portal applications, and profile-building milestones.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {filteredTasks.map((t) => (
            <div
              key={t.id}
              className="p-4 flex items-start gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
            >
              <button
                type="button"
                aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                onClick={() => toggleTimelineTask(userId, t.id, !t.completed)}
                className="min-h-[44px] min-w-[44px] -ml-2 -mt-2 flex items-center justify-center shrink-0 text-slate-400 hover:text-blue-700 dark:hover:text-blue-400"
              >
                {t.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5" />
                )}
              </button>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{t.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.programName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Due {t.dueDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${priorityColor(t.priority)}`}>
                    {t.priority}
                  </span>
                </div>
                <p
                  className={`text-sm font-medium ${
                    t.completed
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {t.title}
                </p>
                {t.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {t.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-label="Delete task"
                onClick={() => deleteTimelineTask(userId, t.id)}
                className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
