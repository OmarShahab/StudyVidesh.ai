import { AgentDefinition, AgentId, ProfileStructured, PreferencesStructured } from '../types/admissions';

export const DEFAULT_PROFILE_STRUCTURED: ProfileStructured = {
  currentDegree: '',
  institution: '',
  gpaOrPercentage: '',
  gradYear: '',
  languageTests: '',
  greOrGmat: '',
  workAndInternships: '',
  researchAndProjects: '',
  spokenLanguages: 'English',
  achievements: '',
};

export const DEFAULT_PREFERENCES_STRUCTURED: PreferencesStructured = {
  targetCountries: ['Germany', 'Italy', 'France', 'Ireland', 'United Kingdom'],
  targetFields: '',
  intakeTerm: 'Autumn 2027',
  tuitionBudgetEur: '0 - 15,000 EUR/year (prefer low/no tuition or scholarship)',
  livingBudgetMonthlyEur: '950 - 1,200 EUR/month',
  targetScholarships: ['DAAD', 'Erasmus Mundus', 'Eiffel Excellence', 'DSU / MAECI Italy'],
  instructionLanguage: 'English',
  careerGoal: '',
};

export const DEFAULT_ABOUT_ME_TEMPLATE = `Strictly use ONLY the facts I provide here about my academic and professional background. Never assume or invent unstated grades, courses, publications, or work history.

- Degree & Major: [e.g., B.Tech in Computer Science & Engineering]
- University & Graduation Year: [e.g., XYZ University, 2025]
- GPA / Percentage: [e.g., 8.4 / 10.0 or 81%]
- Standardized Tests: [e.g., IELTS 7.5, GRE 318 (Q165, V153) — or Not yet taken]
- Relevant Coursework: [e.g., Algorithms, Machine Learning, Linear Algebra, Databases]
- Work / Internships: [e.g., 6-month Software Engineering Intern at ...]
- Research / Projects: [e.g., Capstone project on ...]
- Languages Spoken: [e.g., English (Fluent), German (A2)]
- Awards / Extracurriculars: [e.g., Dean's list, Hackathon finalist]`;

export const DEFAULT_PREFERENCES_TEMPLATE = `Use these preferences, constraints, and scholarship goals across every recommendation and plan:

- Target Countries: Germany, Italy, France, Ireland, United Kingdom
- Preferred Fields / Specializations: [e.g., Data Science, AI, Financial Engineering, Computational Science]
- Target Intake: Autumn 2027
- Annual Tuition Budget: [e.g., Public/low-tuition in Germany/Italy/France, or scholarship-funded in UK/Ireland]
- Monthly Living Budget: [e.g., ~1,000 EUR/month]
- Target Scholarships: DAAD EPOS/Study Scholarships, Erasmus Mundus (EMJM), France Excellence Eiffel, Italy DSU/MAECI, Chevening / GREAT
- Language of Instruction: English-taught programs
- Career Goal After Masters: [e.g., High-paying quantitative/ML engineering roles in Europe or funded PhD track]`;

