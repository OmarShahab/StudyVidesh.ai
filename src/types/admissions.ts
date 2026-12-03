export type AgentId =
  | 'shortlister'
  | 'research'
  | 'roadmap'
  | 'evaluator'
  | 'essay'
  | 'sop_lor';

export type WorkspaceTab =
  | 'overview'
  | 'context'
  | 'agents'
  | 'shortlist'
  | 'timeline'
  | 'studio';

export interface ProfileStructured {
  currentDegree: string;
  institution: string;
  gpaOrPercentage: string;
  gradYear: string;
  languageTests: string;
  greOrGmat: string;
  workAndInternships: string;
  researchAndProjects: string;
  spokenLanguages: string;
  achievements: string;
}

export interface PreferencesStructured {
  targetCountries: string[];
  targetFields: string;
  intakeTerm: string;
  tuitionBudgetEur: string;
  livingBudgetMonthlyEur: string;
  targetScholarships: string[];
  instructionLanguage: string;
  careerGoal: string;
}

export interface UserProfileDoc {
  ownerId: string;
  displayName: string;
  email: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
  profileStructured: ProfileStructured;
  preferencesStructured: PreferencesStructured;
  agentSystemPrompts: Partial<Record<AgentId, string>>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ChancesTier = 'Reach' | 'Target' | 'Safe';
export type ProgramStatus =
  | 'Researching'
  | 'Shortlisted'
  | 'In Progress'
  | 'Submitted'
  | 'Admitted'
  | 'Rejected';

export interface ShortlistedProgram {
  id: string;
  ownerId: string;
  university: string;
  courseName: string;
  country: string;
  tuitionAndCost: string;
  chancesScore: number;
  chancesTier: ChancesTier;
  chancesRationale: string;
  whyGoodLine1: string;
  whyGoodLine2: string;
  alumniAndCareers: string;
  nextSteps: string[];
  status: ProgramStatus;
  deadline: string;
  sourceAgent: 'shortlister' | 'evaluator' | 'research' | 'manual';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PathwayType = 'Adjacent Field' | 'Funded Research Program';

export interface ResearchPathway {
  id: string;
  ownerId: string;
  title: string;
  pathwayType: PathwayType;
  institutionOrRegion: string;
  stipendAndFunding: string;
  exposureAndFit: string;
  howToQualify: string;
  saved: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TaskCategory =
  | 'Documents'
  | 'Exams'
  | 'Applications'
  | 'Essays'
  | 'Scholarships'
  | 'Visa & Prep'
  | 'Profile Building';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface TimelineTask {
  id: string;
  ownerId: string;
  title: string;
  category: TaskCategory;
  programName: string;
  dueDate: string;
  priority: TaskPriority;
  completed: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DocumentType =
  | 'SOP'
  | 'LOR_Academic'
  | 'LOR_Industry'
  | 'Personal_Statement'
  | 'Program_Essay'
  | 'Scholarship_Essay';

export interface ApplicationDocument {
  id: string;
  ownerId: string;
  title: string;
  docType: DocumentType;
  targetProgram: string;
  targetUniversity: string;
  content: string;
  notes: string;
  wordCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentChat {
  id: string;
  ownerId: string;
  agentId: AgentId;
  title: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  chatId: string;
  role: 'user' | 'model';
  content: string;
  createdAt?: unknown;
}

export interface AgentDefinition {
  id: AgentId;
  name: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  defaultSystemPrompt: string;
  starterPrompts: string[];
  actionLabel: string;
}

export interface GeneratedShortlistItem {
  university: string;
  courseName: string;
  country: string;
  tuitionAndCost: string;
  chancesScore: number;
  chancesTier: ChancesTier;
  chancesRationale: string;
  whyGoodLine1: string;
  whyGoodLine2: string;
  alumniAndCareers: string;
  nextSteps: string[];
  deadline: string;
}

export interface GeneratedPathwayItem {
  title: string;
  pathwayType: PathwayType;
  institutionOrRegion: string;
  stipendAndFunding: string;
  exposureAndFit: string;
  howToQualify: string;
}

export interface GeneratedTaskItem {
  title: string;
  category: TaskCategory;
  programName: string;
  dueDate: string;
  priority: TaskPriority;
  notes: string;
}
