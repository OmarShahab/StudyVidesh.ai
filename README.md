# studyvidesh.ai 🌍🎓

**studyvidesh.ai** is an AI-powered, cross-device Masters admissions workspace designed for students applying to universities abroad (Germany, UK, Ireland, USA, Canada, France, Italy, and more). It provides six specialized Gemini agents, secure cloud persistence across mobile and desktop, strict factual grounding, chance scoring, and document co-writing studios.

---

## ✨ Key Features

1. **Global Agent Memory & System Prompts**:
   - **About Me Prompt**: Strictly user-provided academic and professional background (no internet assumptions or hallucinated grades/internships).
   - **Preferences Prompt**: Target countries, preferred fields, intake terms, tuition budget, scholarships, and career goals.
2. **6 Specialized Gemini Agents**:
   - **Course & University Shortlist**: Shortlists programs with admission chance scores (0–100 + Reach/Target/Safe), tuition costs, 2-line fit rationales, and alumni career outcomes.
   - **Research & Adjacent Pathways**: Discovers interdisciplinary pivots and stipend-backed research programs/fellowships.
   - **Application Timeline & Profile Coach**: Generates chronological milestones and guides you through country-specific portals (Uni-Assist, Campus France, Universitaly, UCAS, etc.).
   - **Program Chance Evaluator**: Evaluates specific university/course variants against your academic record.
   - **Essay & Motivation Drafter**: Co-writes tailored motivation and scholarship essays.
   - **SOP, LOR & Personal Statement Studio**: Tailors SOPs and academic/industry LORs strictly grounded in your academic history.
3. **Cross-Device Sync & Saved Threads**:
   - Multi-thread chat history saved per agent with Firebase Authentication and Firestore.
   - Fully responsive design optimized for mobile touch and desktop workspaces.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend**: Node.js, Express, `@google/genai` TypeScript SDK (server-side proxy routes).
- **Database & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore with secure multi-tenant security rules.

---

## 🚀 Getting Started & Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/studyvidesh.ai.git
cd studyvidesh.ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Open `.env` and fill in your credentials:
- `GEMINI_API_KEY`: Your Google AI Studio Gemini API key.
- Firebase web client credentials (if not using `firebase-applet-config.json`).

### 4. Configure Firebase (Optional for Open Source Clones)
Either place your `firebase-applet-config.json` in the project root or supply `VITE_FIREBASE_*` variables in your `.env` file.

### 5. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🔒 Security Note
- **Gemini API Key**: Kept strictly server-side (`process.env.GEMINI_API_KEY`) via Express proxy routes (`/api/*`) so client browsers never expose your API keys.
- **Firestore Data**: Protected by robust user-scoped security rules (`firestore.rules`) ensuring users can only read and write their own documents and chats.

---

## 📄 License
Distributed under the Apache 2.0 License. See `LICENSE` for details.
