/**
 * tests.js — XP (Extreme Programming) Automated Test Suite
 * Verifies domain data, prompt scoring, case study responses, dynamic constraint assertions,
 * and answer-based evaluation directly inside the browser.
 */

window.LabTests = (function () {
  "use strict";

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || "Assertion failed");
    }
  }

  function runAll() {
    const cases = [];

    function test(name, fn) {
      try {
        fn();
        cases.push({ name, passed: true, error: null });
      } catch (err) {
        cases.push({ name, passed: false, error: err.message });
      }
    }

    test("LAB_DATA contains 5 Case Studies and 10 Practical Prompts", () => {
      assert(window.LAB_DATA.caseStudies.length === 5, "Expected 5 case studies");
      assert(window.LAB_DATA.practicalPrompts.length === 10, "Expected 10 practical prompts");
      assert(window.LAB_DATA.agileMethodologies.scrum && window.LAB_DATA.agileMethodologies.fdd &&
        window.LAB_DATA.agileMethodologies.asd && window.LAB_DATA.agileMethodologies.xp, "Expected all 4 Agile frameworks");
    });

    test("PromptEngine.analyzePrompt scores improved prompt higher than weak prompt", () => {
      const weak = window.PromptEngine.analyzePrompt("Explain photosynthesis.", "");
      const strong = window.PromptEngine.analyzePrompt(
        "Explain photosynthesis to a Class 8 student in simple language with two everyday examples and three quiz questions.",
        "Curriculum: Class 8 science"
      );
      assert(strong.score > weak.score, `Expected strong (${strong.score}) > weak (${weak.score})`);
      assert(strong.score >= 85, `Expected strong score >= 85, got ${strong.score}`);
    });

    test("Case Study 1 (Photosynthesis) passes all preset XP assertions", () => {
      const p1 = window.LAB_DATA.caseStudies[0].prompts[0];
      const res = window.PromptEngine.generateResponse(p1.prompt, p1.contextSample, { presetAssertions: p1.xpAssertions });
      assert(res.xpResults.every(r => r.passed), "Not all Photosynthesis XP assertions passed");
      assert(res.interactiveQuestions.length === 3, "Expected 3 interactive quiz questions");
    });

    test("Case Study 2 (Refund) cites policy and explicitly flags missing info", () => {
      const p1 = window.LAB_DATA.caseStudies[1].prompts[0];
      const res = window.PromptEngine.generateResponse(p1.prompt, p1.contextSample, { presetAssertions: p1.xpAssertions });
      assert(res.xpResults.every(r => r.passed), "Refund policy assertions failed");
    });

    test("Case Study 3 (5-Bullet Research Summary) produces exact 5 bullets with stats", () => {
      const p1 = window.LAB_DATA.caseStudies[2].prompts[0];
      const res = window.PromptEngine.generateResponse(p1.prompt, p1.contextSample, { presetAssertions: p1.xpAssertions });
      assert(res.xpResults.every(r => r.passed), "5-bullet summary assertions failed");
    });

    test("Case Study 3 (150-Word Executive Summary) obeys <= 165 word limit", () => {
      const p2 = window.LAB_DATA.caseStudies[2].prompts[1];
      const res = window.PromptEngine.generateResponse(p2.prompt, p2.contextSample, { presetAssertions: p2.xpAssertions });
      assert(res.xpResults.every(r => r.passed), "Executive summary word limit assertion failed");
    });

    test("Case Study 4 (10 SQL Questions) generates 10 numbered Q&As", () => {
      const p1 = window.LAB_DATA.caseStudies[3].prompts[0];
      const res = window.PromptEngine.generateResponse(p1.prompt, p1.contextSample, { presetAssertions: p1.xpAssertions });
      assert(res.xpResults.every(r => r.passed), "10 SQL questions assertion failed");
    });

    test("Case Study 5 (Conference Intro & LinkedIn Post) satisfy theme and CTA assertions", () => {
      const p1 = window.LAB_DATA.caseStudies[4].prompts[0];
      const p2 = window.LAB_DATA.caseStudies[4].prompts[1];
      const r1 = window.PromptEngine.generateResponse(p1.prompt, p1.contextSample, { presetAssertions: p1.xpAssertions });
      const r2 = window.PromptEngine.generateResponse(p2.prompt, p2.contextSample, { presetAssertions: p2.xpAssertions });
      assert(r1.xpResults.every(r => r.passed), "Conference intro assertions failed");
      assert(r2.xpResults.every(r => r.passed), "LinkedIn post assertions failed");
    });

    test("PromptEngine.evaluateUserAnswer responds accurately based on user's answer", () => {
      const q = {
        id: "t1",
        question: "Which green pigment captures sunlight?",
        keywords: ["chlorophyll"],
        modelAnswer: "Chlorophyll"
      };
      const good = window.PromptEngine.evaluateUserAnswer("Chlorophyll inside leaves captures sunlight.", q);
      const empty = window.PromptEngine.evaluateUserAnswer("   ", q);
      const wrong = window.PromptEngine.evaluateUserAnswer("nitrogen gas", q);
      assert(good.status === "correct" && good.score === 100, "Expected correct evaluation");
      assert(empty.status === "empty", "Expected empty status");
      assert(wrong.status === "needs_review", "Expected needs_review status");
    });

    test("Custom arbitrary prompt respects dynamic bullet & question constraints", () => {
      const res = window.PromptEngine.generateResponse(
        "Explain Cloud Computing for beginners in 3 bullet points with 2 quiz questions.",
        "Audience: College freshmen"
      );
      assert(res.xpResults.every(r => r.passed), "Dynamic custom constraints failed: " + JSON.stringify(res.xpResults));
      assert(res.interactiveQuestions.length === 2, "Expected 2 interactive quiz questions");
    });

    const passedCount = cases.filter(c => c.passed).length;
    return {
      total: cases.length,
      passed: passedCount,
      failed: cases.length - passedCount,
      cases
    };
  }

  return { runAll };
})();
