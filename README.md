# Autonomous Feature Presentation Agent

An AI-first automation engine that transforms Git feature branches into professional, high-fidelity presentation decks by combining autonomous reasoning, RAG context retrieval, and direct Google API orchestration.

## 🗝️ Core Technical Novelties

### 1. RAG-Enhanced Discovery & Systemic Grounding
Instead of simple summaries, the agent leverages a **Semantic Vector Store (`KnowledgeStore`)** to retrieve relevant benchmarks. These standards are injected into the **System Instructions** as authoritative "Ground Truth," forcing the AI to reason through your specific corporate lens (e.g., "Must focus on Impact/ROI") before drafting a single word.

### 2. Autonomous Self-Correction Loop
The agent doesn't just "guess" the script. It operates in an **Autonomous reasoning loop** where it critiques its own draft, reflects on missing impact metrics, and performs up to 3 iterative self-corrections before finalizing the content.

### 3. Independent LLM-as-a-Judge Gate
Quality is enforced by an **Isolated Evaluator Module (`judge.js`)**. This "blind" judge scores the script against multi-dimensional criteria (Corporate Language, Technical Granularity, Impact) and blocks rendering if the score is below 8/10.

### 4. Multi-Layer Persistence (Offline Ready)
The system is built for **Portability & Persistence**:
- **History Archiving**: Automatically saves every run as a `history/presentation.md` (Markdown) and `history/last_script.json`. Your data is preserved regardless of API uptime.

---

## ⚙️ Configuration & Customization Guide

All business logic, technical constraints, and visual branding are centralized in **`config.js`**.

### 1. Adding Company Standards (RAG)
Update the `companyStandards` array in `config.js` to change how the AI evaluates your feature.

### 2. Defining Staging/Baseline Branch
By default, the agent compares your feature branch against `main`. Configuration is available in the `repository` section of `config.js`.

### 3. Visual Theme & Branded Templates
The **`renderer.js`** engine uses the `theme` object for "one-click" branding (Colors, Fonts, Header Heights).

---

## 🚀 Quick Execution

### Start Autonomous Generation:
```bash
cd slide-agent
node index.js [branch-name]
```

- **`[branch-name]` (Optional)**: Specify the Git feature branch you want to analyze. If omitted, the agent defaults to the `stagingBranch` in `config.js`.

**Example:** `node index.js feature/performance-fix`

---

## 🔮 Future Roadmap & Scalability

The architecture is designed to be highly extensible for enterprise requirements:

### 1. Native Corporate Template Support
The current rendering engine uses a **Design-as-Code** (DTP) approach. In the future, this can be swapped for **Native Template Clones**:
- Use the **Google Drive API** (`drive.files.copy`) to clone a branded corporate `.gslides` template.
- Use **Placeholder Injection** (`replaceAllText`) to find tags like `{{TITLE}}` or `{{BODY}}` in the template and inject agent-generated content, preserving existing Master Slide layouts and corporate fonts.

### 2. Audience-Aware Content Tailoring
By injecting an `audience` parameter into the `SYSTEM_PROMPT`, the agent can autonomously adapt its tone and technical granularity:
- **Stakeholder Mode**: High-level ROI, business impact, and "The Big Picture."
- **Developer Mode**: Code snippets, deep-dive implementation details, and architecture trade-offs.
- **QA/Lead Mode**: Focus on test coverage, regression risks, and standards compliance.

### 3. Automated Context Extraction (Jira/Tracking SDKs)
To achieve "Zero-Input" generation, the agent's `Discovery` phase can be expanded to include:
- **Jira/GitHub Issue Integration**: Automatically fetching the User Story, Acceptance Criteria, and Architectural Intent by parsing ticket IDs from Git branch name prefixes (e.g., `PROJ-1234-fix-logging`).
- **Baseline Contextualization**: Comparing the implemented code directly against the original "Definition of Done" found in the tracking tool to calculate literal development impact.

### 4. CI/CD Integration
The "Autonomous Judge Gate" and OAuth token caching make this agent ideal for **Post-Merge Presentation Generation** in Jenkins, GitHub Actions, or GitLab CI.

---
*Portable by Design: Drop the `slide-agent` folder into any Git repository to begin.*