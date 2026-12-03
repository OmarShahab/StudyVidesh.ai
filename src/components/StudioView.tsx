import { useEffect, useState } from 'react';
import { Check, Copy, FilePlus2, Loader2, Save, Sparkles, Trash2 } from 'lucide-react';
import { AGENTS } from '../data/defaultAgents';
import { runDocumentDrafter } from '../lib/agentApi';
import {
  countWords,
  createApplicationDocument,
  deleteApplicationDocument,
  updateApplicationDocument,
} from '../lib/firestoreService';
import {
  ApplicationDocument,
  DocumentType,
  ShortlistedProgram,
  UserProfileDoc,
} from '../types/admissions';

interface StudioViewProps {
  userId: string;
  profile: UserProfileDoc | null;
  shortlist: ShortlistedProgram[];
  documents: ApplicationDocument[];
  prefillTarget?: { program: string; university: string } | null;
  onClearPrefill?: () => void;
}

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  SOP: 'Statement of Purpose (SOP)',
  LOR_Academic: 'LOR — Academic Professor',
  LOR_Industry: 'LOR — Industry Manager',
  Personal_Statement: 'Personal Statement',
  Program_Essay: 'Program Motivation Essay',
  Scholarship_Essay: 'Scholarship Essay',
};

export function StudioView({
  userId,
  profile,
  shortlist,
  documents,
  prefillTarget,
  onClearPrefill,
}: StudioViewProps) {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Generator inputs
  const [genDocType, setGenDocType] = useState<DocumentType>('SOP');
  const [genUni, setGenUni] = useState('');
  const [genProgram, setGenProgram] = useState('');
  const [genInstructions, setGenInstructions] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Editor state
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<DocumentType>('SOP');
  const [targetProgram, setTargetProgram] = useState('');
  const [targetUniversity, setTargetUniversity] = useState('');
  const [content, setContent] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (prefillTarget) {
      setShowNewModal(true);
      setGenProgram(prefillTarget.program);
      setGenUni(prefillTarget.university);
      onClearPrefill?.();
    }
  }, [prefillTarget, onClearPrefill]);

  useEffect(() => {
    if (!selectedDocId && documents.length > 0) {
      setSelectedDocId(documents[0].id);
    }
  }, [documents, selectedDocId]);

  const activeDoc = documents.find((d) => d.id === selectedDocId) || null;

  useEffect(() => {
    if (activeDoc) {
      setTitle(activeDoc.title);
      setDocType(activeDoc.docType);
      setTargetProgram(activeDoc.targetProgram);
      setTargetUniversity(activeDoc.targetUniversity);
      setContent(activeDoc.content);
      setNotes(activeDoc.notes);
    }
  }, [activeDoc?.id]);

  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenError(null);
    try {
      const useEssayAgent =
        genDocType === 'Program_Essay' || genDocType === 'Scholarship_Essay';
      const prompt = useEssayAgent
        ? profile?.agentSystemPrompts?.essay || AGENTS.essay.defaultSystemPrompt
        : profile?.agentSystemPrompts?.sop_lor || AGENTS.sop_lor.defaultSystemPrompt;

      const draft = await runDocumentDrafter({
        docType: genDocType,
        targetProgram: genProgram.trim() || 'MSc Program',
        targetUniversity: genUni.trim() || 'European University',
        instructions: genInstructions.trim(),
        agentSystemPrompt: prompt,
        aboutMePrompt: profile?.aboutMePrompt || '',
        preferencesPrompt: profile?.preferencesPrompt || '',
      });

      const newId = await createApplicationDocument(userId, {
        title: draft.title || `${DOC_TYPE_LABELS[genDocType]} — ${genUni}`,
        docType: genDocType,
        targetProgram: draft.targetProgram || genProgram,
        targetUniversity: draft.targetUniversity || genUni,
        content: draft.content,
        notes: draft.notes,
      });

      setSelectedDocId(newId);
      setShowNewModal(false);
      setGenInstructions('');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate document draft.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateBlank = async () => {
    const newId = await createApplicationDocument(userId, {
      title: 'New Application Draft',
      docType: 'SOP',
      targetProgram: '',
      targetUniversity: '',
      content: '',
      notes: '',
    });
    setSelectedDocId(newId);
    setShowNewModal(false);
  };

  const handleSave = async () => {
    if (!activeDoc) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateApplicationDocument(userId, activeDoc.id, {
        title,
        docType,
        targetProgram,
        targetUniversity,
        content,
        notes,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async (id: string) => {
    await deleteApplicationDocument(userId, id);
    if (selectedDocId === id) {
      setSelectedDocId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Essays, SOPs, LORs & Personal Statements
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Document & Essay Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Draft tailored SOPs, Academic/Industry LORs, Personal Statements, and scholarship essays strictly grounded in your academic history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors min-h-[44px] self-start sm:self-auto whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>{showNewModal ? 'Close Generator' : 'New AI Draft'}</span>
        </button>
      </div>

      {/* New AI Draft Generator */}
      {showNewModal && (
        <form
          onSubmit={handleGenerateDraft}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Generate Grounded Document Draft
            </h2>
            <button
              type="button"
              onClick={handleCreateBlank}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 min-h-[36px]"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Or start blank draft</span>
            </button>
          </div>

          {shortlist.length > 0 && (
            <div className="space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Quick-Fill From Your Shortlist (Optional)
              </span>
              <select
                value=""
                onChange={(e) => {
                  const found = shortlist.find((s) => s.id === e.target.value);
                  if (found) {
                    setGenProgram(found.courseName);
                    setGenUni(found.university);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
              >
                <option value="">Select a shortlisted program...</option>
                {shortlist.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.courseName} — {s.university}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Document Type
              </span>
              <select
                value={genDocType}
                onChange={(e) => setGenDocType(e.target.value as DocumentType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
              >
                {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Target University
              </span>
              <input
                type="text"
                value={genUni}
                onChange={(e) => setGenUni(e.target.value)}
                placeholder="e.g., TU Munich / Politecnico di Milano"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Course / Scholarship
              </span>
              <input
                type="text"
                value={genProgram}
                onChange={(e) => setGenProgram(e.target.value)}
                placeholder="e.g., MSc Informatics / DAAD EPOS"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Specific Essay Prompt, Word Limit, or Recommender Role
            </span>
            <textarea
              rows={2}
              value={genInstructions}
              onChange={(e) => setGenInstructions(e.target.value)}
              placeholder="e.g., 800-word motivation letter emphasizing my capstone project and Germany research lab fit..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </label>

          {genError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {genError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg min-h-[44px]"
            >
              {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{generating ? 'Drafting...' : 'Generate & Save Draft'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Drafts List */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 self-start">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
            Saved Documents ({documents.length})
          </h2>
          {documents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-1 py-4">
              No saved SOPs, LORs, or essays yet. Click "New AI Draft" to create your first document.
            </p>
          ) : (
            <div className="space-y-1.5">
              {documents.map((d) => {
                const active = d.id === selectedDocId;
                return (
                  <div
                    key={d.id}
                    className={`flex items-start justify-between gap-2 p-3 rounded-lg border transition-colors ${
                      active
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                        : 'bg-slate-50/60 dark:bg-slate-950 border-slate-100 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDocId(d.id)}
                      className="text-left flex-1 min-w-0 space-y-0.5"
                    >
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {d.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {DOC_TYPE_LABELS[d.docType]} · {d.wordCount} words
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete document"
                      onClick={() => handleDelete(d.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded min-h-[36px] min-w-[36px] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active Document Editor */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          {!activeDoc ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Select or generate a document to begin editing
              </p>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[44px]"
              >
                Create First Draft
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Document Title"
                  className="px-3 py-2 text-sm font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
                />
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
                >
                  {Object.entries(DOC_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={targetUniversity}
                  onChange={(e) => setTargetUniversity(e.target.value)}
                  placeholder="Target University"
                  className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
                />
                <input
                  type="text"
                  value={targetProgram}
                  onChange={(e) => setTargetProgram(e.target.value)}
                  placeholder="Target Program"
                  className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Draft Content</span>
                  <span className="font-mono tabular-nums">{countWords(content)} words</span>
                </div>
                <textarea
                  rows={16}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write or refine your SOP, LOR, or Essay here..."
                  className="w-full px-4 py-3 text-sm leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {notes && (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Agent Editorial Notes & Missing Details Checklist
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                    {notes}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Draft saved
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg min-h-[44px]"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg min-h-[44px]"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
