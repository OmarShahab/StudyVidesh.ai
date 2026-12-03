import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  History,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Save,
  Send,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS } from '../data/defaultAgents';
import {
  runPathwaysGenerator,
  runShortlistGenerator,
  runTasksGenerator,
  sendAgentChatMessage,
} from '../lib/agentApi';
import {
  addResearchPathway,
  addShortlistProgram,
  addTimelineTask,
  appendChatMessage,
  createAgentChat,
  createApplicationDocument,
  deleteAgentChat,
  saveAgentSystemPrompts,
  subscribeChatMessages,
} from '../lib/firestoreService';
import {
  AgentChat,
  AgentId,
  ChatMessage,
  DocumentType,
  ShortlistedProgram,
  UserProfileDoc,
  WorkspaceTab,
} from '../types/admissions';
import { MarkdownRenderer } from './MarkdownRenderer';

interface AgentsWorkspaceViewProps {
  userId: string;
  profile: UserProfileDoc | null;
  shortlist: ShortlistedProgram[];
  chats: AgentChat[];
  activeAgentId: AgentId;
  onSelectAgent: (id: AgentId) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

export function AgentsWorkspaceView({
  userId,
  profile,
  shortlist,
  chats,
  activeAgentId,
  onSelectAgent,
  onNavigate,
}: AgentsWorkspaceViewProps) {
  const agent = AGENTS[activeAgentId];

  const agentChats = useMemo(
    () => chats.filter((c) => c.agentId === activeAgentId),
    [chats, activeAgentId]
  );

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [promptDraft, setPromptDraft] = useState('');
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [savedPromptMsg, setSavedPromptMsg] = useState(false);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [runningAction, setRunningAction] = useState(false);
  const [evalInput, setEvalInput] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [savedMsgId, setSavedMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const currentSystemPrompt =
    profile?.agentSystemPrompts?.[activeAgentId] || agent.defaultSystemPrompt;

  useEffect(() => {
    setPromptDraft(currentSystemPrompt);
    setShowPromptEditor(false);
    setChatError(null);
    setActionNotice(null);
  }, [activeAgentId, currentSystemPrompt]);

  // Auto-select latest chat for this agent or clear if none
  useEffect(() => {
    if (agentChats.length > 0) {
      const stillExists = agentChats.some((c) => c.id === activeChatId);
      if (!stillExists) {
        setActiveChatId(agentChats[0].id);
      }
    } else {
      setActiveChatId(null);
      setMessages([]);
    }
  }, [activeAgentId, agentChats, activeChatId]);

  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    const unsub = subscribeChatMessages(userId, activeChatId, (msgs) => {
      setMessages(msgs);
      setLoadingMessages(false);
    });
    return () => unsub();
  }, [userId, activeChatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const shortlistContext = useMemo(() => {
    if (shortlist.length === 0) return '';
    return shortlist
      .slice(0, 10)
      .map(
        (p) =>
          `- ${p.courseName} at ${p.university} (${p.country}) | Chances: ${p.chancesScore}% (${p.chancesTier}) | Tuition: ${p.tuitionAndCost} | Status: ${p.status}`
      )
      .join('\n');
  }, [shortlist]);

  const handleNewChat = async () => {
    setChatError(null);
    const newId = await createAgentChat(userId, activeAgentId, `${agent.shortLabel} Chat`);
    setActiveChatId(newId);
    setShowMobileHistory(false);
  };

  const handleDeleteChat = async (chatId: string) => {
    await deleteAgentChat(userId, chatId);
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  };

  const handleSaveAgentPrompt = async () => {
    setSavingPrompt(true);
    setSavedPromptMsg(false);
    try {
      const next = {
        ...(profile?.agentSystemPrompts || {}),
        [activeAgentId]: promptDraft.trim() || agent.defaultSystemPrompt,
      };
      await saveAgentSystemPrompts(userId, next);
      setSavedPromptMsg(true);
      setTimeout(() => setSavedPromptMsg(false), 2500);
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleResetAgentPrompt = async () => {
    setPromptDraft(agent.defaultSystemPrompt);
    const next = { ...(profile?.agentSystemPrompts || {}) };
    delete next[activeAgentId];
    await saveAgentSystemPrompts(userId, next);
    setSavedPromptMsg(true);
    setTimeout(() => setSavedPromptMsg(false), 2500);
  };

  const ensureChatId = async (firstTitle: string): Promise<string> => {
    if (activeChatId) return activeChatId;
    const id = await createAgentChat(userId, activeAgentId, firstTitle.slice(0, 80));
    setActiveChatId(id);
    return id;
  };

  const handleSendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setChatError(null);
    setActionNotice(null);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));
      const reply = await sendAgentChatMessage({
        agentId: activeAgentId,
        agentSystemPrompt: currentSystemPrompt,
        aboutMePrompt: profile?.aboutMePrompt || '',
        preferencesPrompt: profile?.preferencesPrompt || '',
        shortlistContext,
        history: historyForApi,
        message: text,
      });

      const chatId = await ensureChatId(text);
      const currentCount = messages.length;
      const isFirstMessage = currentCount === 0;

      await appendChatMessage(
        userId,
        chatId,
        'user',
        text,
        currentCount + 1,
        isFirstMessage ? text.slice(0, 72) : undefined
      );

      await appendChatMessage(
        userId,
        chatId,
        'model',
        reply || 'No response returned.',
        currentCount + 2
      );
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleStructuredAction = async () => {
    if (runningAction) return;
    if (activeAgentId === 'evaluator' && !evalInput.trim()) {
      setChatError('Enter a specific course and university name to evaluate.');
      return;
    }

    setRunningAction(true);
    setChatError(null);
    setActionNotice(null);

    try {
      if (activeAgentId === 'shortlister' || activeAgentId === 'evaluator') {
        const queryText =
          activeAgentId === 'evaluator'
            ? evalInput.trim()
            : 'Shortlist 5 programs matching my profile and European preferences.';

        const items = await runShortlistGenerator({
          mode: activeAgentId === 'evaluator' ? 'evaluate' : 'shortlist',
          query: queryText,
          agentSystemPrompt: currentSystemPrompt,
          aboutMePrompt: profile?.aboutMePrompt || '',
          preferencesPrompt: profile?.preferencesPrompt || '',
        });

        if (!Array.isArray(items) || items.length === 0) {
          throw new Error('No matching programs were returned. Please try again.');
        }

        const chatId = await ensureChatId(
          activeAgentId === 'evaluator' ? queryText : `${agent.shortLabel} Run`
        );
        const count = messages.length;

        await appendChatMessage(
          userId,
          chatId,
          'user',
          activeAgentId === 'evaluator'
            ? `Evaluate my chances for: ${queryText}`
            : 'Generate and save 5 shortlisted courses and universities for my profile.',
          count + 1,
          count === 0 ? queryText.slice(0, 72) : undefined
        );

        for (const item of items) {
          await addShortlistProgram(userId, {
            ...item,
            nextSteps: Array.isArray(item.nextSteps) ? item.nextSteps : [],
            status: 'Shortlisted',
            sourceAgent: activeAgentId === 'evaluator' ? 'evaluator' : 'shortlister',
          });
        }

        const summary = items
          .map(
            (p, idx) =>
              `### ${idx + 1}. ${p.courseName} — ${p.university} (${p.country})\n- **Chances:** ${p.chancesScore}% (${p.chancesTier}) — ${p.chancesRationale}\n- **Price:** ${p.tuitionAndCost}\n- **Why it fits:** ${p.whyGoodLine1} ${p.whyGoodLine2}\n- **Alumni & Careers:** ${p.alumniAndCareers}\n- **Next Steps:** ${(Array.isArray(p.nextSteps) ? p.nextSteps : []).join(' · ')}`
          )
          .join('\n\n');

        await appendChatMessage(
          userId,
          chatId,
          'model',
          `Saved **${items.length} program(s)** directly to your Shortlist tab:\n\n${summary}`,
          count + 2
        );
        if (activeAgentId === 'evaluator') setEvalInput('');
        setActionNotice(`Saved ${items.length} program(s) to Shortlist & Chances.`);
      } else if (activeAgentId === 'research') {
        const items = await runPathwaysGenerator({
          query: '',
          agentSystemPrompt: currentSystemPrompt,
          aboutMePrompt: profile?.aboutMePrompt || '',
          preferencesPrompt: profile?.preferencesPrompt || '',
        });

        if (!Array.isArray(items) || items.length === 0) {
          throw new Error('No research pathways were returned. Please try again.');
        }

        const chatId = await ensureChatId('Adjacent Fields & Stipend Programs');
        const count = messages.length;

        await appendChatMessage(
          userId,
          chatId,
          'user',
          'Discover adjacent fields and stipend-backed European research programs for my profile.',
          count + 1,
          count === 0 ? 'Adjacent Fields & Stipend Programs' : undefined
        );

        for (const item of items) {
          await addResearchPathway(userId, {
            ...item,
            saved: true,
          });
        }

        const summary = items
          .map(
            (pw, idx) =>
              `### ${idx + 1}. ${pw.title} (${pw.pathwayType})\n- **Institutions / Region:** ${pw.institutionOrRegion}\n- **Stipend & Funding:** ${pw.stipendAndFunding}\n- **Exposure & Fit:** ${pw.exposureAndFit}\n- **How to Qualify:** ${pw.howToQualify}`
          )
          .join('\n\n');

        await appendChatMessage(
          userId,
          chatId,
          'model',
          `Saved **${items.length} pathways** to your Research & Adjacent tab:\n\n${summary}`,
          count + 2
        );
        setActionNotice(`Saved ${items.length} research & adjacent pathways.`);
      } else if (activeAgentId === 'roadmap') {
        const items = await runTasksGenerator({
          query: '',
          agentSystemPrompt: currentSystemPrompt,
          aboutMePrompt: profile?.aboutMePrompt || '',
          preferencesPrompt: profile?.preferencesPrompt || '',
          shortlistContext,
        });

        if (!Array.isArray(items) || items.length === 0) {
          throw new Error('No timeline tasks were returned. Please try again.');
        }

        const chatId = await ensureChatId('Application Timeline & Profile Plan');
        const count = messages.length;

        await appendChatMessage(
          userId,
          chatId,
          'user',
          'Generate my chronological application timeline and profile-building tasks.',
          count + 1,
          count === 0 ? 'Application Timeline & Profile Plan' : undefined
        );

        for (const task of items) {
          await addTimelineTask(userId, {
            ...task,
            completed: false,
          });
        }

        const summary = items
          .map(
            (t, idx) =>
              `${idx + 1}. **${t.title}** (${t.category} · ${t.priority} · Due ${t.dueDate}) — ${t.notes}`
          )
          .join('\n');

        await appendChatMessage(
          userId,
          chatId,
          'model',
          `Added **${items.length} milestones** to your Timeline:\n\n${summary}`,
          count + 2
        );
        setActionNotice(`Added ${items.length} tasks to your Timeline.`);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setRunningAction(false);
    }
  };

  const handleSaveReplyToVault = async (msg: ChatMessage) => {
    const docType: DocumentType =
      activeAgentId === 'essay' ? 'Program_Essay' : 'SOP';
    await createApplicationDocument(userId, {
      title: `${agent.shortLabel} Draft (${new Date().toLocaleDateString()})`,
      docType,
      targetProgram: shortlist[0]?.courseName || '',
      targetUniversity: shortlist[0]?.university || '',
      content: msg.content,
      notes: 'Saved directly from agent chat.',
    });
    setSavedMsgId(msg.id);
    setTimeout(() => setSavedMsgId(null), 2500);
  };

  return (
    <div className="space-y-4">
      {/* 6 Agent Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {AGENT_ORDER.map((id) => {
          const def = AGENTS[id];
          const active = id === activeAgentId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectAgent(id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                active
                  ? 'bg-blue-700 border-blue-700 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {def.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Main Split: Saved Chats Sidebar (Desktop) + Active Agent Conversation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop Saved Chats Column */}
        <aside className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors min-h-[44px]"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New {agent.shortLabel} Chat</span>
          </button>

          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1 pt-1">
            Saved Chats ({agentChats.length})
          </div>

          {agentChats.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-1 py-4">
              No saved chats for {agent.shortLabel} yet. Send a message or click New Chat.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
              {agentChats.map((c) => {
                const isActive = c.id === activeChatId;
                return (
                  <div
                    key={c.id}
                    className={`flex items-start justify-between gap-2 p-2.5 rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                        : 'bg-slate-50/60 dark:bg-slate-950 border-slate-100 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveChatId(c.id)}
                      className="flex-1 min-w-0 text-left space-y-0.5"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {c.lastMessagePreview}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {c.messageCount} msgs
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete chat"
                      onClick={() => handleDeleteChat(c.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active Agent Panel */}
        <section className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[540px] lg:h-[calc(100vh-195px)]">
          {/* Agent Header + Prompt Config Toggle + Mobile Saved Chats Toggle */}
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h1 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {agent.name}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {agent.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMobileHistory((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[40px]"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Chats ({agentChats.length})</span>
                  {showMobileHistory ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowPromptEditor((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors min-h-[40px] ${
                    showPromptEditor
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Agent System Prompt</span>
                </button>
              </div>
            </div>

            {/* Mobile Saved Chats Inline Drawer */}
            {showMobileHistory && (
              <div className="lg:hidden pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Previous {agent.shortLabel} Chats
                  </span>
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg min-h-[36px]"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>New Chat</span>
                  </button>
                </div>
                {agentChats.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">No previous chats yet.</p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {agentChats.map((c) => (
                      <div
                        key={c.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                          c.id === activeChatId
                            ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveChatId(c.id);
                            setShowMobileHistory(false);
                          }}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {c.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {c.messageCount} messages
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete chat"
                          onClick={() => handleDeleteChat(c.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 min-h-[36px] min-w-[36px] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Agent Custom System Prompt Editor */}
            {showPromptEditor && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Custom System Prompt for {agent.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAgentPrompt}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 min-h-[34px]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset to default</span>
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={promptDraft}
                  onChange={(e) => setPromptDraft(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-mono leading-relaxed bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    {savedPromptMsg ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Saved custom agent prompt
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Automatically paired with your About Me & Preferences prompts
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveAgentPrompt}
                    disabled={savingPrompt}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[38px]"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingPrompt ? 'Saving...' : 'Save Prompt'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Agent-Specific Quick Action Bar */}
            {(activeAgentId === 'shortlister' ||
              activeAgentId === 'research' ||
              activeAgentId === 'roadmap' ||
              activeAgentId === 'evaluator') && (
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2.5">
                {activeAgentId === 'evaluator' && (
                  <input
                    type="text"
                    value={evalInput}
                    onChange={(e) => setEvalInput(e.target.value)}
                    placeholder="Enter specific course & university (e.g., MSc Computer Science, ETH Zurich)..."
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg min-h-[42px]"
                  />
                )}
                <button
                  type="button"
                  onClick={handleStructuredAction}
                  disabled={runningAction}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors min-h-[42px] whitespace-nowrap"
                >
                  {runningAction ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{runningAction ? 'Running Agent...' : agent.actionLabel}</span>
                </button>
              </div>
            )}

            {(activeAgentId === 'essay' || activeAgentId === 'sop_lor') && (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Draft and iterate here, or open the Document Studio to edit and export saved drafts.
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="text-blue-700 dark:text-blue-400 font-medium hover:underline min-h-[34px]"
                >
                  Open Document Studio
                </button>
              </div>
            )}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {loadingMessages ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Loading saved conversation...
              </div>
            ) : messages.length === 0 ? (
              <div className="py-6 space-y-5 max-w-2xl mx-auto">
                <div className="space-y-1.5 text-center">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Start a conversation with {agent.shortLabel}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {agent.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Suggested starting prompts:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {agent.starterPrompts.map((starter, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(starter)}
                        className="text-left p-3 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 hover:bg-blue-50/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors min-h-[44px]"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-blue-700 text-white text-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    ) : (
                      <MarkdownRenderer content={m.content} />
                    )}
                  </div>

                  {m.role === 'model' &&
                    (activeAgentId === 'essay' || activeAgentId === 'sop_lor') && (
                      <button
                        type="button"
                        onClick={() => handleSaveReplyToVault(m)}
                        className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline min-h-[34px]"
                      >
                        {savedMsgId === m.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Saved to Document Vault</span>
                          </>
                        ) : (
                          <>
                            <FilePlus2 className="w-3.5 h-3.5" />
                            <span>Save to Document Vault</span>
                          </>
                        )}
                      </button>
                    )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{agent.shortLabel} is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Alerts */}
          {chatError && (
            <div className="mx-4 mb-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
              {chatError}
            </div>
          )}
          {actionNotice && (
            <div className="mx-4 mb-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">
              {actionNotice}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 flex items-end gap-2.5"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={`Message ${agent.shortLabel}...`}
              className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none min-h-[44px] max-h-32"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
