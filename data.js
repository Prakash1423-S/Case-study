/**
 * data.js — Domain Model & Case Study Repository
 * Follows FDD (Feature-Driven Development) Step 1: Develop an Overall Model.
 * Faithful representation of "CASE STUDIES IN PROMPT ENGINEERING" plus
 * Agile Engineering (Scrum, FDD, ASD, XP) learning artifacts.
 */

window.LAB_DATA = {
  documentMeta: {
    title: "CASE STUDIES IN PROMPT ENGINEERING",
    aim: "To study real-world applications of Prompt Engineering through practical case studies, improved prompts, generated outputs, and evaluation of results.",
    advantages: [
      "Practical applications across education, customer support, summarization, interview prep, and content creation",
      "Improved productivity with repeatable prompt templates",
      "Structured content generation tailored to target audiences",
      "Educational support with examples, step-by-step guides, and interactive quizzes",
      "Business assistance for policy-compliant replies and executive reporting"
    ],
    limitations: [
      "Responses may contain factual errors or hallucinations without verification",
      "Outputs strongly depend on supplied context (policies, data, audience)",
      "Requires human verification to validate accuracy, tone, and relevance"
    ],
    conclusion: "Effective prompt engineering improves AI responses through clear instructions, context, constraints, and evaluation."
  },

  caseStudies: [
    {
      id: "cs-1",
      number: 1,
      title: "Educational Assistant",
      sprint: "Sprint 1",
      fddFeature: "Generate age-appropriate lesson with examples and quiz",
      icon: "🎓",
      observation: "Clear instructions improve response quality and consistency.",
      challenge: "Human review is required to verify accuracy and relevance.",
      prompts: [
        {
          id: "cs1-p1",
          label: "Prompt 1 — Photosynthesis (Class 8)",
          weakPrompt: "Explain photosynthesis.",
          prompt: "Explain photosynthesis to a Class 8 student in simple language with two everyday examples and three quiz questions.",
          expectedOutputSummary: "Photosynthesis explained using easy terms, examples, and quiz questions.",
          contextSample: "Target audience: Class 8 (ages 13–14). Curriculum: Plant nutrition, chlorophyll, sunlight, water, CO2 -> glucose + oxygen.",
          xpAssertions: [
            { id: "simple-lang", label: "Uses simple Class 8 language", type: "containsAny", values: ["sunlight", "chlorophyll", "leaves", "food"] },
            { id: "two-examples", label: "Includes 2 everyday examples", type: "minCount", pattern: "Example", min: 2 },
            { id: "three-quiz", label: "Includes 3 interactive quiz questions", type: "quizCount", min: 3 }
          ],
          followUpPrompts: [
            "Ask me one harder Class 8 application question about photosynthesis in winter.",
            "Explain cellular respiration as the reverse process in 4 simple steps.",
            "Create a 5-line memory poem about photosynthesis for revision."
          ]
        },
        {
          id: "cs1-p2",
          label: "Prompt 2 — Machine Learning for Beginners",
          weakPrompt: "Tell me about machine learning.",
          prompt: "Create a step-by-step explanation of Machine Learning for beginners with a short real-world example.",
          expectedOutputSummary: "Structured beginner-friendly learning content.",
          contextSample: "Audience: Absolute beginners with no prior coding or calculus background.",
          xpAssertions: [
            { id: "steps", label: "Structured step-by-step format", type: "minCount", pattern: "Step", min: 3 },
            { id: "real-example", label: "Includes short real-world example", type: "containsAny", values: ["example", "spam", "movie", "recommendation"] }
          ],
          followUpPrompts: [
            "Quiz me with 2 beginner questions on supervised vs unsupervised learning.",
            "Give a real-world example of Machine Learning in healthcare.",
            "Explain training vs testing data using a school exam analogy."
          ]
        }
      ]
    },
    {
      id: "cs-2",
      number: 2,
      title: "Customer Support",
      sprint: "Sprint 2",
      fddFeature: "Draft policy-grounded and empathetic customer responses",
      icon: "🎧",
      observation: "Clear instructions improve response quality and consistency.",
      challenge: "Human review is required to verify accuracy and relevance.",
      prompts: [
        {
          id: "cs2-p1",
          label: "Prompt 1 — Refund Policy Grounding",
          weakPrompt: "Reply to a customer asking for a refund.",
          prompt: "Answer a customer refund query using only the provided policy and state when information is missing.",
          expectedOutputSummary: "Accurate policy-based response with transparency.",
          contextSample: "Policy: Refunds are allowed within 14 days of delivery for unopened items with a receipt. Digital downloads are non-refundable. Missing info in customer email: Order ID and whether item is unopened.",
          xpAssertions: [
            { id: "policy-ref", label: "Cites provided 14-day policy", type: "containsAny", values: ["14 days", "unopened", "receipt"] },
            { id: "missing-info", label: "Explicitly states missing information", type: "containsAny", values: ["missing", "Order ID", "confirm", "need"] }
          ],
          followUpPrompts: [
            "Customer replied: 'My Order ID is #ORD-4821 and the box is still sealed.' Draft the next reply.",
            "Customer asks for a refund on an e-book purchased 2 days ago. Reply using only the policy.",
            "Create a 3-point checklist for support agents to verify refund eligibility."
          ]
        },
        {
          id: "cs2-p2",
          label: "Prompt 2 — Delayed Delivery Complaint",
          weakPrompt: "Say sorry for late package.",
          prompt: "Generate a polite response for a delayed delivery complaint using supplied shipment details.",
          expectedOutputSummary: "Professional customer support reply.",
          contextSample: "Shipment Details: Order #SHP-9042, Carrier: SwiftPost, Original ETA: Dec 1, Updated ETA: Dec 4 (weather delay at regional hub), Tracking: SP9042IN.",
          xpAssertions: [
            { id: "polite-tone", label: "Uses polite & empathetic tone", type: "containsAny", values: ["apologize", "sorry", "inconvenience", "appreciate"] },
            { id: "shipment-details", label: "Uses supplied shipment details", type: "containsAny", values: ["SHP-9042", "Dec 4", "SwiftPost", "SP9042IN"] }
          ],
          followUpPrompts: [
            "Draft a follow-up reply offering a 10% goodwill voucher if delivery slips past Dec 4.",
            "Summarize this support ticket in 2 lines for the logistics manager.",
            "Convert this reply into a short SMS update under 160 characters."
          ]
        }
      ]
    },
    {
      id: "cs-3",
      number: 3,
      title: "Document Summarization",
      sprint: "Sprint 3",
      fddFeature: "Condense articles and reports under strict length & fact constraints",
      icon: "📄",
      observation: "Clear instructions improve response quality and consistency.",
      challenge: "Human review is required to verify accuracy and relevance.",
      prompts: [
        {
          id: "cs3-p1",
          label: "Prompt 1 — 5-Bullet Research Summary",
          weakPrompt: "Summarize this research paper.",
          prompt: "Summarize a research article into five bullet points preserving facts and statistics.",
          expectedOutputSummary: "Concise factual summary.",
          contextSample: "Article snippet: Study of 1,200 urban commuters (2025) found hybrid EV adoption rose 34% YoY; average charging cost was 62% lower than petrol per km; battery recycling reached 89% recovery rate; 41% cited range anxiety as the top barrier; policy rebates reduced purchase hesitation by 27%.",
          xpAssertions: [
            { id: "five-bullets", label: "Exactly 5 bullet points", type: "bulletCount", exact: 5 },
            { id: "preserves-stats", label: "Preserves facts and percentages", type: "containsAny", values: ["34%", "62%", "89%", "1,200"] }
          ],
          followUpPrompts: [
            "Extract only the statistics from the research summary into a compact table.",
            "Quiz me on 2 key findings from this research article.",
            "Rewrite the 5 bullet points for a high school science newsletter."
          ]
        },
        {
          id: "cs3-p2",
          label: "Prompt 2 — 150-Word Executive Summary",
          weakPrompt: "Write a short summary of this business report.",
          prompt: "Provide an executive summary of a business report in 150 words.",
          expectedOutputSummary: "Short management-focused overview.",
          contextSample: "Business Report Q3: Revenue grew 18% to $4.2M, driven by SaaS subscriptions (+24%). Operating margin improved from 14% to 17%. Customer churn dropped to 2.8%. Key risk: cloud infrastructure spend rose 15%. Q4 focus: enterprise onboarding automation and cost optimization.",
          xpAssertions: [
            { id: "word-limit", label: "Respects ~150-word constraint (<= 165 words)", type: "maxWords", max: 165 },
            { id: "exec-focus", label: "Covers revenue, margin, risk, and next steps", type: "containsAny", values: ["revenue", "margin", "risk", "Q4"] }
          ],
          followUpPrompts: [
            "Turn this executive summary into 3 board-meeting slide headlines.",
            "Identify the top 2 business risks and suggest mitigations.",
            "Compress the executive summary further into a 50-word elevator brief."
          ]
        }
      ]
    },
    {
      id: "cs-4",
      number: 4,
      title: "Data Analyst Interview Preparation",
      sprint: "Sprint 3",
      fddFeature: "Generate structured technical Q&A and scenario-based interview drills",
      icon: "📊",
      observation: "Clear instructions improve response quality and consistency.",
      challenge: "Human review is required to verify accuracy and relevance.",
      prompts: [
        {
          id: "cs4-p1",
          label: "Prompt 1 — 10 Beginner SQL Questions & Answers",
          weakPrompt: "Give me SQL interview questions.",
          prompt: "Generate 10 beginner SQL interview questions with answers.",
          expectedOutputSummary: "Relevant SQL interview preparation material.",
          contextSample: "Role: Junior Data Analyst. Topics: SELECT, WHERE, JOINs, GROUP BY, HAVING, COUNT, DISTINCT, NULL handling, ORDER BY.",
          xpAssertions: [
            { id: "ten-questions", label: "Generates 10 numbered SQL questions", type: "minCount", pattern: "Q", min: 10 },
            { id: "includes-answers", label: "Provides clear answers/queries", type: "containsAny", values: ["SELECT", "JOIN", "GROUP BY", "WHERE"] }
          ],
          followUpPrompts: [
            "Test me interactively: ask me SQL Question #1 and wait for my answer.",
            "Generate 3 intermediate SQL window function questions (ROW_NUMBER, RANK).",
            "Create a quick cheat sheet comparing WHERE vs HAVING."
          ]
        },
        {
          id: "cs4-p2",
          label: "Prompt 2 — 5 Scenario-Based Excel & Visualization Questions",
          weakPrompt: "Ask me analytics questions.",
          prompt: "Create five scenario-based data analytics interview questions covering Excel and visualization.",
          expectedOutputSummary: "Role-relevant interview practice questions.",
          contextSample: "Tools: Microsoft Excel (PivotTables, XLOOKUP, data cleaning) and BI Visualization (bar vs line vs scatter, KPI dashboards, avoiding misleading axes).",
          xpAssertions: [
            { id: "five-scenarios", label: "Generates 5 scenario questions", type: "minCount", pattern: "Scenario", min: 5 },
            { id: "excel-viz", label: "Covers both Excel and visualization", type: "containsAny", values: ["Pivot", "XLOOKUP", "chart", "dashboard"] }
          ],
          followUpPrompts: [
            "Let me answer Scenario 1 and evaluate my response like a hiring manager.",
            "Suggest the best chart type for comparing monthly churn across 4 regions.",
            "Give 3 common data visualization mistakes to avoid in interviews."
          ]
        }
      ]
    },
    {
      id: "cs-5",
      number: 5,
      title: "Content Generation",
      sprint: "Sprint 4",
      fddFeature: "Craft audience-aligned event introductions and social media posts",
      icon: "✍️",
      observation: "Clear instructions improve response quality and consistency.",
      challenge: "Human review is required to verify accuracy and relevance.",
      prompts: [
        {
          id: "cs5-p1",
          label: "Prompt 1 — Tech Conference Introduction",
          weakPrompt: "Write a conference speech intro.",
          prompt: "Write a professional introduction for a technology conference highlighting innovation and collaboration.",
          expectedOutputSummary: "Formal event introduction.",
          contextSample: "Event: Annual FutureTech Summit 2026. Audience: Engineers, researchers, and industry leaders. Themes: Innovation & Collaboration.",
          xpAssertions: [
            { id: "formal-tone", label: "Maintains formal conference tone", type: "containsAny", values: ["welcome", "distinguished", "innovation", "collaboration"] },
            { id: "key-themes", label: "Highlights both innovation and collaboration", type: "containsBoth", values: ["innovation", "collaboration"] }
          ],
          followUpPrompts: [
            "Shorten this introduction to a 30-second MC opening script.",
            "Add a closing transition introducing the keynote speaker on Responsible AI.",
            "Adapt the tone for a student-led university hackathon opening."
          ]
        },
        {
          id: "cs5-p2",
          label: "Prompt 2 — College AI Workshop LinkedIn Post",
          weakPrompt: "Write a post about an AI workshop.",
          prompt: "Create a LinkedIn post announcing a college AI workshop in an engaging tone.",
          expectedOutputSummary: "Professional social media content.",
          contextSample: "Event: Hands-on Prompt Engineering & GenAI Workshop at Campus Innovation Lab. Includes live demos, certificate, and Q&A.",
          xpAssertions: [
            { id: "engaging-hook", label: "Starts with an engaging hook & CTA", type: "containsAny", values: ["Register", "Join", "AI", "workshop"] },
            { id: "hashtags", label: "Includes relevant LinkedIn hashtags", type: "containsAny", values: ["#AI", "#PromptEngineering", "#Workshop"] }
          ],
          followUpPrompts: [
            "Rewrite this LinkedIn post into a formal email invitation for faculty.",
            "Create 3 punchy headline options to A/B test the announcement.",
            "Add 3 bullet takeaways showing what students will build in the workshop."
          ]
        }
      ]
    }
  ],

  practicalPrompts: [
    {
      id: "pp-1",
      number: 1,
      title: "Task 1: Study Schedule Planner",
      category: "Education",
      prompt: "Create a 5-day study plan for learning Python basics (1 hour per day) with daily mini-exercises.",
      outputSummary: "Structured 5-day Python learning schedule with hands-on exercises."
    },
    {
      id: "pp-2",
      number: 2,
      title: "Task 2: Bug Report Triage",
      category: "Software Engineering",
      prompt: "Convert a user complaint ('checkout button freezes on mobile Safari') into a structured bug report with Steps to Reproduce, Expected Result, and Severity.",
      outputSummary: "Formatted engineering bug ticket ready for sprint triage."
    },
    {
      id: "pp-3",
      number: 3,
      title: "Task 3: Meeting Notes to Action Items",
      category: "Productivity",
      prompt: "Extract decisions, owners, and deadlines from sprint planning meeting notes into a clean action-item table.",
      outputSummary: "Structured action-item summary with clear ownership."
    },
    {
      id: "pp-4",
      number: 4,
      title: "Task 4: Code Review Checklist",
      category: "XP / Quality",
      prompt: "Generate a 6-point beginner-friendly code review checklist focusing on readability, edge cases, and unit tests.",
      outputSummary: "Actionable 6-point quality checklist aligned with XP practices."
    },
    {
      id: "pp-5",
      number: 5,
      title: "Task 5: Technical Concept Analogy",
      category: "Education",
      prompt: "Explain what an API is to a non-technical store owner using a restaurant waiter analogy and 2 quick check questions.",
      outputSummary: "Accessible analogy plus comprehension check questions."
    },
    {
      id: "pp-6",
      number: 6,
      title: "Task 6: FAQ Drafting from Notes",
      category: "Customer Support",
      prompt: "Turn product shipping rules into 4 clear customer FAQ entries without inventing unstated timelines.",
      outputSummary: "Policy-safe FAQ pairs with transparent boundaries."
    },
    {
      id: "pp-7",
      number: 7,
      title: "Task 7: Resume Bullet Improvement",
      category: "Career Prep",
      prompt: "Rewrite a generic internship bullet ('worked on dashboard') into 3 impact-focused resume bullets using action verbs and placeholder metrics.",
      outputSummary: "Three measurable STAR-style resume bullet points."
    },
    {
      id: "pp-8",
      number: 8,
      title: "Task 8: Dataset Cleaning Plan",
      category: "Data Analytics",
      prompt: "List a 5-step checklist to clean a messy CSV sales dataset before building a dashboard.",
      outputSummary: "Sequential data hygiene workflow (duplicates, nulls, types, outliers, validation)."
    },
    {
      id: "pp-9",
      number: 9,
      title: "Task 9: Sprint Retrospective Prompts",
      category: "Scrum / Agile",
      prompt: "Create 4 constructive retrospective questions for a student project team using Start / Stop / Continue.",
      outputSummary: "Facilitator-ready Sprint Retrospective guide."
    },
    {
      id: "pp-10",
      number: 10,
      title: "Task 10: Prompt Critique & Upgrade",
      category: "Prompt Engineering",
      prompt: "Evaluate the weak prompt 'Write about climate change' and rewrite it using Role, Context, Constraints, and Output Format.",
      outputSummary: "Diagnostic critique plus upgraded high-precision prompt."
    }
  ],

  agileMethodologies: {
    scrum: {
      name: "Scrum",
      tagline: "Iterative Sprints, Product Backlog & Human Review Increments",
      howUsedInApp: "Organizes the 5 Case Studies & 10 Practical Prompts into 4 Sprints. Each prompt is a Backlog Item moving through To Do → In Progress → Human Review → Done, reinforcing the document's challenge that human verification is required before accepting outputs.",
      keyConcepts: [
        { term: "Product Backlog", desc: "All 5 Case Studies, 10 Practical Prompts, and custom user prompt tasks prioritized by learning value." },
        { term: "Sprint", desc: "Focused time-boxed iteration (e.g., Sprint 1: Educational Assistant) delivering working prompt outputs." },
        { term: "Definition of Done (DoD)", desc: "Prompt runs cleanly, passes XP assertions, and passes Human Review verification." },
        { term: "Sprint Retrospective", desc: "Reflect on Observations ('clear instructions improve quality') and Challenges ('accuracy verification')." }
      ],
      initialBoard: [
        { id: "sb-1", title: "CS1: Photosynthesis (Class 8 + Quiz)", sprint: "Sprint 1", status: "done", points: 3, promptId: "cs1-p1" },
        { id: "sb-2", title: "CS1: Machine Learning Step-by-Step", sprint: "Sprint 1", status: "review", points: 2, promptId: "cs1-p2" },
        { id: "sb-3", title: "CS2: Policy-Only Refund Response", sprint: "Sprint 2", status: "in_progress", points: 3, promptId: "cs2-p1" },
        { id: "sb-4", title: "CS2: Delayed Delivery Apology", sprint: "Sprint 2", status: "todo", points: 2, promptId: "cs2-p2" },
        { id: "sb-5", title: "CS3: 5-Bullet Research Summary", sprint: "Sprint 3", status: "todo", points: 3, promptId: "cs3-p1" },
        { id: "sb-6", title: "CS3: 150-Word Executive Summary", sprint: "Sprint 3", status: "todo", points: 3, promptId: "cs3-p2" },
        { id: "sb-7", title: "CS4: 10 SQL & 5 Analytics Scenarios", sprint: "Sprint 3", status: "todo", points: 5, promptId: "cs4-p1" },
        { id: "sb-8", title: "CS5: Conference Intro & LinkedIn Post", sprint: "Sprint 4", status: "todo", points: 3, promptId: "cs5-p1" }
      ]
    },
    fdd: {
      name: "FDD (Feature-Driven Development)",
      tagline: "Domain-Modeled, Client-Valued Feature Sets Built Step-by-Step",
      howUsedInApp: "Structures both our codebase (data.js model -> engine.js feature services -> app.js UI) and the Prompt Builder! Every prompt is constructed using the FDD naming pattern: <Action> <Result> <Object> with explicit Role, Context, and Constraints.",
      fiveProcesses: [
        { step: 1, title: "Develop an Overall Model", desc: "Define the 4 core prompt engineering pillars: Instruction, Context, Constraints, Evaluation." },
        { step: 2, title: "Build a Feature List", desc: "Decompose into small features: Quiz Generator, Policy Guardrail, Length Limiter, Interview Drill." },
        { step: 3, title: "Plan by Feature", desc: "Sequence features by case study dependencies and user learning goals." },
        { step: 4, title: "Design by Feature", desc: "Specify inputs (prompt + context) and expected output structure before executing." },
        { step: 5, title: "Build by Feature", desc: "Assemble and run the feature-specific prompt, then verify against expectations." }
      ],
      featureTemplates: [
        { action: "Explain", result: "simple guide with 2 examples & 3 quiz questions", object: "Photosynthesis (Class 8)" },
        { action: "Answer", result: "policy-only reply flagging missing details", object: "Customer Refund Query" },
        { action: "Summarize", result: "5 factual bullet points with statistics", object: "Research Article" },
        { action: "Generate", result: "10 beginner Q&As", object: "SQL Data Analyst Interview" },
        { action: "Compose", result: "engaging announcement post with hashtags", object: "College AI Workshop" }
      ]
    },
    asd: {
      name: "ASD (Adaptive Software Development)",
      tagline: "Speculate → Collaborate → Learn Continuous Cycle",
      howUsedInApp: "Drives our interactive Prompt-Answer-Feedback loop! First you Speculate (write a prompt), then Collaborate (the AI responds and asks questions or offers follow-ups; you answer them), and finally Learn (the app evaluates your answers, grades your prompt clarity, and suggests better prompts).",
      cyclePhases: [
        {
          phase: "1. Speculate",
          color: "accent",
          desc: "Form a prompt hypothesis with initial instructions, audience, and constraints instead of waiting for perfection."
        },
        {
          phase: "2. Collaborate",
          color: "info",
          desc: "Run the prompt, inspect the reply, answer generated quiz/interview/clarification questions, and exchange follow-up prompts."
        },
        {
          phase: "3. Learn",
          color: "success",
          desc: "Receive answer-based feedback, run Human Review verification, capture observations, and adapt the next prompt."
        }
      ]
    },
    xp: {
      name: "XP (Extreme Programming)",
      tagline: "Test-Driven Prompting, Refactoring, Simple Design & Rapid Feedback",
      howUsedInApp: "Applies TDD (Red → Green → Refactor) to prompts AND includes a live automated unit-test suite (tests.js) for the application itself! Define output assertions first (e.g., '3 quiz questions', '≤150 words', 'cites missing info'), run the prompt, and refactor weak prompts into strong ones.",
      practices: [
        { name: "Test-First (TDD)", desc: "Write output assertions before running a prompt so quality is objectively measurable." },
        { name: "Refactoring", desc: "Continuously refine vague ('weak') prompts into constrained, context-rich ('improved') prompts." },
        { name: "Pair Programming / Review", desc: "Human-in-the-loop verification pairs human judgment with AI generation." },
        { name: "Simple Design & Continuous Integration", desc: "Clean modular code with an instant in-browser test suite verifying every engine rule." }
      ]
    }
  }
};