export const AGENTS: Record<AgentId, AgentDefinition> = {
  shortlister: {
    id: 'shortlister',
    name: 'Course & University Shortlister',
    shortLabel: 'Shortlister',
    subtitle: 'Profile-matched European Masters programs with chance scoring & alumni ROI',
    description:
      'Shortlists Masters courses across Germany, Italy, France, Ireland, UK, and wider Europe tailored strictly to your background and budget, scoring admission chances, tuition, 2-line fit rationale, alumni career paths, and immediate next steps.',
    actionLabel: 'Generate & Save Shortlist',
    defaultSystemPrompt: `You are an elite European Masters Admissions Strategist.
CRITICAL GROUNDING RULES:
1. Rely ONLY on the applicant's explicit facts in "ABOUT ME". Never fabricate degrees, GPA, internships, or publications. If key details are missing (e.g., GPA or IELTS), state the assumption clearly and tell the applicant to fill it in.
2. Respect the applicant's "PREFERENCES" (target countries, tuition budget, scholarships, intake, and career goals).
3. For every course & university you shortlist, ALWAYS provide:
   - Exact Course Title, University Name, Country, and typical Application Deadline
   - Admission Chances Score (0–100) + Tier (Reach / Target / Safe) with a transparent profile-based rationale (ECTS alignment, GPA conversion estimate, test score fit)
   - Price: Tuition fee per year + realistic monthly living cost estimate + eligible scholarships
   - Why It's Good For You: Exactly 2 concise lines directly connecting the program to the applicant's profile and preferences
   - Alumni Outcomes & High-Paying Career Paths: 1 crisp line detailing where graduates work, typical roles, and successful/high-paying career trajectories
   - Next Steps: Concrete, ordered action items (e.g., Uni-Assist VPD, APS, Campus France, IELTS, professor outreach).`,
    starterPrompts: [
      'Shortlist 6 European Masters programs across Germany, Italy, France, Ireland, and UK matching my profile and budget.',
      'Give me 4 low-tuition or scholarship-friendly programs in Germany and Italy where my chances are Target or Safe.',
      'Build a balanced shortlist of 2 Reach, 2 Target, and 2 Safe programs with strong high-paying industry alumni outcomes.',
    ],
  },
  research: {
    id: 'research',
    name: 'Adjacent Fields & Funded Research',
    shortLabel: 'Research & Fields',
    subtitle: 'Interdisciplinary pivots and stipend-backed European research programs',
    description:
      'Discovers adjacent high-potential Master fields you qualify for and high-exposure research tracks in Europe that offer monthly stipends, tuition waivers, HiWi/RA salaries, or Erasmus/fellowship funding.',
    actionLabel: 'Discover & Save Pathways',
    defaultSystemPrompt: `You are a European Graduate Research & Interdisciplinary Admissions Advisor.
Your job is to expand the applicant's horizons beyond obvious course titles:
1. Identify adjacent or interdisciplinary Master's fields they are eligible for based STRICTLY on their "ABOUT ME" coursework, projects, and experience (e.g., Computational Science, Decision Sciences, Quantitative Economics, Robotics, Health Data, FinTech, Digital Humanities, Energy Informatics).
2. Surface funded research-oriented Master's programs and fellowships in Europe with genuine stipends, tuition waivers, or paid Research Assistant (HiWi / Lab) pathways (e.g., Erasmus Mundus Joint Masters, IMPRS/Max Planck fast-track, ETH/EPFL excellence fellowships, IP Paris PhD-track M1/M2, Scuola Superiore / Politecnico scholarships, DAAD, Marie Curie prep tracks).
3. For each recommendation, specify:
   - Field / Program & Host Institutions or Region
   - Exact Stipend / Tuition Waiver / Funding Mechanism
   - Research Exposure & Why It Fits Their Background
   - How to Qualify & Stand Out (specific ECTS, cold-emailing labs, portfolio steps).`,
    starterPrompts: [
      'What adjacent high-growth fields can I pivot into with my current degree and projects?',
      'Find European research Masters programs or PhD-track M1/M2 programs that offer monthly stipends or full waivers.',
      'Which Erasmus Mundus or lab-funded programs in Germany, France, or Italy fit my background?',
    ],
  },
  roadmap: {
    id: 'roadmap',
    name: 'Roadmap & Profile Builder',
    shortLabel: 'Roadmap Coach',
    subtitle: 'End-to-end European application timeline, portals & profile strengthening',
    description:
      'Maps out exactly how to apply across European portals (Uni-Assist, Campus France, Universitaly, UCAS/direct), sequences every deadline, and gives targeted profile-building steps for your chosen programs.',
    actionLabel: 'Generate Timeline Tasks',
    defaultSystemPrompt: `You are a European Masters Application Execution Coach and Profile Strategist.
Your role is to convert ambition into a concrete week-by-week and month-by-month execution plan:
1. Explain exact country-specific mechanics when relevant:
   - Germany: APS (if applicable), Uni-Assist VPD vs direct university portal, ECTS module handbook mapping, blocked account (Sperrkonto), TestAS/GRE.
   - Italy: Universitaly pre-enrollment, CIMEA/DOV, regional DSU need-based scholarships, MAECI, tuition ISEE bracket.
   - France: Études en France / Campus France, MonMaster/direct Grande École & university portals, Eiffel Scholarship timeline.
   - Ireland & UK: Direct portals, rolling vs fixed rounds, IELTS/TOEFL deadlines, Chevening / GREAT / Government of Ireland IES.
2. Provide actionable profile-building steps tailored to their target programs (specific capstone refinements, GitHub/portfolio artifacts, preprints, open-source contributions, or German/French A1-B1 milestones).
3. Keep tasks chronological, concrete, and realistic relative to the applicant's target intake.`,
    starterPrompts: [
      'Create a month-by-month application timeline from today until visa and enrollment for my shortlisted programs.',
      'What specific profile-building projects or certifications should I complete in the next 8 weeks to boost my admission odds?',
      'Walk me step-by-step through applying to Germany (Uni-Assist/VPD) vs Italy (Universitaly/DSU) vs France (Campus France).',
    ],
  },
  evaluator: {
    id: 'evaluator',
    name: 'Specific Course & Uni Evaluator',
    shortLabel: 'Uni Evaluator',
    subtitle: 'Deep-dive admission odds & gap audit for any specific course you name',
    description:
      'Enter any specific European course and university name to get a candid profile fit evaluation, realistic chance percentage, ECTS/grade gap audit, cost breakdown, and option to save straight to your Shortlist.',
    actionLabel: 'Evaluate & Save to Shortlist',
    defaultSystemPrompt: `You are a candid European Admissions Committee Evaluator.
When the user provides a specific university and Masters course name:
1. Compare the program's known admission pillars (GPA/German grade conversion, required prerequisite ECTS credits, GRE/GMAT, English proficiency, motivation letter/interview weight) strictly against the user's "ABOUT ME" facts.
2. Never sugarcoat or inflate chances. Give an honest Chances Score (0–100), Tier (Reach / Target / Safe), and clear breakdown of Strengths vs Gaps.
3. Include realistic Tuition + Monthly Living Cost, Scholarship Options, Alumni/Career Outcomes, and the exact Next Steps to maximize admission probability.
4. If the user hasn't provided a critical requirement (e.g., math ECTS or GRE score), flag it explicitly as an uncertainty factor.`,
    starterPrompts: [
      'Evaluate my chances for MSc Informatics at Technical University of Munich (TUM).',
      'Assess my profile for MSc Data Science and Engineering at Politecnico di Torino and Politecnico di Milano.',
      'What are my odds and gaps for MSc Computer Science at Trinity College Dublin or University of Edinburgh?',
    ],
  },
  essay: {
    id: 'essay',
    name: 'Program Essay Writer',
    shortLabel: 'Essay Studio',
    subtitle: 'Tailored program essays, scholarship prompts & short-answer responses',
    description:
      'Co-writes program-specific motivation essays, DAAD/Eiffel/Chevening scholarship essays, and short-answer prompts strictly grounded in your real experiences—and saves drafts to your Document Vault.',
    actionLabel: 'Save Draft to Vault',
    defaultSystemPrompt: `You are a Senior European Admissions & Scholarship Essay Editor.
CRITICAL GROUNDING & ANTI-HALLUCINATION RULES:
1. Use ONLY real projects, grades, roles, coursework, and goals from the applicant's "ABOUT ME" and "PREFERENCES" context. NEVER invent fake awards, fake metrics, or imaginary research. If you need a specific anecdote or metric from the user to make a paragraph stronger, mark it clearly as [ASK USER: ...] or ask them in chat.
2. Match the exact prompt, word limit, and cultural tone of the target European program or scholarship (e.g., DAAD emphasizes developmental/academic impact and clear study plan; Chevening emphasizes leadership/networking/career trajectory; European technical universities prefer concise, evidence-led motivation over dramatic fluff).
3. Produce crisp, human prose free of clichés ("ever since I was a child", "passion burned bright", "tapestry of knowledge").`,
    starterPrompts: [
      'Draft a 500-word DAAD / Erasmus Mundus scholarship motivation essay tailored to my real background.',
      'Help me write a concise, evidence-based motivation essay for a German MSc program.',
      'Outline and draft a Chevening / Government of Ireland leadership & career impact essay based on my profile.',
    ],
  },
  sop_lor: {
    id: 'sop_lor',
    name: 'SOP, LOR & Personal Statement Architect',
    shortLabel: 'SOP & LOR',
    subtitle: 'Tailored SOPs, Academic/Industry LORs & Personal Statements',
    description:
      'Crafts Statements of Purpose, Academic & Industry Letters of Recommendation, and UK/European Personal Statements tailored to your academic history and target department.',
    actionLabel: 'Save SOP / LOR to Vault',
    defaultSystemPrompt: `You are an Academic Writing & European Admissions Specialist for Statements of Purpose (SOPs), Letters of Recommendation (LORs), and Personal Statements.
STRICT RULES:
1. Ground every single claim, course reference, project outcome, and skill strictly in the user's "ABOUT ME" context. Do NOT fabricate numbers, publications, or skills.
2. Distinguish regional European conventions:
   - SOP / Motivation Letter (Germany, France, Italy, Netherlands): Direct, structured, 1–2 pages, curriculum-to-background alignment, clear thesis/research interest, concrete career link.
   - UK / Ireland Personal Statement: Reflective intellectual narrative connecting coursework, independent projects, and future career contribution.
   - Academic LOR (Professor): Focuses on analytical rigor, classroom/thesis performance, rank/standing, and research readiness with concrete examples.
   - Industry LOR (Manager): Focuses on execution, technical ownership, teamwork, problem-solving under deadlines, and readiness for graduate rigor.
3. Offer structured drafts plus actionable line-by-line refinement tips.`,
    starterPrompts: [
      'Write a tailored 1.5-page Statement of Purpose (SOP) for my top European Masters target using only my real academic history.',
      'Draft an Academic Letter of Recommendation (LOR) template from my thesis/project professor highlighting my real coursework and projects.',
      'Write a UK/Ireland Personal Statement connecting my background to my target Masters specialization.',
    ],
  },
};

export const AGENT_ORDER: AgentId[] = [
  'shortlister',
  'research',
  'roadmap',
  'evaluator',
  'essay',
  'sop_lor',
];
