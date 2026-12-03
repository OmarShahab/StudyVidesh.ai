import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AgentChat,
  AgentId,
  ApplicationDocument,
  ChancesTier,
  ChatMessage,
  DocumentType,
  PathwayType,
  PreferencesStructured,
  ProfileStructured,
  ProgramStatus,
  ResearchPathway,
  ShortlistedProgram,
  TaskCategory,
  TaskPriority,
  TimelineTask,
  UserProfileDoc,
} from '../types/admissions';
import {
  DEFAULT_ABOUT_ME_TEMPLATE,
  DEFAULT_PREFERENCES_STRUCTURED,
  DEFAULT_PREFERENCES_TEMPLATE,
  DEFAULT_PROFILE_STRUCTURED,
} from '../data/defaultAgents';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

function clampStr(val: string | undefined | null, maxBytes: number): string {
  const str = (val ?? '').toString();
  const encoded = utf8Encoder.encode(str);
  if (encoded.length <= maxBytes) return str;
  const sliced = encoded.slice(0, maxBytes);
  return utf8Decoder.decode(sliced).replace(/\uFFFD+$/g, '');
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        ownerId: user.uid,
        displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Applicant', 120),
        email: clampStr(user.email || 'applicant@example.com', 254),
        aboutMePrompt: DEFAULT_ABOUT_ME_TEMPLATE,
        preferencesPrompt: DEFAULT_PREFERENCES_TEMPLATE,
        profileStructured: DEFAULT_PROFILE_STRUCTURED,
        preferencesStructured: DEFAULT_PREFERENCES_STRUCTURED,
        agentSystemPrompts: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  userId: string,
  onData: (profile: UserProfileDoc | null) => void
): Unsubscribe {
  const path = `users/${userId}`;
  return onSnapshot(
    doc(db, 'users', userId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfileDoc) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveAboutMeContext(
  userId: string,
  aboutMePrompt: string,
  profileStructured: ProfileStructured
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      aboutMePrompt: clampStr(aboutMePrompt, 25000),
      profileStructured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePreferencesContext(
  userId: string,
  preferencesPrompt: string,
  preferencesStructured: PreferencesStructured
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      preferencesPrompt: clampStr(preferencesPrompt, 15000),
      preferencesStructured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAgentSystemPrompts(
  userId: string,
  agentSystemPrompts: Partial<Record<AgentId, string>>
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      agentSystemPrompts,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function getTimeMs(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

// --- Shortlist ---
export function subscribeShortlist(
  userId: string,
  onData: (items: ShortlistedProgram[]) => void
): Unsubscribe {
  const path = `users/${userId}/shortlist`;
  const q = query(
    collection(db, 'users', userId, 'shortlist'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as ShortlistedProgram))
        .sort((a, b) => (b.chancesScore ?? 0) - (a.chancesScore ?? 0));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

const VALID_TIERS: ChancesTier[] = ['Reach', 'Target', 'Safe'];
const VALID_STATUSES: ProgramStatus[] = [
  'Researching',
  'Shortlisted',
  'In Progress',
  'Submitted',
  'Admitted',
  'Rejected',
];

export async function addShortlistProgram(
  userId: string,
  program: Omit<ShortlistedProgram, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeId('prog');
  const path = `users/${userId}/shortlist/${id}`;
  const tier: ChancesTier = VALID_TIERS.includes(program.chancesTier)
    ? program.chancesTier
    : 'Target';
  const status: ProgramStatus = VALID_STATUSES.includes(program.status)
    ? program.status
    : 'Shortlisted';
  const score = Math.max(0, Math.min(100, Math.round(Number(program.chancesScore) || 50)));
  const steps = (Array.isArray(program.nextSteps) ? program.nextSteps : [])
    .slice(0, 10)
    .map((s) => clampStr(String(s), 300))
    .filter(Boolean);

  try {
    await setDoc(doc(db, 'users', userId, 'shortlist', id), {
      ownerId: userId,
      university: clampStr(program.university || 'Unknown University', 200),
      courseName: clampStr(program.courseName || 'Masters Program', 240),
      country: clampStr(program.country || 'Europe', 80),
      tuitionAndCost: clampStr(program.tuitionAndCost || 'Check university portal', 400),
      chancesScore: score,
      chancesTier: tier,
      chancesRationale: clampStr(program.chancesRationale, 2000),
      whyGoodLine1: clampStr(program.whyGoodLine1, 400),
      whyGoodLine2: clampStr(program.whyGoodLine2, 400),
      alumniAndCareers: clampStr(program.alumniAndCareers, 600),
      nextSteps: steps,
      status,
      deadline: clampStr(program.deadline || 'TBD', 80),
      sourceAgent: program.sourceAgent || 'shortlister',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShortlistStatus(
  userId: string,
  programId: string,
  status: ProgramStatus
): Promise<void> {
  const path = `users/${userId}/shortlist/${programId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'shortlist', programId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShortlistProgram(
  userId: string,
  programId: string
): Promise<void> {
  const path = `users/${userId}/shortlist/${programId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'shortlist', programId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Research Pathways ---
export function subscribePathways(
  userId: string,
  onData: (items: ResearchPathway[]) => void
): Unsubscribe {
  const path = `users/${userId}/pathways`;
  const q = query(
    collection(db, 'users', userId, 'pathways'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as ResearchPathway))
        .sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function addResearchPathway(
  userId: string,
  pathway: Omit<ResearchPathway, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeId('path');
  const path = `users/${userId}/pathways/${id}`;
  const pType: PathwayType =
    pathway.pathwayType === 'Funded Research Program'
      ? 'Funded Research Program'
      : 'Adjacent Field';
  try {
    await setDoc(doc(db, 'users', userId, 'pathways', id), {
      ownerId: userId,
      title: clampStr(pathway.title || 'Pathway', 220),
      pathwayType: pType,
      institutionOrRegion: clampStr(pathway.institutionOrRegion, 200),
      stipendAndFunding: clampStr(pathway.stipendAndFunding, 400),
      exposureAndFit: clampStr(pathway.exposureAndFit, 1500),
      howToQualify: clampStr(pathway.howToQualify, 1200),
      saved: Boolean(pathway.saved),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function togglePathwaySaved(
  userId: string,
  pathwayId: string,
  saved: boolean
): Promise<void> {
  const path = `users/${userId}/pathways/${pathwayId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'pathways', pathwayId), {
      saved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteResearchPathway(
  userId: string,
  pathwayId: string
): Promise<void> {
  const path = `users/${userId}/pathways/${pathwayId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'pathways', pathwayId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Timeline Tasks ---
export function subscribeTasks(
  userId: string,
  onData: (items: TimelineTask[]) => void
): Unsubscribe {
  const path = `users/${userId}/tasks`;
  const q = query(
    collection(db, 'users', userId, 'tasks'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as TimelineTask))
        .sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

const VALID_CATEGORIES: TaskCategory[] = [
  'Documents',
  'Exams',
  'Applications',
  'Essays',
  'Scholarships',
  'Visa & Prep',
  'Profile Building',
];
const VALID_PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

export async function addTimelineTask(
  userId: string,
  task: Omit<TimelineTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeId('task');
  const path = `users/${userId}/tasks/${id}`;
  const category: TaskCategory = VALID_CATEGORIES.includes(task.category)
    ? task.category
    : 'Applications';
  const priority: TaskPriority = VALID_PRIORITIES.includes(task.priority)
    ? task.priority
    : 'Medium';
  try {
    await setDoc(doc(db, 'users', userId, 'tasks', id), {
      ownerId: userId,
      title: clampStr(task.title || 'Application Task', 240),
      category,
      programName: clampStr(task.programName || 'All Programs', 200),
      dueDate: clampStr(task.dueDate || 'TBD', 60),
      priority,
      completed: Boolean(task.completed),
      notes: clampStr(task.notes, 2000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTimelineTask(
  userId: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const path = `users/${userId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'tasks', taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTimelineTask(userId: string, taskId: string): Promise<void> {
  const path = `users/${userId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Application Documents (Essays, SOPs, LORs, Personal Statements) ---
export function subscribeDocuments(
  userId: string,
  onData: (docs: ApplicationDocument[]) => void
): Unsubscribe {
  const path = `users/${userId}/documents`;
  const q = query(
    collection(db, 'users', userId, 'documents'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as ApplicationDocument))
        .sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

const VALID_DOC_TYPES: DocumentType[] = [
  'SOP',
  'LOR_Academic',
  'LOR_Industry',
  'Personal_Statement',
  'Program_Essay',
  'Scholarship_Essay',
];

export async function createApplicationDocument(
  userId: string,
  docData: Omit<ApplicationDocument, 'id' | 'ownerId' | 'wordCount' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeId('doc');
  const path = `users/${userId}/documents/${id}`;
  const docType: DocumentType = VALID_DOC_TYPES.includes(docData.docType)
    ? docData.docType
    : 'SOP';
  const content = clampStr(docData.content, 40000);
  try {
    await setDoc(doc(db, 'users', userId, 'documents', id), {
      ownerId: userId,
      title: clampStr(docData.title || 'Untitled Draft', 240),
      docType,
      targetProgram: clampStr(docData.targetProgram, 240),
      targetUniversity: clampStr(docData.targetUniversity, 200),
      content,
      notes: clampStr(docData.notes, 4000),
      wordCount: Math.min(20000, countWords(content)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateApplicationDocument(
  userId: string,
  docId: string,
  updates: {
    title: string;
    docType: DocumentType;
    targetProgram: string;
    targetUniversity: string;
    content: string;
    notes: string;
  }
): Promise<void> {
  const path = `users/${userId}/documents/${docId}`;
  const content = clampStr(updates.content, 40000);
  try {
    await updateDoc(doc(db, 'users', userId, 'documents', docId), {
      title: clampStr(updates.title || 'Untitled Draft', 240),
      docType: VALID_DOC_TYPES.includes(updates.docType) ? updates.docType : 'SOP',
      targetProgram: clampStr(updates.targetProgram, 240),
      targetUniversity: clampStr(updates.targetUniversity, 200),
      content,
      notes: clampStr(updates.notes, 4000),
      wordCount: Math.min(20000, countWords(content)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplicationDocument(userId: string, docId: string): Promise<void> {
  const path = `users/${userId}/documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Agent Chats & Messages ---
export function subscribeAgentChats(
  userId: string,
  onData: (chats: AgentChat[]) => void
): Unsubscribe {
  const path = `users/${userId}/chats`;
  const q = query(
    collection(db, 'users', userId, 'chats'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as AgentChat))
        .sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeChatMessages(
  userId: string,
  chatId: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = `users/${userId}/chats/${chatId}/messages`;
  const q = query(
    collection(db, 'users', userId, 'chats', chatId, 'messages'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as ChatMessage))
        .sort((a, b) => getTimeMs(a.createdAt) - getTimeMs(b.createdAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createAgentChat(
  userId: string,
  agentId: AgentId,
  title: string
): Promise<string> {
  const id = makeId('chat');
  const path = `users/${userId}/chats/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'chats', id), {
      ownerId: userId,
      agentId,
      title: clampStr(title || 'New Conversation', 200),
      lastMessagePreview: 'Started conversation',
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function appendChatMessage(
  userId: string,
  chatId: string,
  role: 'user' | 'model',
  content: string,
  nextMessageCount: number,
  newTitle?: string
): Promise<void> {
  const msgId = makeId('msg');
  const msgPath = `users/${userId}/chats/${chatId}/messages/${msgId}`;
  const chatPath = `users/${userId}/chats/${chatId}`;
  const trimmed = content.trim();
  const safeContent = clampStr(trimmed || '...', 90000);
  try {
    await setDoc(doc(db, 'users', userId, 'chats', chatId, 'messages', msgId), {
      ownerId: userId,
      chatId,
      role,
      content: safeContent,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }

  try {
    const preview = clampStr(safeContent.replace(/\s+/g, ' ').trim() || 'Message', 500);
    const chatUpdate: Record<string, unknown> = {
      lastMessagePreview: preview,
      messageCount: Math.min(5000, Math.max(0, nextMessageCount)),
      updatedAt: serverTimestamp(),
    };
    const cleanTitle = newTitle?.trim();
    if (cleanTitle) {
      chatUpdate.title = clampStr(cleanTitle, 360);
    }
    await updateDoc(doc(db, 'users', userId, 'chats', chatId), chatUpdate);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, chatPath);
  }
}

export async function deleteAgentChat(userId: string, chatId: string): Promise<void> {
  const path = `users/${userId}/chats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'chats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
