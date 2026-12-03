import {
  AgentId,
  DocumentType,
  GeneratedPathwayItem,
  GeneratedShortlistItem,
  GeneratedTaskItem,
} from '../types/admissions';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const rawText = await res.text();
  let data: Record<string, unknown> = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      if (!res.ok) {
        throw new Error(`Request failed (${res.status}). Please try again.`);
      }
      throw new Error('Server returned an unexpected response. Please try again.');
    }
  }
  if (!res.ok) {
    const errMsg = typeof data.error === 'string' ? data.error : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function sendAgentChatMessage(params: {
  agentId: AgentId;
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
  shortlistContext: string;
  history: Array<{ role: 'user' | 'model'; content: string }>;
  message: string;
}): Promise<string> {
  const data = await postJson<{ reply?: string }>('/api/agents/chat', params);
  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('No reply received from agent. Please try again.');
  }
  return data.reply;
}

export async function runShortlistGenerator(params: {
  mode: 'shortlist' | 'evaluate';
  query: string;
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
}): Promise<GeneratedShortlistItem[]> {
  const data = await postJson<{ items?: GeneratedShortlistItem[] }>(
    '/api/agents/shortlist',
    params
  );
  if (!Array.isArray(data.items)) {
    throw new Error('Could not parse shortlist items. Please try again.');
  }
  return data.items;
}

export async function runPathwaysGenerator(params: {
  query: string;
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
}): Promise<GeneratedPathwayItem[]> {
  const data = await postJson<{ items?: GeneratedPathwayItem[] }>(
    '/api/agents/pathways',
    params
  );
  if (!Array.isArray(data.items)) {
    throw new Error('Could not parse research pathways. Please try again.');
  }
  return data.items;
}

export async function runTasksGenerator(params: {
  query: string;
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
  shortlistContext: string;
}): Promise<GeneratedTaskItem[]> {
  const data = await postJson<{ items?: GeneratedTaskItem[] }>(
    '/api/agents/tasks',
    params
  );
  if (!Array.isArray(data.items)) {
    throw new Error('Could not parse timeline tasks. Please try again.');
  }
  return data.items;
}

export async function runDocumentDrafter(params: {
  docType: DocumentType;
  targetProgram: string;
  targetUniversity: string;
  instructions: string;
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
}): Promise<{
  title: string;
  docType: DocumentType;
  targetProgram: string;
  targetUniversity: string;
  content: string;
  notes: string;
}> {
  const data = await postJson<{
    draft?: {
      title: string;
      docType: DocumentType;
      targetProgram: string;
      targetUniversity: string;
      content: string;
      notes: string;
    };
  }>('/api/agents/draft-document', params);
  if (!data.draft || typeof data.draft !== 'object' || typeof data.draft.content !== 'string') {
    throw new Error('Could not parse generated document draft. Please try again.');
  }
  return data.draft;
}
