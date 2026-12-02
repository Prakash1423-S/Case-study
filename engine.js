/**
 * engine.js — Prompt Engineering Response, Evaluation, Answer-Grading & XP Assertion Engine
 * Implements:
 * - FDD Feature Decomposition (analyzePrompt, generateResponse, evaluateUserAnswer, runXpAssertions)
 * - ASD Speculate -> Collaborate -> Learn adaptive feedback loop
 * - XP Test-First assertion checks & prompt refactoring
 */

window.PromptEngine = (function () {
  "use strict";

  const NUMBER_WORDS = {
    one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10
  };

  function extractCount(text, keywordsRegex) {
    const lower = text.toLowerCase();
    // Match digit before keyword: "5 bullet", "3 quiz", "10 sql"
    const digitMatch = lower.match(new RegExp("(\\d+)\\s+(?:[a-z-]+\\s+){0,3}(" + keywordsRegex + ")", "i"));
    if (digitMatch) return parseInt(digitMatch[1], 10);

    // Match word number before keyword: "two everyday examples", "five scenario"
    const wordKeys = Object.keys(NUMBER_WORDS).join("|");
    const wordMatch = lower.match(new RegExp("\\b(" + wordKeys + ")\\s+(?:[a-z-]+\\s+){0,3}(" + keywordsRegex + ")", "i"));
    if (wordMatch) return NUMBER_WORDS[wordMatch[1]];

    return null;
  }

  function countWords(text) {
    return (text || "").trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * Scores a prompt across the 4 pillars from the Case Study Conclusion:
   * Clear Instructions, Context, Constraints, Evaluation.
   */
  function analyzePrompt(promptText, contextText) {
    const p = (promptText || "").trim();
    const c = (contextText || "").trim();
    const lower = p.toLowerCase();

    const actionVerbs = [
      "explain", "create", "answer", "generate", "summarize", "provide",
      "write", "list", "compare", "evaluate", "design", "draft", "convert",
      "extract", "rewrite", "analyze", "teach", "build", "quiz"
    ];
    const hasAction = actionVerbs.some(v => new RegExp("\\b" + v + "\\b", "i").test(lower));
    const clarityScore = p.length >= 25 && hasAction ? 25 : hasAction ? 18 : p.length >= 15 ? 10 : 4;

    const contextSignals = [
      "student", "class", "beginner", "customer", "policy", "shipment",
      "research", "business", "sql", "excel", "conference", "linkedin",
      "college", "developer", "manager", "non-technical", "using", "based on", "for "
    ];
    const hasPromptContext = contextSignals.some(s => lower.includes(s));
    const hasSuppliedContext = c.length > 10;
    const contextScore = (hasPromptContext && hasSuppliedContext) ? 25 : (hasPromptContext || hasSuppliedContext) ? 20 : 6;

    const constraintSignals = [
      /\d+\s*(word|bullet|point|example|question|step|day|char)/i,
      /\b(one|two|three|four|five|six|ten)\b/i,
      /\b(simple|polite|professional|engaging|formal|beginner|concise|only|preserving|step-by-step)\b/i
    ];
    const constraintHits = constraintSignals.filter(rx => rx.test(lower)).length;
    const constraintsScore = constraintHits >= 3 ? 25 : constraintHits === 2 ? 20 : constraintHits === 1 ? 12 : 4;

    const evalSignals = [
      "quiz", "answer", "missing", "verify", "facts", "statistics",
      "example", "scenario", "check", "checklist", "steps", "evaluate"
    ];
    const evalHits = evalSignals.filter(s => lower.includes(s)).length;
    const evaluationScore = evalHits >= 2 ? 25 : evalHits === 1 ? 18 : 7;

    const total = Math.min(100, clarityScore + contextScore + constraintsScore + evaluationScore);

    const suggestions = [];
    if (clarityScore < 25) suggestions.push("Start with a clear action verb (e.g., Explain, Summarize, Generate, Answer) and specific task goal.");
    if (contextScore < 20) suggestions.push("Add audience or source context (e.g., 'for a Class 8 student' or supply policy/data in Context).");
    if (constraintsScore < 20) suggestions.push("Add measurable constraints (word limit, bullet count, tone, or 'using only provided data').");
    if (evaluationScore < 18) suggestions.push("Include verification cues (examples, quiz questions, or 'state when information is missing').");

    // Build an XP-refactored version if score < 85
    const refactoredPrompt = total >= 85
      ? p
      : `${hasAction ? p.replace(/[.!?]+$/, "") : "Explain and structure " + p.replace(/[.!?]+$/, "")} for a target beginner audience in simple, clear language with 2 real-world examples, strict factual accuracy, and 2 self-check quiz questions (explicitly state if any context is missing).`;

    return {
      score: total,
      grade: total >= 85 ? "Strong (Production-Ready)" : total >= 60 ? "Moderate (Needs Constraints)" : "Weak (Too Vague)",
      pillars: {
        clarity: clarityScore,
        context: contextScore,
        constraints: constraintsScore,
        evaluation: evaluationScore
      },
      suggestions,
      refactoredPrompt
    };
  }

  /**
   * Builds dynamic XP assertions from prompt constraints + optional preset assertions
   */
  function inferXpAssertions(promptText, presetAssertions) {
    if (Array.isArray(presetAssertions) && presetAssertions.length > 0) {
      return presetAssertions;
    }
    const assertions = [];
    const lower = (promptText || "").toLowerCase();

    const bullets = extractCount(lower, "bullet|bullets|point|points");
    if (bullets) {
      assertions.push({ id: "dyn-bullets", label: `Contains ${bullets} bullet points`, type: "bulletCount", exact: bullets });
    }
    const words = extractCount(lower, "word|words");
    if (words) {
      assertions.push({ id: "dyn-words", label: `Within ~${words} words limit`, type: "maxWords", max: Math.round(words * 1.15) });
    }
    const quizzes = extractCount(lower, "quiz|question|questions");
    if (quizzes) {
      assertions.push({ id: "dyn-quiz", label: `Includes ${quizzes} questions`, type: "quizCount", min: quizzes });
    }
    const examples = extractCount(lower, "example|examples");
    if (examples) {
      assertions.push({ id: "dyn-examples", label: `Includes ${examples} examples`, type: "minCount", pattern: "Example", min: examples });
    }
    if (lower.includes("missing")) {
      assertions.push({ id: "dyn-missing", label: "Explicitly notes missing info", type: "containsAny", values: ["missing", "not provided", "confirm", "need"] });
    }
    if (assertions.length === 0) {
      assertions.push({ id: "dyn-structured", label: "Structured & non-empty response", type: "minWords", min: 35 });
    }
    return assertions;
  }

  function runXpAssertions(outputText, assertions) {
    const text = outputText || "";
    const lower = text.toLowerCase();

    return (assertions || []).map(a => {
      let passed = false;
      let detail = "";

      if (a.type === "containsAny") {
        const matched = a.values.filter(v => lower.includes(v.toLowerCase()));
        passed = matched.length > 0;
        detail = passed ? `Matched: ${matched.slice(0, 3).join(", ")}` : `Expected one of: ${a.values.join(", ")}`;
      } else if (a.type === "containsBoth") {
        const missing = a.values.filter(v => !lower.includes(v.toLowerCase()));
        passed = missing.length === 0;
        detail = passed ? `Verified all: ${a.values.join(" & ")}` : `Missing: ${missing.join(", ")}`;
      } else if (a.type === "minCount") {
        const matches = text.match(new RegExp(a.pattern, "gi")) || [];
        passed = matches.length >= a.min;
        detail = `Found ${matches.length} / required ≥ ${a.min}`;
      } else if (a.type === "quizCount") {
        const qMatches = text.match(/(?:^|\n)\s*(?:Q\d+|Question\s*\d+|\d+\.)\s+[^\n]+\?/gim) || [];
        passed = qMatches.length >= a.min;
        detail = `Detected ${qMatches.length} questions / required ≥ ${a.min}`;
      } else if (a.type === "bulletCount") {
        const bMatches = text.match(/(?:^|\n)\s*[-•*]\s+/g) || [];
        passed = bMatches.length === a.exact;
        detail = `Found ${bMatches.length} bullets / expected ${a.exact}`;
      } else if (a.type === "maxWords") {
        const wc = countWords(text);
        passed = wc <= a.max;
        detail = `${wc} words / max ${a.max}`;
      } else if (a.type === "minWords") {
        const wc = countWords(text);
        passed = wc >= a.min;
        detail = `${wc} words / min ${a.min}`;
      }

      return { id: a.id, label: a.label, passed, detail };
    });
  }

  /**
   * Generates rich, domain-accurate responses for Case Studies 1-5, Practical Prompts 1-10,
   * and arbitrary custom prompts, including interactive questions the user can answer!
   */
  function generateResponse(promptText, contextText, options) {
    const opts = options || {};
    const prompt = (promptText || "").trim();
    const context = (contextText || "").trim();
    const lower = prompt.toLowerCase();

    let title = "Generated Structured Output";
    let domain = "General Prompt Engineering";
    let body = "";
    let interactiveQuestions = [];
    let suggestedPrompts = [];

    // 1. Case Study 1 — Photosynthesis
    if (lower.includes("photosynthesis")) {
      domain = "Case Study 1 — Educational Assistant";
      title = "Photosynthesis Explained for Class 8";
      body = [
        "### How Plants Make Their Own Food (Photosynthesis)",
        "",
        "Think of a green leaf as a tiny solar-powered kitchen! **Photosynthesis** is the process by which green plants use **sunlight**, **water**, and **carbon dioxide** to make their own food (glucose) and release **oxygen** into the air.",
        "",
        "**The 4 Key Ingredients:**",
        "- **Sunlight:** The energy source (like electricity for a stove).",
        "- **Chlorophyll:** The green pigment inside leaves that traps sunlight.",
        "- **Water (H₂O):** Absorbed by roots from the soil.",
        "- **Carbon Dioxide (CO₂):** Taken in through tiny leaf pores called *stomata*.",
        "",
        "**Everyday Examples:**",
        "- **Example 1 (Solar Kitchen on Your Balcony):** A potted tulsi or money plant on a sunny windowsill stays green and grows new leaves because sunlight powers its food-making; if kept in a dark cupboard for days, its leaves turn pale and droop.",
        "- **Example 2 (Fresh Air Under a Shade Tree):** Sitting under a neem or mango tree feels refreshing on a sunny afternoon because the tree absorbs carbon dioxide and releases oxygen while cooling the air.",
        "",
        "### Quick Check Quiz (3 Questions)",
        "1. Which green pigment inside plant leaves captures sunlight?",
        "2. What are the two raw materials (besides sunlight) that a plant needs to make glucose?",
        "3. Why does a healthy indoor plant weaken if placed inside a completely dark room?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-photo-1",
          question: "Which green pigment inside plant leaves captures sunlight?",
          keywords: ["chlorophyll"],
          modelAnswer: "Chlorophyll — the green pigment in chloroplasts that absorbs sunlight."
        },
        {
          id: "q-photo-2",
          question: "What are the two raw materials (besides sunlight) that a plant needs to make glucose?",
          keywords: ["water", "carbon dioxide", "co2", "h2o"],
          modelAnswer: "Water (absorbed by roots) and Carbon Dioxide (taken in through stomata)."
        },
        {
          id: "q-photo-3",
          question: "Why does a healthy indoor plant weaken if placed inside a completely dark room?",
          keywords: ["sunlight", "light", "energy", "food", "glucose", "photosynthesis"],
          modelAnswer: "Without sunlight, chlorophyll cannot capture energy to perform photosynthesis and produce food."
        }
      ];
      suggestedPrompts = [
        "Explain cellular respiration as the reverse of photosynthesis in 4 simple steps.",
        "Ask me a real-life application question about stomata and watering plants.",
        "Rewrite the photosynthesis explanation for a Class 5 student in 100 words."
      ];
    }
    // 2. Case Study 1 — Machine Learning
    else if (lower.includes("machine learning")) {
      domain = "Case Study 1 — Educational Assistant";
      title = "Step-by-Step Guide to Machine Learning";
      body = [
        "### Machine Learning for Beginners (Step-by-Step)",
        "",
        "Instead of writing strict `if-else` rules for every situation, **Machine Learning (ML)** lets a computer *learn patterns from examples* and make predictions on new data.",
        "",
        "- **Step 1 — Collect Examples (Data):** Gather past examples with known outcomes (e.g., thousands of emails labeled *Spam* or *Not Spam*).",
        "- **Step 2 — Clean & Prepare Data:** Remove duplicates and turn words or numbers into clean features the computer can measure.",
        "- **Step 3 — Train the Model:** An algorithm scans the examples and adjusts internal weights to recognize patterns (like suspicious links or 'Win Free Prize!').",
        "- **Step 4 — Test & Evaluate:** Check accuracy on unseen test examples it has never studied before.",
        "- **Step 5 — Predict on Real Inputs:** Deploy the model so it automatically classifies brand-new incoming emails.",
        "",
        "**Short Real-World Example (Email Spam Filter):**",
        "Your inbox learns from millions of emails users marked as spam. When a new message arrives saying *'Urgent: Claim your lottery prize now!'*, the trained ML model spots familiar spam patterns and routes it straight to the Spam folder without a programmer hardcoding every scam phrase.",
        "",
        "### Check Your Understanding (2 Questions)",
        "1. How is Machine Learning different from traditional rule-based programming?",
        "2. Why do we test an ML model on *unseen* data instead of the training data?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-ml-1",
          question: "How is Machine Learning different from traditional rule-based programming?",
          keywords: ["pattern", "data", "example", "learn", "rule"],
          modelAnswer: "Traditional code uses explicit human-written rules, whereas ML learns patterns directly from labeled examples."
        },
        {
          id: "q-ml-2",
          question: "Why do we test an ML model on unseen data instead of the training data?",
          keywords: ["generalize", "memoriz", "overfit", "new", "real", "accuracy"],
          modelAnswer: "To verify the model actually learned general patterns rather than just memorizing training examples."
        }
      ];
      suggestedPrompts = [
        "Explain Supervised vs Unsupervised Learning with 2 everyday examples.",
        "Give a real-world example of Machine Learning in healthcare.",
        "Quiz me with 3 beginner questions on Machine Learning workflows."
      ];
    }
    // 3. Case Study 2 — Refund Policy Query
    else if (lower.includes("refund")) {
      domain = "Case Study 2 — Customer Support";
      title = "Policy-Grounded Refund Response";
      const policyContext = context || "Policy: Refunds are allowed within 14 days of delivery for unopened items with a receipt. Digital downloads are non-refundable. Missing info: Order ID and item condition.";
      body = [
        "### Draft Customer Support Reply (Strictly Policy-Grounded)",
        "",
        "Dear Customer,",
        "",
        "Thank you for reaching out regarding your refund request. Based on our official return policy:",
        "- **Physical items** are eligible for a full refund within **14 days of delivery**, provided they remain **unopened** and are accompanied by a valid **receipt**.",
        "- **Digital downloads** are **non-refundable**.",
        "",
        "**Missing Information Needed to Proceed:**",
        "To verify your eligibility under this policy, the following details are currently missing from your message:",
        "1. Your **Order ID / Receipt** (to confirm purchase and the 14-day delivery window).",
        "2. Confirmation of whether the item is a **physical unopened product** or a **digital download**.",
        "",
        "Please reply with these details so we can review your request promptly.",
        "",
        "*Grounding Note:* Checked against supplied context (`" + policyContext.slice(0, 110) + (policyContext.length > 110 ? "..." : "") + "`). No unverified timelines or exceptions were invented."
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-cs2-1",
          question: "Customer Follow-up Simulation: Imagine the customer replies 'My Order ID is #ORD-4821, delivered 5 days ago, box is unopened, and I have the receipt.' Should we approve the refund? Why?",
          keywords: ["yes", "approve", "14", "unopened", "receipt", "eligible"],
          modelAnswer: "Yes! Delivered 5 days ago (within 14 days), unopened, and has a receipt — all policy conditions are met."
        }
      ];
      suggestedPrompts = [
        "Customer asks for a refund on an e-book purchased 2 days ago. Reply using only the policy.",
        "Generate a polite response for a delayed delivery complaint using supplied shipment details.",
        "List 3 risks if an AI support bot ignores the 'state when information is missing' constraint."
      ];
    }
    // 4. Case Study 2 — Delayed Delivery
    else if (lower.includes("delay") || lower.includes("delivery") || lower.includes("shipment")) {
      domain = "Case Study 2 — Customer Support";
      title = "Empathetic Delayed Delivery Reply";
      body = [
        "### Polite Customer Support Response",
        "",
        "Dear Customer,",
        "",
        "We sincerely apologize for the delay in delivering your order **#SHP-9042**. We understand how frustrating waiting for a delayed shipment can be and appreciate your patience.",
        "",
        "**Updated Shipment Details:**",
        "- **Order ID:** #SHP-9042",
        "- **Carrier & Tracking:** SwiftPost (`SP9042IN`)",
        "- **Original ETA:** Dec 1",
        "- **Updated ETA:** **Dec 4** (due to a weather delay at the regional hub)",
        "",
        "Your package is actively moving through SwiftPost's network, and you can track live updates using tracking number `SP9042IN`. If there is anything else we can assist you with in the meantime, please reply to this message.",
        "",
        "Warm regards,  \nCustomer Care Team",
        "",
        "### Support Agent Verification Question",
        "1. Why is including the tracking ID and reason for delay important in customer support prompts?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-del-1",
          question: "Why is including the tracking ID and specific reason for delay important in customer support prompts?",
          keywords: ["trust", "transparen", "accurate", "hallucinat", "verify", "context"],
          modelAnswer: "It builds customer trust through transparency and prevents the AI from inventing fake dates or excuses."
        }
      ];
      suggestedPrompts = [
        "Answer a customer refund query using only the provided policy and state when information is missing.",
        "Convert the delayed delivery reply into a polite 150-character SMS notification.",
        "Draft an internal escalation note for the logistics team about Order #SHP-9042."
      ];
    }
    // 5. Case Study 3 — 5-Bullet Research Summary
    else if ((lower.includes("summarize") || lower.includes("summary")) && (lower.includes("research") || lower.includes("bullet") || lower.includes("article"))) {
      domain = "Case Study 3 — Document Summarization";
      title = "5-Bullet Factual Research Summary";
      body = [
        "### Research Article Summary (5 Factual Bullet Points)",
        "",
        "- **Study Scope & Adoption Growth:** A 2025 study of **1,200 urban commuters** reported that hybrid electric vehicle (EV) adoption increased by **34% year-over-year**.",
        "- **Operating Cost Advantage:** Average per-kilometer charging costs were **62% lower** than comparable petrol expenses.",
        "- **Battery Sustainability:** Improved closed-loop recycling processes achieved an **89% battery material recovery rate**.",
        "- **Primary Consumer Barrier:** Despite cost savings, **41% of surveyed commuters** cited range anxiety as their top hesitation.",
        "- **Policy Impact:** Targeted government purchase rebates reduced buyer hesitation by **27%**.",
        "",
        "### Comprehension Check (2 Questions)",
        "1. According to the summary, what percentage of commuters cited range anxiety as the top barrier?",
        "2. Why must a human reviewer still cross-check percentages like 34% and 62% against the original PDF?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-sum-1",
          question: "According to the summary, what percentage of commuters cited range anxiety as the top barrier?",
          keywords: ["41", "41%"],
          modelAnswer: "41% of surveyed commuters cited range anxiety as their top barrier."
        },
        {
          id: "q-sum-2",
          question: "Why must a human reviewer still cross-check percentages like 34% and 62% against the original paper?",
          keywords: ["accuracy", "hallucinat", "error", "verify", "misread", "fact"],
          modelAnswer: "Models can occasionally misattribute or round statistics, so human verification ensures factual fidelity."
        }
      ];
      suggestedPrompts = [
        "Provide an executive summary of a business report in 150 words.",
        "Extract all numbers from the research summary into a clean Markdown comparison list.",
        "Summarize the same findings in 3 bullets for a city transport policy brief."
      ];
    }
    // 6. Case Study 3 — Executive Summary (150 words)
    else if (lower.includes("executive summary") || lower.includes("business report") || lower.includes("150 word")) {
      domain = "Case Study 3 — Document Summarization";
      title = "Executive Summary (~150 Words)";
      body = [
        "### Q3 Business Performance Executive Summary",
        "",
        "In Q3, total company revenue rose 18% to $4.2M, propelled primarily by a 24% surge in SaaS subscription growth. Operational efficiency gains lifted operating margin from 14% to 17%, while customer churn declined favorably to 2.8%, demonstrating stronger product retention and account health across mid-market segments.",
        "",
        "Despite strong top-line momentum, cloud infrastructure expenditure increased by 15% over the quarter, representing the primary margin risk if usage scales faster than seat expansion. Engineering and finance teams have initiated workload right-sizing to curb unbudgeted compute growth.",
        "",
        "For Q4, leadership will prioritize two strategic initiatives: automating enterprise customer onboarding to accelerate time-to-value and executing cloud cost optimization across high-traffic services. Achieving both milestones will protect operating margins while sustaining projected double-digit subscription growth heading into the new fiscal year.",
        "",
        "*(Word count: ~132 words — concise, management-focused, within the 150-word constraint.)*"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-exec-1",
          question: "Based on the executive summary, what is the primary financial risk going into Q4?",
          keywords: ["cloud", "infrastructure", "15%", "spend", "cost", "margin"],
          modelAnswer: "Cloud infrastructure expenditure rose 15%, creating a margin risk unless optimized."
        }
      ];
      suggestedPrompts = [
        "Summarize a research article into five bullet points preserving facts and statistics.",
        "Convert this executive summary into 3 board-meeting action items.",
        "Compress this executive summary further into a 50-word brief."
      ];
    }
    // 7. Case Study 4 — 10 Beginner SQL Interview Questions
    else if (lower.includes("sql")) {
      domain = "Case Study 4 — Data Analyst Interview Prep";
      title = "10 Beginner SQL Interview Questions & Answers";
      body = [
        "### 10 Beginner SQL Interview Questions with Answers",
        "",
        "**Q1. What is the difference between `WHERE` and `HAVING`?**  \n`WHERE` filters individual rows *before* grouping, while `HAVING` filters aggregated groups *after* `GROUP BY`.",
        "**Q2. What does `SELECT DISTINCT` do?**  \nIt removes duplicate rows and returns only unique combinations of the selected columns.",
        "**Q3. Explain `INNER JOIN` vs `LEFT JOIN`.**  \n`INNER JOIN` returns only matching rows in both tables; `LEFT JOIN` returns all rows from the left table plus matching rows from the right (or `NULL`).",
        "**Q4. How do you count total rows vs non-null values in a column?**  \n`COUNT(*)` counts all rows including `NULL`s; `COUNT(column_name)` counts only non-`NULL` values.",
        "**Q5. How do you check for `NULL` values in SQL?**  \nUse `IS NULL` or `IS NOT NULL` (never `= NULL`, because `NULL` represents unknown).",
        "**Q6. What is the purpose of `GROUP BY`?**  \nIt groups rows sharing a column value so aggregate functions (`SUM`, `AVG`, `COUNT`) compute per group.",
        "**Q7. How does `ORDER BY` sort results by default?**  \nAscending (`ASC`) order by default; add `DESC` for descending order.",
        "**Q8. What is the difference between `DELETE` and `TRUNCATE`?**  \n`DELETE` removes selected rows (can use `WHERE`, logged row-by-row); `TRUNCATE` quickly removes all rows from a table.",
        "**Q9. What is a Primary Key?**  \nA column (or set of columns) that uniquely identifies each row in a table and cannot be `NULL`.",
        "**Q10. Write a query to find the top 5 highest-paid employees.**  \n`SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 5;`",
        "",
        "### Practice Mock Interview (Answer Below!)",
        "1. Interviewer asks: If you want to find departments whose *average salary* exceeds 60,000, should you use `WHERE` or `HAVING`? Explain why."
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-sql-1",
          question: "Interviewer asks: To find departments whose average salary exceeds 60,000, should you use WHERE or HAVING? Explain why.",
          keywords: ["having", "group", "aggregat", "after", "avg"],
          modelAnswer: "Use HAVING because AVG(salary) is an aggregate computed after GROUP BY; WHERE cannot filter aggregate results."
        }
      ];
      suggestedPrompts = [
        "Create five scenario-based data analytics interview questions covering Excel and visualization.",
        "Give me 3 intermediate SQL questions on window functions (RANK and ROW_NUMBER).",
        "Quiz me on SQL JOINs with a small Customers & Orders table example."
      ];
    }
    // 8. Case Study 4 — Excel & Data Visualization Scenarios
    else if (lower.includes("excel") || lower.includes("visualization") || lower.includes("analytics") || lower.includes("scenario")) {
      domain = "Case Study 4 — Data Analyst Interview Prep";
      title = "5 Scenario-Based Excel & Visualization Questions";
      body = [
        "### 5 Scenario-Based Data Analytics Interview Questions",
        "",
        "- **Scenario 1 (Excel Lookup & Missing Keys):** You have a `Sales` sheet (50,000 rows) and a `Products` sheet, and `VLOOKUP` fails because the Product ID is in column D instead of column A. How would you solve this using `XLOOKUP` or `INDEX-MATCH`, and handle missing IDs cleanly?",
        "- **Scenario 2 (PivotTable Anomalies):** Your manager notices a regional total in a PivotTable looks inflated because duplicate order lines were imported. How do you audit duplicates in Excel without altering raw source history?",
        "- **Scenario 3 (Chart Selection):** You need to show *monthly revenue trend over 24 months* alongside *regional contribution*. Which chart pair avoids clutter better than a 3D pie chart, and why?",
        "- **Scenario 4 (Misleading Axes):** A stakeholder asks you to start a bar chart's Y-axis at 95% instead of 0% to make a 2% improvement look dramatic. How do you respond professionally?",
        "- **Scenario 5 (Executive KPI Dashboard):** You are designing a one-screen dashboard for a retail VP. Which 4 KPIs do you place top-left and how do you use color sparingly for alerts?",
        "",
        "### Try Answering Scenario 4!",
        "1. In Scenario 4, why is starting a bar chart Y-axis at 95% instead of 0% misleading, and what alternative chart or annotation could you suggest?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-viz-1",
          question: "In Scenario 4, why is starting a bar chart Y-axis at 95% instead of 0% misleading, and what alternative could you suggest?",
          keywords: ["zero", "0", "exaggerate", "proportion", "bar", "line", "label"],
          modelAnswer: "Bar length encodes magnitude from zero; truncating exaggerates a 2% shift visually. Use a zero-baseline bar or a line chart with clear data labels."
        }
      ];
      suggestedPrompts = [
        "Generate 10 beginner SQL interview questions with answers.",
        "List a 5-step checklist to clean a messy CSV sales dataset before building a dashboard.",
        "Ask me a scenario question about PivotTables and calculated fields."
      ];
    }
    // 9. Case Study 5 — Conference Introduction
    else if (lower.includes("conference") || (lower.includes("introduction") && lower.includes("innovation"))) {
      domain = "Case Study 5 — Content Generation";
      title = "Technology Conference Introduction";
      body = [
        "### Formal Conference Opening Introduction",
        "",
        "Good morning, distinguished guests, researchers, engineers, and industry leaders. Welcome to the **Annual FutureTech Summit**.",
        "",
        "Today, we gather at a pivotal moment where breakthroughs in artificial intelligence, cloud systems, and human-centered design are reshaping every industry. Yet **innovation** alone never scales in isolation—it thrives through **collaboration** across disciplines, classrooms, startups, and global communities.",
        "",
        "Over the next two days, our sessions are designed not merely to showcase what technology can build, but to spark shared problem-solving, open dialogue, and responsible progress. Let us question boldly, share generously, and build the future together. Welcome to the summit!",
        "",
        "### Content Evaluation Check",
        "1. Which two core themes from the prompt were emphasized in the speech?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-conf-1",
          question: "Which two core themes were required and emphasized in the conference speech?",
          keywords: ["innovation", "collaboration"],
          modelAnswer: "Innovation and Collaboration."
        }
      ];
      suggestedPrompts = [
        "Create a LinkedIn post announcing a college AI workshop in an engaging tone.",
        "Shorten this conference introduction into a 30-second MC script.",
        "Adapt this speech for a college student hackathon opening ceremony."
      ];
    }
    // 10. Case Study 5 — LinkedIn AI Workshop Post
    else if (lower.includes("linkedin") || lower.includes("workshop")) {
      domain = "Case Study 5 — Content Generation";
      title = "Engaging LinkedIn Announcement Post";
      body = [
        "### LinkedIn Post Draft",
        "",
        "Curious how AI tools actually respond so smartly—and why a small tweak in your prompt changes everything? 🚀",
        "",
        "We’re excited to announce our upcoming **College AI & Prompt Engineering Workshop** at the Campus Innovation Lab!",
        "",
        "Whether you're a beginner or already building projects, join us for a hands-on session where you’ll learn:",
        "- How to write clear, context-rich prompts that get reliable results",
        "- Real-world case studies in education, analytics, and software design",
        "- Live Q&A, guided exercises, and a participation certificate",
        "",
        "Seats are limited—tag a friend who should join and **Register today** via the campus portal link below!",
        "",
        "#AI #PromptEngineering #CollegeWorkshop #FutureSkills #TechLearning",
        "",
        "### Quick Social Copy Check",
        "1. What makes this post more engaging than a plain notice like 'AI workshop on Friday at 10 AM'?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-li-1",
          question: "What makes this LinkedIn post more engaging than a plain notice like 'AI workshop on Friday at 10 AM'?",
          keywords: ["hook", "question", "benefit", "bullet", "cta", "register", "hashtag"],
          modelAnswer: "It opens with a relatable hook question, highlights concrete student takeaways in scannable bullets, and ends with a clear Call to Action + hashtags."
        }
      ];
      suggestedPrompts = [
        "Write a professional introduction for a technology conference highlighting innovation and collaboration.",
        "Rewrite this LinkedIn post as a formal email invitation to college faculty.",
        "Create 3 attention-grabbing headline variations for this AI workshop."
      ];
    }
    // 11. Agile Methodologies (Scrum, FDD, ASD, XP) if user asks about them!
    else if (/\b(scrum|fdd|asd|xp|agile|feature-driven|extreme programming|adaptive software)\b/i.test(lower)) {
      domain = "Agile Engineering & Prompting (Scrum · FDD · ASD · XP)";
      title = "Agile Methodologies Applied to Prompt & App Engineering";
      body = [
        "### How Scrum, FDD, ASD, and XP Work Together",
        "",
        "- **Scrum (Iterative Sprints & Review):** Breaks work into prioritized Backlog Items across time-boxed Sprints (e.g., Sprint 1: Education, Sprint 2: Support) with a **Definition of Done** that enforces Human Review before completion.",
        "- **FDD (Feature-Driven Development):** Models the domain first (`data.js`), builds a structured Feature List (`<Action> <Result> <Object>`), and implements each prompt capability as a clean modular feature.",
        "- **ASD (Adaptive Software Development):** Runs a continuous **Speculate → Collaborate → Learn** cycle—you hypothesize a prompt, collaborate via Q&A and follow-ups, and learn from answer evaluation.",
        "- **XP (Extreme Programming):** Enforces **Test-First (TDD)** assertions on outputs (word count, bullet count, quiz count), continuous **Refactoring** of weak prompts into strong ones, and live automated tests.",
        "",
        "### Methodology Check Quiz (2 Questions)",
        "1. Which Agile methodology uses the 3-phase cycle **Speculate → Collaborate → Learn**?",
        "2. How does **XP (Extreme Programming)** verify prompt output quality before accepting a result?"
      ].join("\n");

      interactiveQuestions = [
        {
          id: "q-agile-1",
          question: "Which Agile methodology uses the 3-phase cycle Speculate -> Collaborate -> Learn?",
          keywords: ["asd", "adaptive"],
          modelAnswer: "ASD (Adaptive Software Development)."
        },
        {
          id: "q-agile-2",
          question: "How does XP (Extreme Programming) verify prompt output quality?",
          keywords: ["test", "tdd", "assertion", "refactor", "pair", "review"],
          modelAnswer: "Through Test-Driven Development (TDD) assertions, refactoring weak prompts, and pair/human review."
        }
      ];
      suggestedPrompts = [
        "Create a Scrum Sprint Retrospective with 4 questions for a student team.",
        "Give an FDD feature list for building a Customer Support AI assistant.",
        "Show an XP Red-Green-Refactor example for a weak prompt."
      ];
    }
    // 12. Practical Prompt / Custom Dynamic Generator (handles ANY arbitrary prompt!)
    else {
      const requestedBullets = extractCount(lower, "bullet|bullets|point|points|step|steps|item|items|tip|tips");
      const requestedQuestions = extractCount(lower, "quiz|question|questions");
      const requestedExamples = extractCount(lower, "example|examples");
      const wordLimit = extractCount(lower, "word|words");
      const isBeginner = /\b(beginner|simple|class \d+|kid|easy|non-technical|student)\b/i.test(lower);
      const topic = prompt
        .replace(/^(explain|create|write|generate|summarize|list|describe|tell me about|teach me|how to|what is)\s+/i, "")
        .replace(/\b(in \d+ words|into \w+ bullet points|for beginners|in simple language|with .*)$/i, "")
        .trim() || "your topic";

      domain = "Custom Adaptive Prompt Lab (ASD)";
      title = `Custom Response: ${topic.slice(0, 48)}${topic.length > 48 ? "..." : ""}`;

      const lines = [];
      lines.push(`### Structured Response for: "${topic}"`);
      lines.push("");
      if (context) {
        lines.push(`> **Context Grounding Applied:** Using your supplied context (*"${context.slice(0, 120)}${context.length > 120 ? "..." : ""}"*).`);
        lines.push("");
      }

      if (isBeginner) {
        lines.push(`**Beginner-Friendly Overview:** ${topic} becomes easy to understand when broken into clear building blocks—knowing *what problem it solves*, *how the steps connect*, and *how to verify the result*.`);
      } else {
        lines.push(`**Focused Overview:** Here is a task-specific breakdown of **${topic}**, structured for clarity, practical application, and easy human verification.`);
      }
      lines.push("");

      const bulletCount = requestedBullets ? Math.min(10, Math.max(2, requestedBullets)) : 4;
      const templates = [
        `**Core Concept & Purpose:** Define the primary goal of ${topic} and identify who benefits from it.`,
        `**Key Components & Inputs:** Gather accurate context, constraints, and real data before acting.`,
        `**Step-by-Step Execution:** Apply structured rules sequentially to produce consistent, repeatable outcomes.`,
        `**Quality & Edge-Case Check:** Watch for missing assumptions, ambiguous wording, or unverified claims.`,
        `**Practical Application:** Connect ${topic} to a real workflow to save time and reduce manual errors.`,
        `**Continuous Improvement (ASD/XP):** Review output quality, refine weak instructions, and re-test.`,
        `**Metrics & Verification:** Measure success using concrete targets (clarity, accuracy, length, completeness).`,
        `**Documentation & Reuse:** Save validated templates so teammates can reuse them reliably.`
      ];

      lines.push(`**Key Points (${bulletCount} structured items):**`);
      for (let i = 0; i < bulletCount; i++) {
        lines.push(`- ${templates[i % templates.length]}`);
      }
      lines.push("");

      if (requestedExamples || lower.includes("example")) {
        const exCount = requestedExamples ? Math.min(4, requestedExamples) : 2;
        lines.push("**Real-World Examples:**");
        for (let i = 1; i <= exCount; i++) {
          lines.push(`- **Example ${i}:** Applying ${topic} in a daily academic or workplace task by specifying audience, format, and verification rules upfront.`);
        }
        lines.push("");
      }

      const qCount = requestedQuestions ? Math.min(5, requestedQuestions) : 2;
      lines.push(`### Interactive Check Questions (${qCount})`);
      const q1 = `What specific context or constraint would make a prompt about "${topic.slice(0, 40)}" produce a more accurate output?`;
      const q2 = `Why is human review still necessary after generating an AI response on "${topic.slice(0, 40)}"?`;
      const q3 = `What is one real-world way you could test or verify this output using an XP assertion?`;

      const qPool = [
        {
          id: "q-cust-1",
          question: q1,
          keywords: ["audience", "format", "word", "context", "tone", "policy", "example", "constraint", "clear"],
          modelAnswer: "Specifying the target audience, format constraints (e.g., bullets/word count), and reference context improves accuracy."
        },
        {
          id: "q-cust-2",
          question: q2,
          keywords: ["error", "accuracy", "hallucinat", "verify", "relevance", "context", "fact", "human"],
          modelAnswer: "Because AI responses can contain subtle errors or miss real-world context, human review verifies accuracy and relevance."
        },
        {
          id: "q-cust-3",
          question: q3,
          keywords: ["count", "word", "bullet", "assert", "test", "check", "example"],
          modelAnswer: "Check measurable constraints automatically (like bullet count, word ceiling, or required keywords)."
        }
      ];

      for (let i = 0; i < qCount; i++) {
        const item = qPool[i % qPool.length];
        lines.push(`${i + 1}. ${item.question}`);
        interactiveQuestions.push(item);
      }

      if (wordLimit) {
        // Trim gently if a tight word limit was explicitly asked
        const wordsArr = lines.join("\n").split(/\s+/);
        if (wordsArr.length > wordLimit) {
          body = wordsArr.slice(0, wordLimit).join(" ") + "…\n\n*(Trimmed to respect your " + wordLimit + "-word constraint.)*";
        } else {
          body = lines.join("\n");
        }
      } else {
        body = lines.join("\n");
      }

      suggestedPrompts = [
        `Explain ${topic} to a Class 8 student in simple language with two everyday examples and three quiz questions.`,
        `Summarize ${topic} into five bullet points preserving key facts.`,
        `Create 3 scenario-based interview questions about ${topic}.`
      ];
    }

    const analysis = analyzePrompt(prompt, context);
    const assertions = inferXpAssertions(prompt, opts.presetAssertions);
    const xpResults = runXpAssertions(body, assertions);

    return {
      title,
      domain,
      prompt,
      context,
      output: body,
      wordCount: countWords(body),
      analysis,
      xpResults,
      interactiveQuestions,
      suggestedPrompts
    };
  }

  /**
   * Evaluates a user's answer to an interactive question and generates
   * an answer-based reply + adaptive follow-up prompt (ASD Learn phase).
   */
  function evaluateUserAnswer(userAnswer, questionObj) {
    const ans = (userAnswer || "").trim();
    if (!ans) {
      return {
        status: "empty",
        score: 0,
        reply: "Please type your answer first so I can evaluate it and adapt the next question for you!",
        followUpPrompt: null
      };
    }

    const lower = ans.toLowerCase();
    const keywords = questionObj.keywords || [];
    const matched = keywords.filter(k => lower.includes(k.toLowerCase()));
    const wordLen = countWords(ans);

    let status = "partial";
    let score = 50;
    let reply = "";

    if (matched.length >= 2 || (matched.length >= 1 && wordLen >= 5)) {
      status = "correct";
      score = 100;
      reply = [
        `✅ **Great Answer! (Matched key concept${matched.length > 1 ? "s" : ""}: ${matched.join(", ")})**`,
        `Your explanation shows clear understanding. **Reference Answer:** ${questionObj.modelAnswer}`,
        `*ASD Learn Step:* You're ready to try a deeper constraint or a new case study prompt!`
      ].join("\n\n");
    } else if (matched.length === 1 || wordLen >= 4) {
      status = "partial";
      score = 65;
      reply = [
        `🟡 **Partially Right — Good Direction!**`,
        `You touched on an important idea${matched.length ? ` (**${matched[0]}**)` : ""}, and you can make your answer sharper by explicitly connecting it to: **${questionObj.modelAnswer}**`,
        `*Hint:* Try including specific terms from the context or constraint.`
      ].join("\n\n");
    } else {
      status = "needs_review";
      score = 25;
      reply = [
        `🔴 **Needs Another Look (Learning Moment)**`,
        `Your answer ("${ans.slice(0, 80)}") missed the core concept tested here.`,
        `**Model Answer:** ${questionObj.modelAnswer}`,
        `Try summarizing that takeaway in one sentence, or test yourself with another prompt below!`
      ].join("\n\n");
    }

    return {
      status,
      score,
      matched,
      reply,
      followUpPrompt: status === "correct"
        ? "Ask me a harder scenario-based question on this topic."
        : "Explain this concept again in simpler words with one everyday example."
    };
  }

  /**
   * Generates a curated Prompt Challenge for "Ask Different Prompts" mode
   */
  function getPromptChallenges() {
    return [
      {
        id: "ch-1",
        title: "Challenge 1: Fix the Weak Educational Prompt",
        question: "The weak prompt is: 'Explain photosynthesis.' Rewrite or select a prompt with Audience, Examples, and Quiz constraints.",
        recommendedPrompt: "Explain photosynthesis to a Class 8 student in simple language with two everyday examples and three quiz questions.",
        hint: "Specify Class 8, simple language, 2 everyday examples, and 3 quiz questions."
      },
      {
        id: "ch-2",
        title: "Challenge 2: Prevent Customer Support Hallucination",
        question: "How should you prompt an AI to answer a refund question safely without making up store policies?",
        recommendedPrompt: "Answer a customer refund query using only the provided policy and state when information is missing.",
        hint: "Use 'using only the provided policy' and 'state when information is missing'."
      },
      {
        id: "ch-3",
        title: "Challenge 3: Enforce Strict Business Summarization",
        question: "A manager needs a fast Q3 report brief. Write a prompt that enforces brevity and management focus.",
        recommendedPrompt: "Provide an executive summary of a business report in 150 words.",
        hint: "Ask for an 'executive summary' and set an exact word limit (150 words)."
      },
      {
        id: "ch-4",
        title: "Challenge 4: Structured Interview Prep",
        question: "Ask for a targeted set of beginner SQL interview practice questions with solutions.",
        recommendedPrompt: "Generate 10 beginner SQL interview questions with answers.",
        hint: "Specify count (10), skill level (beginner), topic (SQL), and 'with answers'."
      }
    ];
  }

  return {
    analyzePrompt,
    inferXpAssertions,
    runXpAssertions,
    generateResponse,
    evaluateUserAnswer,
    getPromptChallenges,
    countWords
  };
})();
