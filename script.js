const moduleLabel = document.getElementById("module-label");
const moduleTitle = document.getElementById("module-title");
const moduleDescription = document.getElementById("module-description");
const moduleContent = document.getElementById("module-content");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const homeButton = document.getElementById("home-button");
const backButton = document.getElementById("back-button");
const nextButton = document.getElementById("next-button");
const completeButton = document.getElementById("complete-button");
const accessForm = document.getElementById("access-form");
const passwordInput = document.getElementById("course-password");
const accessError = document.getElementById("access-error");
const logoutButton = document.getElementById("logout-button");

// This front-end password gate is for simple classroom access control only. For stronger protection, use hosting-level password protection or real authentication.
const CLASS_PASSWORD = "Q9course2027";
const accessSessionKey = "edexcel-q9-course-access";
const progressKey = "edexcel-section-c-progress";
const draftPrefix = "edexcel-topic-draft-";
let currentModuleIndex = 0;
let moduleCompleted = {};
let selectedTopicId = null;
let courseHasRendered = false;

function hasCourseAccess() {
  return sessionStorage.getItem(accessSessionKey) === "granted";
}

function showAccessScreen() {
  document.body.classList.add("access-locked");
  if (passwordInput) passwordInput.value = "";
  if (accessError) accessError.textContent = "";
  if (passwordInput) passwordInput.focus();
}

function showCourse() {
  document.body.classList.remove("access-locked");
  if (!courseHasRendered) {
    loadProgress();
    renderModule();
    courseHasRendered = true;
  }
}

function handleAccessSubmit(event) {
  event.preventDefault();
  if (passwordInput.value === CLASS_PASSWORD) {
    sessionStorage.setItem(accessSessionKey, "granted");
    accessError.textContent = "";
    passwordInput.value = "";
    showCourse();
    return;
  }
  accessError.textContent = "Incorrect password. Please ask your teacher for the class password.";
  passwordInput.value = "";
  passwordInput.focus();
}

function logOutOfCourse() {
  sessionStorage.removeItem(accessSessionKey);
  showAccessScreen();
}

function loadProgress() {
  const saved = localStorage.getItem(progressKey);
  if (!saved) {
    return;
  }

  try {
    const data = JSON.parse(saved);
    if (Array.isArray(data.completed)) {
      moduleCompleted = Object.fromEntries(data.completed.map((id) => [id, true]));
    } else if (data.moduleCompleted) {
      moduleCompleted = data.moduleCompleted;
    }

    if (typeof data.currentModuleIndex === "number") {
      currentModuleIndex = Math.min(Math.max(0, data.currentModuleIndex), modules.length - 1);
    }
  } catch (error) {
    console.warn("Unable to load saved progress", error);
  }
}

function saveProgress() {
  const completed = Object.keys(moduleCompleted).filter((id) => moduleCompleted[id]);
  localStorage.setItem(progressKey, JSON.stringify({ currentModuleIndex, completed }));
}

function getCompletedCount() {
  return modules.filter((module) => moduleCompleted[module.id]).length;
}

function updateProgressUI() {
  const completedCount = getCompletedCount();
  const percent = modules.length === 0 ? 0 : Math.round((completedCount / modules.length) * 100);
  progressText.textContent = `${percent}% complete`;
  progressFill.style.width = `${percent}%`;
}

function setButtonStates() {
  backButton.disabled = currentModuleIndex === 0;
  const isFinalModule = currentModuleIndex === modules.length - 1;
  nextButton.disabled = false;
  nextButton.textContent = isFinalModule ? "Finish Course" : "Next";
  completeButton.textContent = moduleCompleted[modules[currentModuleIndex].id] ? "Mark as Incomplete" : "Mark as Complete";
}

function showCourseCompletionMessage() {
  moduleCompleted["guided-practice"] = true;
  saveProgress();
  updateProgressUI();
  setButtonStates();
  let message = document.getElementById("global-course-completion-message");
  if (!message) {
    message = document.createElement("p");
    message.id = "global-course-completion-message";
    message.className = "course-completion-message";
    message.textContent = "You have completed the Q9 Discursive Writing Course. You can now return to any topic, rewrite your essay, or use the checklist to improve your final answer.";
    moduleContent.appendChild(message);
  }
  message.classList.remove("hidden");
}

function buildSectionBlock(title, text, list) {
  const section = document.createElement("section");
  section.className = "section-block";
  section.innerHTML = `<h3 class="section-heading">${title}</h3>`;

  if (text) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    section.appendChild(paragraph);
  }

  if (Array.isArray(list)) {
    const ul = document.createElement("ul");
    list.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    section.appendChild(ul);
  }

  return section;
}

function buildWelcomeModule(module) {
  const welcomeGrid = document.createElement("div");
  welcomeGrid.className = "welcome-grid";

  const introCard = document.createElement("section");
  introCard.className = "welcome-card welcome-intro";
  introCard.innerHTML = `
    <h3>Start here</h3>
    <p>${module.identity ? `<strong>${module.identity}</strong><br>` : ""}${module.intro}</p>
    ${module.promise ? `<p class="small-copy"><strong>Course promise:</strong> ${module.promise}</p>` : ""}
    <p class="small-copy"><strong>Note:</strong> This course is built from the uploaded Edexcel Language B Q9 discursive-writing resources, including Band 9 model answers, weak-to-strong examples, and examiner-style annotations.</p>
  `;
  welcomeGrid.appendChild(introCard);

  const targetCard = document.createElement("section");
  targetCard.className = "welcome-card welcome-target";
  targetCard.innerHTML = `
    <h3>${module.target.title}</h3>
    <div class="target-grid">
      ${module.target.items.map((item) => `<div class="target-item">${item}</div>`).join("")}
    </div>
    <p class="target-note">${module.target.note}</p>
  `;
  welcomeGrid.appendChild(targetCard);

  const roadmapCard = document.createElement("section");
  roadmapCard.className = "welcome-card welcome-roadmap";
  roadmapCard.innerHTML = `
    <h3>Course journey</h3>
    <div class="roadmap-grid">
      ${module.roadmap
        .map(
          (step) => `<div class="roadmap-step"><div class="roadmap-step-number">${step.number}</div><div>${step.label}</div></div>`
        )
        .join("")}
    </div>
  `;
  welcomeGrid.appendChild(roadmapCard);

  const outcomeCard = document.createElement("section");
  outcomeCard.className = "welcome-card welcome-outcomes";
  outcomeCard.innerHTML = `
    <h3>By the end of this course, you will be able to:</h3>
    <div class="outcomes-grid">
      ${module.outcomes.map((item) => `<div class="outcome-item">${item}</div>`).join("")}
    </div>
  `;
  welcomeGrid.appendChild(outcomeCard);

  const starterCard = document.createElement("section");
  starterCard.className = "welcome-card welcome-starter";
  starterCard.innerHTML = `
    <h3>Starter self-check</h3>
    <div class="checkboxes-compact">
      <label><input type="checkbox" /> <span>I know Q9 is the discursive writing option in Section C.</span></label>
      <label><input type="checkbox" /> <span>I know the target is approximately 400 words in about 1 hour.</span></label>
      <label><input type="checkbox" /> <span>I know I need balanced, formal, developed writing.</span></label>
      <label><input type="checkbox" /> <span>I know AO4 rewards ideas and organisation, while AO5 rewards technical control.</span></label>
    </div>
  `;
  welcomeGrid.appendChild(starterCard);

  const aoCard = document.createElement("section");
  aoCard.className = "welcome-card welcome-ao";
  aoCard.innerHTML = `
    <h3>Simple marking note</h3>
    <div class="ao-box">
      <p><strong>AO4</strong> ${module.aoNote.ao4}</p>
      <p><strong>AO5</strong> ${module.aoNote.ao5}</p>
    </div>
  `;
  welcomeGrid.appendChild(aoCard);

  const startCard = document.createElement("section");
  startCard.className = "welcome-card welcome-start";
  const startText = module.startPrompt || "Click Next to begin with Module 2: What Is Discursive Writing?";
  const startButton = document.createElement("button");
  startButton.type = "button";
  startButton.className = "primary-button start-course-button";
  startButton.textContent = currentModuleIndex === 0 && getCompletedCount() === 0 ? "Start Module 2" : "Continue Course";
  startButton.addEventListener("click", () => {
    const nextIndex = getCompletedCount() === 0 ? 1 : Math.min(currentModuleIndex === 0 ? 1 : currentModuleIndex, modules.length - 1);
    setActiveModule(nextIndex);
  });
  startCard.innerHTML = `<p class="start-note">${startText}</p>`;
  startCard.appendChild(startButton);
  welcomeGrid.appendChild(startCard);

  return welcomeGrid;
}

function buildFormulaSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3><div class="formula-flow"></div>`;
  const formulaBlock = block.querySelector(".formula-flow");
  section.formula.forEach((item, index) => {
    const pill = document.createElement("span");
    pill.className = "formula-pill";
    pill.textContent = item;
    formulaBlock.appendChild(pill);
    if (index < section.formula.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "formula-arrow";
      arrow.textContent = "→";
      formulaBlock.appendChild(arrow);
    }
  });

  if (section.formulaNote) {
    const note = document.createElement("p");
    note.className = "formula-note";
    note.textContent = section.formulaNote;
    block.appendChild(note);
  }

  if (Array.isArray(section.steps)) {
    const stepList = document.createElement("ul");
    stepList.className = "formula-steps";
    section.steps.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      stepList.appendChild(li);
    });
    block.appendChild(stepList);
  }

  if (section.warning) {
    const warning = document.createElement("p");
    warning.className = "module-note caution-note";
    warning.textContent = section.warning;
    block.appendChild(warning);
  }

  return block;
}

function buildComparisonSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3><div class="comparison-table"></div>`;
  const table = block.querySelector(".comparison-table");

  const headerRow = document.createElement("div");
  headerRow.className = "table-row table-header";
  headerRow.innerHTML = `<strong>Type</strong><strong>Description</strong><strong>In simple words</strong>`;
  table.appendChild(headerRow);

  section.comparisonTable.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.className = "table-row";
    rowEl.innerHTML = `<div><strong>${row.term}</strong></div><div>${row.description}</div><div>${row.simple}</div>`;
    table.appendChild(rowEl);
  });
  if (section.note) {
    const note = document.createElement("p");
    note.className = "module-note highlight-note";
    note.textContent = section.note;
    block.appendChild(note);
  }
  return block;
}

function buildWeakStrongSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3>`;
  const grid = document.createElement("div");
  grid.className = "detail-grid two-column";
  const weakLabel = section.weakStrong.weakLabel || "Weak understanding";
  const strongLabel = section.weakStrong.strongLabel || "Strong understanding";
  const explanationLabel = section.weakStrong.explanationLabel || "Why the strong version is better";

  const weakBox = document.createElement("div");
  weakBox.className = "detail-box caution";
  weakBox.innerHTML = `<h4>${weakLabel}</h4><p>${section.weakStrong.weak}</p>`;

  const strongBox = document.createElement("div");
  strongBox.className = "detail-box emphasis";
  strongBox.innerHTML = `<h4>${strongLabel}</h4><p>${section.weakStrong.strong}</p>`;

  grid.appendChild(weakBox);
  grid.appendChild(strongBox);
  block.appendChild(grid);

  const explanation = document.createElement("div");
  explanation.className = "detail-box note";
  explanation.innerHTML = `<h4>${explanationLabel}</h4><ul>${section.weakStrong.explanation.map((item) => `<li>${item}</li>`).join("")}</ul>`;
  block.appendChild(explanation);

  return block;
}

function buildExampleComparisonSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3><div class="example-comparison-grid"></div>`;
  const grid = block.querySelector(".example-comparison-grid");

  section.exampleComparisons.forEach((example) => {
    const article = document.createElement("article");
    article.className = "example-comparison-card";
    article.innerHTML = `
      <h4>${example.title}</h4>
      <div class="detail-grid two-column">
        <div class="detail-box caution"><h5>Good but limited</h5><p>${example.limited}</p></div>
        <div class="detail-box emphasis"><h5>Excellent</h5><p>${example.excellent}</p></div>
      </div>
      ${example.why ? `<div class="detail-box note"><h5>Why excellent is better</h5><ul>${example.why.map((item) => `<li>${item}</li>`).join("")}</ul></div>` : ""}
    `;
    grid.appendChild(article);
  });

  return block;
}

function buildModelPairSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${section.heading}</h3>
    ${section.text ? `<p>${section.text}</p>` : ""}
    <div class="detail-grid two-column">
      <div class="detail-box emphasis"><h4>Model introduction</h4><p>${section.modelPair.introduction}</p></div>
      <div class="detail-box note"><h4>Model conclusion</h4><p>${section.modelPair.conclusion}</p></div>
    </div>
  `;
  return block;
}

function buildActivitySection(section, moduleId) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3><p>${section.activity.prompt}</p><div class="activity-grid"></div>`;
  const grid = block.querySelector(".activity-grid");
  section.activity.fields.forEach((field, index) => {
    const fieldBlock = document.createElement("div");
    fieldBlock.className = "activity-field";
    fieldBlock.innerHTML = `
      <label>
        <span>${field.label}</span>
        <textarea data-activity-index="${index}" placeholder="${field.placeholder}"></textarea>
      </label>
    `;
    if (field.hint) {
      const hint = document.createElement("p");
      hint.className = "field-hint";
      hint.textContent = field.hint;
      fieldBlock.appendChild(hint);
    }
    grid.appendChild(fieldBlock);
  });

  if (section.activity.timingPlan) {
    const timingBox = document.createElement("div");
    timingBox.className = "timing-plan-box";
    timingBox.innerHTML = `
      <h4>${section.activity.timingPlan.title}</h4>
      <div class="timing-input-grid">
        ${section.activity.timingPlan.fields
          .map(
            (field, index) => `
              <label>
                <span>${field.label}</span>
                <input class="short-answer-input" data-timing-index="${index}" placeholder="${field.placeholder}" />
              </label>
            `
          )
          .join("")}
      </div>
      <p class="field-hint">${section.activity.timingPlan.hint}</p>
    `;
    block.appendChild(timingBox);
  }

  const key = `module-activity-${moduleId}`;
  const fields = Array.from(block.querySelectorAll("textarea, input[data-timing-index]"));

  function saveActivity() {
    const values = fields.map((field) => field.value);
    localStorage.setItem(key, JSON.stringify(values));
  }

  function loadActivity() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      const values = JSON.parse(saved);
      fields.forEach((field, index) => {
        field.value = values[index] || "";
      });
    } catch {
      return;
    }
  }

  fields.forEach((field) => {
    field.addEventListener("input", saveActivity);
  });

  let wordCounter = null;
  let wordCounterMessage = null;

  function countWords(text) {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  function updateActivityWordCounter(textOverride) {
    if (!wordCounter || !wordCounterMessage) return;
    const sourceText = typeof textOverride === "string" ? textOverride : fields.map((field) => field.value).join(" ");
    const count = countWords(sourceText);
    wordCounter.textContent = count;

    if (count === 0) {
      wordCounterMessage.textContent = "Write your notes or paragraph to see the guidance.";
      wordCounterMessage.className = "word-warning";
    } else if (count < 60) {
      wordCounterMessage.textContent = "Probably underdeveloped.";
      wordCounterMessage.className = "word-warning warning-low";
    } else if (count <= 69) {
      wordCounterMessage.textContent = "Develop this a little more to reach paragraph practice range.";
      wordCounterMessage.className = "word-warning warning-low";
    } else if (count <= 120) {
      wordCounterMessage.textContent = "Good paragraph practice range.";
      wordCounterMessage.className = "word-warning good";
    } else if (count <= 130) {
      wordCounterMessage.textContent = "Still usable, but check that one paragraph stays focused.";
      wordCounterMessage.className = "word-warning warning-high";
    } else {
      wordCounterMessage.textContent = "May be too long for one body paragraph.";
      wordCounterMessage.className = "word-warning warning-high";
    }
  }

  if (section.activity.fullEssayReminder) {
    const reminder = document.createElement("div");
    reminder.className = "full-essay-reminder";
    reminder.innerHTML = `
      <h4>${section.activity.fullEssayReminder.title}</h4>
      <ul>${section.activity.fullEssayReminder.warnings.map((item) => `<li>${item}</li>`).join("")}</ul>
    `;
    block.appendChild(reminder);
  }

  if (section.activity.practiceCounter) {
    const practiceBox = document.createElement("div");
    practiceBox.className = "practice-counter-box";
    practiceBox.innerHTML = `
      <label>
        <span>${section.activity.practiceCounter.label}</span>
        <textarea data-practice-counter placeholder="${section.activity.practiceCounter.placeholder}"></textarea>
      </label>
      <div class="activity-word-counter">
        <div class="counter">Practice paragraph word count: <strong>0</strong></div>
        <div class="word-warning" aria-live="polite">Write a short practice paragraph to see the guidance.</div>
      </div>
    `;
    const practiceTextarea = practiceBox.querySelector("textarea");
    const practiceCount = practiceBox.querySelector("strong");
    const practiceMessage = practiceBox.querySelector(".word-warning");

    function updatePracticeCounter() {
      const count = countWords(practiceTextarea.value);
      practiceCount.textContent = count;
      if (count === 0) {
        practiceMessage.textContent = "Write a short practice paragraph to see the guidance.";
        practiceMessage.className = "word-warning";
      } else if (count < 60) {
        practiceMessage.textContent = "Probably underdeveloped for a body paragraph.";
        practiceMessage.className = "word-warning warning-low";
      } else if (count <= 69) {
        practiceMessage.textContent = "Develop this a little more to reach paragraph practice range.";
        practiceMessage.className = "word-warning warning-low";
      } else if (count <= 120) {
        practiceMessage.textContent = "Good body-paragraph practice range.";
        practiceMessage.className = "word-warning good";
      } else if (count <= 130) {
        practiceMessage.textContent = "Still usable, but check that the paragraph stays focused.";
        practiceMessage.className = "word-warning warning-high";
      } else {
        practiceMessage.textContent = "May be too long for one paragraph.";
        practiceMessage.className = "word-warning warning-high";
      }
    }

    practiceTextarea.addEventListener("input", () => {
      saveActivity();
      updatePracticeCounter();
    });
    fields.push(practiceTextarea);
    block.appendChild(practiceBox);
  }

  if (section.activity.wordCounter) {
    const counterBox = document.createElement("div");
    counterBox.className = "activity-word-counter";
    counterBox.innerHTML = `
      <div class="counter">Paragraph word count: <strong>0</strong></div>
      <div class="word-warning" aria-live="polite">Write your notes or paragraph to see the guidance.</div>
    `;
    wordCounter = counterBox.querySelector("strong");
    wordCounterMessage = counterBox.querySelector(".word-warning");
    fields.forEach((textarea) => {
      textarea.addEventListener("input", () => updateActivityWordCounter());
    });
    block.appendChild(counterBox);
  }

  if (section.activity.buildParagraph) {
    const builder = document.createElement("div");
    builder.className = "argument-builder-box";
    builder.innerHTML = `
      <button type="button" class="primary-button">Build paragraph from my notes</button>
      <div class="detail-box note argument-preview" aria-live="polite"></div>
    `;
    const buildButton = builder.querySelector("button");
    const preview = builder.querySelector(".argument-preview");

    function buildParagraph() {
      const values = fields.map((field) => field.value.trim());
      let template = "";
      if (section.activity.paragraphBuilder === "bodyParagraph") {
        const [topic, development, evaluation, link] = values;
        template = `${topic || "[Topic sentence]"}. This matters because ${development || "[development and example]"}. However, ${evaluation || "[evaluation]"}. Therefore, ${link || "[link]"}.`;
      } else {
        const [claim, explain, example, evaluation, link] = values;
        template = `${claim || "[Claim]"} This matters because ${explain || "[Explain]"}. For example, ${example || "[Example]"}. However, ${evaluation || "[Evaluation]"}. Therefore, ${link || "[Link]"}.`;
      }
      preview.textContent = template;
      updateActivityWordCounter(template);
    }

    buildButton.addEventListener("click", buildParagraph);
    block.appendChild(builder);
  }

  const review = document.createElement("div");
  review.className = "review-prompt";
  const reviewItems = section.activity.reviewChecklist || [
    "Did I answer the exact question?",
    "Did I show both sides?",
    "Did I explain my point instead of only listing it?",
    "Did I use a realistic example?",
    "Did I link back to the question?"
  ];
  if (section.activity.reviewGroups) {
    review.innerHTML = `
      <h4>Review your answer</h4>
      <div class="review-groups">
        ${section.activity.reviewGroups
          .map((group) => `<div><h5>${group.heading}</h5><ul>${group.items.map((item) => `<li>${item}</li>`).join("")}</ul></div>`)
          .join("")}
      </div>
    `;
  } else {
    review.innerHTML = `
      <h4>Review your answer</h4>
      <ul>${reviewItems.map((item) => `<li>${item}</li>`).join("")}</ul>
    `;
  }
  block.appendChild(review);

  if (section.activity.sampleIdeas) {
    const sampleButton = document.createElement("button");
    sampleButton.className = "secondary-button sample-button";
    sampleButton.type = "button";
    sampleButton.textContent = "Show possible ideas";

    const sampleArea = document.createElement("div");
    sampleArea.className = "sample-ideas hidden";
    const sampleItems = section.activity.sampleIdeas.items || [
      { label: "Side A possible idea", text: section.activity.sampleIdeas.sideA },
      { label: "Side B possible idea", text: section.activity.sampleIdeas.sideB },
      { label: "Possible balanced view", text: section.activity.sampleIdeas.balanced }
    ];
    sampleArea.innerHTML = `
      <h4>Possible ideas</h4>
      ${sampleItems.map((item) => `<div class="sample-item"><strong>${item.label}:</strong> <span>${item.text}</span></div>`).join("")}
      ${section.activity.sampleIdeas.modelParagraph ? `<div class="sample-item"><strong>Model argument paragraph:</strong> <span>${section.activity.sampleIdeas.modelParagraph}</span></div>` : ""}
    `;

    sampleButton.addEventListener("click", () => {
      sampleArea.classList.toggle("hidden");
      sampleButton.textContent = sampleArea.classList.contains("hidden") ? "Show possible ideas" : "Hide possible ideas";
    });

    block.appendChild(sampleButton);
    block.appendChild(sampleArea);
  }

  if (section.activity.modelParagraph) {
    const modelButton = document.createElement("button");
    modelButton.className = "secondary-button sample-button";
    modelButton.type = "button";
    modelButton.textContent = "Show model paragraph";

    const annotation = section.activity.modelParagraph.annotation || [];
    const modelArea = document.createElement("div");
    modelArea.className = "sample-ideas hidden";
    modelArea.innerHTML = `
      <h4>Model paragraph</h4>
      <p>${section.activity.modelParagraph.text}</p>
      ${annotation.length ? `<div class="model-annotation"><h4>Annotation</h4><ul>${annotation.map((item) => `<li>${item}</li>`).join("")}</ul></div>` : ""}
    `;

    modelButton.addEventListener("click", () => {
      modelArea.classList.toggle("hidden");
      modelButton.textContent = modelArea.classList.contains("hidden") ? "Show model paragraph" : "Hide model paragraph";
    });

    block.appendChild(modelButton);
    block.appendChild(modelArea);
  }

  loadActivity();
  updateActivityWordCounter();
  const practiceCounterTextarea = block.querySelector("textarea[data-practice-counter]");
  if (practiceCounterTextarea) {
    practiceCounterTextarea.dispatchEvent(new Event("input"));
  }
  return block;
}

function buildSelfCheckSection(section) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">${section.heading}</h3><div class="checkboxes-compact"></div>`;
  const container = block.querySelector(".checkboxes-compact");
  section.selfCheck.forEach((item) => {
    const label = document.createElement("label");
    label.innerHTML = `<input type="checkbox" /> <span>${item}</span>`;
    container.appendChild(label);
  });
  return block;
}

function buildExpectationCards(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `<h3 class="section-heading">Examiner expectations</h3><div class="expectation-grid"></div>`;
  const grid = block.querySelector(".expectation-grid");
  module.expectations.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "expectation-card";
    card.innerHTML = `
      <button type="button" class="expectation-toggle" data-idx="${idx}"><h4>${item.heading}</h4></button>
      <p class="expectation-summary">${item.meaning}</p>
      <div class="expectation-details">
        <div class="expectation-comparison">
          <div><strong>Weak</strong><p>${item.weak}</p></div>
          <div><strong>Strong</strong><p>${item.strong}</p></div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  // add click handlers for accordion behaviour
  grid.addEventListener("click", (e) => {
    const toggle = e.target.closest('.expectation-toggle');
    if (!toggle) return;
    const card = toggle.parentElement;
    card.classList.toggle('expanded');
  });
  return block;
}

function buildAOBox(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.aoBox.title}</h3>
    <div class="ao-box ao-box-large">
      <div>
        <h4>AO4</h4>
        <ul>${module.aoBox.ao4.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>AO5</h4>
        <ul>${module.aoBox.ao5.map((item) => `<li>${item}</li>`).join("")}</ul>
      </div>
    </div>
    <p class="module-note">${module.aoBox.note}</p>
  `;
  return block;
}

function buildExaminerOrNotActivity(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.interactive.title}</h3>
    <p>Is this basic, good, or excellent? Choose the level, then read the feedback.</p>
    <div class="examiner-or-not"></div>
    <div class="feedback-box" aria-live="polite"></div>
  `;

  const container = block.querySelector(".examiner-or-not");
  const feedbackBox = block.querySelector(".feedback-box");

  module.interactive.statements.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "statement-row";
    row.innerHTML = `
      <p>${index + 1}. ${item.text}</p>
      <div class="answer-buttons">
        ${["Basic", "Good", "Excellent"]
          .map((level) => `<button type="button" class="secondary-button" data-answer="${level}">${level}</button>`)
          .join("")}
      </div>
    `;

    const buttons = Array.from(row.querySelectorAll("button"));

    function updateFeedback(chosenAnswer) {
      const correct = item.answer === chosenAnswer;
      const levelFeedback = module.interactive.levelFeedback?.[chosenAnswer] || "";
      feedbackBox.textContent = `${correct ? "Correct:" : "Try again:"} ${levelFeedback} ${item.feedback}`;
      feedbackBox.classList.toggle('correct', correct);
      feedbackBox.classList.toggle('incorrect', !correct);

      buttons.forEach((button) => {
        const answer = button.dataset.answer;
        button.classList.toggle("active-answer", answer === chosenAnswer);
        button.classList.toggle("answer-correct", correct && answer === item.answer);
        button.classList.toggle("answer-incorrect", !correct && answer === chosenAnswer);
      });
    }

    buttons.forEach((button) => {
      button.addEventListener("click", () => updateFeedback(button.dataset.answer));
    });

    container.appendChild(row);
  });

  return block;
}

function buildFixWeakActivity(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.fixWeak.prompt}</h3>
    <p class="strong-text">${module.fixWeak.question}</p>
    <p>${module.fixWeak.instruction}</p>
    <label class="fix-weak-label"><span>${module.fixWeak.draftLabel}</span><textarea id="fix-weak-answer" placeholder="Rewrite the paragraph here..."></textarea></label>
    <div class="practice-controls">
      <div class="button-group">
        <button id="fix-save-draft" class="secondary-button" type="button">Save Draft</button>
        <button id="fix-clear-draft" class="secondary-button" type="button">Clear Draft</button>
        <button id="fix-copy-answer" class="primary-button" type="button">Copy Answer</button>
        <button id="fix-show-model" class="secondary-button" type="button">Show model improvement</button>
      </div>
      <div id="fix-saved-status" class="saved-status"></div>
    </div>
    <div id="fix-model-area" class="sample-ideas hidden"></div>
    <div class="review-prompt">
      <h4>Review your answer</h4>
      <ul>
        ${module.review.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    </div>
  `;

  const textarea = block.querySelector("#fix-weak-answer");
  const saveButton = block.querySelector("#fix-save-draft");
  const clearButton = block.querySelector("#fix-clear-draft");
  const copyButton = block.querySelector("#fix-copy-answer");
  const status = block.querySelector("#fix-saved-status");
  const key = `module-fixweak-${module.id}`;

  function loadDraft() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      textarea.value = JSON.parse(saved) || "";
    } catch {
      textarea.value = "";
    }
  }

  function saveDraft() {
    localStorage.setItem(key, JSON.stringify(textarea.value));
    status.textContent = "Draft saved";
    setTimeout(() => {
      status.textContent = "";
    }, 1400);
  }

  textarea.addEventListener("input", saveDraft);

  saveButton.addEventListener("click", saveDraft);
  clearButton.addEventListener("click", () => {
    textarea.value = "";
    saveDraft();
  });
  copyButton.addEventListener("click", () => {
    navigator.clipboard.writeText(textarea.value).then(() => {
      copyButton.textContent = "Copied!";
      setTimeout(() => {
        copyButton.textContent = "Copy Answer";
      }, 1400);
    });
  });

  // Add model improvement content and toggle
  const showModelButton = block.querySelector('#fix-show-model');
  const modelArea = block.querySelector('#fix-model-area');
  const modelHtml = `
    <h4>Model improvement</h4>
    <p>Phones can distract students when they are used without control, especially if notifications, games, or social media interrupt concentration during lessons. For example, a student who checks messages during class may miss important explanations and fall behind. However, this does not mean phones must always be banned; a clearer solution may be to allow them only for supervised learning tasks.</p>
    <h5>Annotation</h5>
    <ul>
      <li><strong>Clear point:</strong> phones can distract students</li>
      <li><strong>Explanation:</strong> interruption affects concentration</li>
      <li><strong>Example:</strong> checking messages during class</li>
      <li><strong>Evaluation:</strong> banning is not the only solution</li>
    </ul>
  `;

  modelArea.innerHTML = modelHtml;
  showModelButton.addEventListener('click', () => {
    modelArea.classList.toggle('hidden');
    showModelButton.textContent = modelArea.classList.contains('hidden') ? 'Show model improvement' : 'Hide model improvement';
  });

  loadDraft();
  return block;
}

function buildDoDontRules(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">Do and Don’t Rules</h3>
    <p>Use these rules to make your writing stronger and avoid the mistakes that lower marks.</p>
    <div class="rule-grid">
      <div class="rule-column">
        <h4>DO</h4>
        ${module.rules.do
          .map(
            (item) => `<div class="rule-card do-card"><p>${item.label}</p><p class="rule-example">${item.example}</p></div>`
          )
          .join("")}
      </div>
      <div class="rule-column">
        <h4>DON'T</h4>
        ${module.rules.dont
          .map(
            (item) => `
              <div class="rule-card dont-card">
                <p>${item.label}</p>
                <p class="rule-example">${item.example}</p>
                ${item.better ? `<p class="rule-better"><strong>Better:</strong> ${item.better}</p>` : ""}
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
  return block;
}

function buildFixMistakesActivity(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.practice.title}</h3>
    <p>${module.practice.prompt}</p>
    <div class="activity-grid"></div>
  `;

  const grid = block.querySelector(".activity-grid");
  module.practice.fields.forEach((field, index) => {
    const fieldBlock = document.createElement("div");
    fieldBlock.className = "activity-field";
    fieldBlock.innerHTML = `
      <label>
        <span>${field.label}</span>
        <p class="example-label">${field.text}</p>
        <textarea data-fix-index="${index}" placeholder="${field.placeholder}"></textarea>
      </label>
    `;
    if (field.hint) {
      const hint = document.createElement("p");
      hint.className = "field-hint";
      hint.textContent = field.hint;
      fieldBlock.appendChild(hint);
    }
    grid.appendChild(fieldBlock);
  });

  const key = `module-doanddont-fix-${module.id}`;
  const fields = Array.from(grid.querySelectorAll("textarea"));

  function saveAnswers() {
    const values = fields.map((textarea) => textarea.value);
    localStorage.setItem(key, JSON.stringify(values));
  }

  function loadAnswers() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      const values = JSON.parse(saved);
      fields.forEach((textarea, index) => {
        textarea.value = values[index] || "";
      });
    } catch {
      return;
    }
  }

  fields.forEach((textarea) => {
    textarea.addEventListener("input", saveAnswers);
  });

  const showButton = document.createElement("button");
  showButton.type = "button";
  showButton.className = "secondary-button show-answer-button";
  showButton.textContent = "Show possible improvements";

  const sampleArea = document.createElement("div");
  sampleArea.className = "sample-ideas hidden";
  sampleArea.innerHTML = `
    <h4>Possible improvements</h4>
    <ol>
      ${module.practice.improvements.map((item) => `<li>${item}</li>`).join("")}
    </ol>
  `;

  showButton.addEventListener("click", () => {
    sampleArea.classList.toggle("hidden");
    showButton.textContent = sampleArea.classList.contains("hidden") ? "Show possible improvements" : "Hide possible improvements";
  });

  block.appendChild(showButton);
  block.appendChild(sampleArea);
  loadAnswers();
  return block;
}

function buildExamReminder(module) {
  const block = document.createElement("section");
  block.className = "section-block exam-reminder";
  block.innerHTML = `
    <h3 class="section-heading">${module.examReminder.title}</h3>
    <p>${module.examReminder.text}</p>
  `;
  return block;
}

function buildChecklist(module) {
  const block = document.createElement("section");
  block.className = "section-block checklist-block";
  block.innerHTML = `
    <h3 class="section-heading">Final checklist</h3>
    <ul class="checklist-grid">
      ${module.checklist.map((item) => `<li>${item}</li>`).join("")}
    </ul>
  `;
  return block;
}

function buildPracticeCorrection(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.practice.title}</h3>
    <p>${module.practice.prompt}</p>
    <p class="strong-text">${module.practice.question}</p>
    <label class="fix-weak-label"><span>${module.practice.draftLabel}</span><textarea id="practice-correction" placeholder="Rewrite the paragraph here..."></textarea></label>
    <div class="practice-controls">
      <div class="button-group">
        <button id="practice-save-draft" class="secondary-button" type="button">Save Draft</button>
        <button id="practice-clear-draft" class="secondary-button" type="button">Clear Draft</button>
        <button id="practice-copy-answer" class="primary-button" type="button">Copy Answer</button>
      </div>
      <div id="practice-saved-status" class="saved-status"></div>
    </div>
    <div class="review-prompt">
      <h4>Review your answer</h4>
      <ul>
        ${module.practice.review.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    </div>
  `;

  const textarea = block.querySelector("#practice-correction");
  const saveButton = block.querySelector("#practice-save-draft");
  const clearButton = block.querySelector("#practice-clear-draft");
  const copyButton = block.querySelector("#practice-copy-answer");
  const status = block.querySelector("#practice-saved-status");
  const key = `module-practice-${module.id}`;

  function loadDraft() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      textarea.value = JSON.parse(saved) || "";
    } catch {
      textarea.value = "";
    }
  }

  function saveDraft() {
    localStorage.setItem(key, JSON.stringify(textarea.value));
    status.textContent = "Draft saved";
    setTimeout(() => {
      status.textContent = "";
    }, 1400);
  }

  textarea.addEventListener("input", saveDraft);
  saveButton.addEventListener("click", saveDraft);
  clearButton.addEventListener("click", () => {
    textarea.value = "";
    saveDraft();
  });
  copyButton.addEventListener("click", () => {
    navigator.clipboard.writeText(textarea.value).then(() => {
      copyButton.textContent = "Copied!";
      setTimeout(() => {
        copyButton.textContent = "Copy Answer";
      }, 1400);
    });
  });

  loadDraft();
  return block;
}

function buildQuestionFormulaSection(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">Question Decoding Formula</h3>
    <p>Topic + Command Word + Side A + Side B + Hidden Debate + My View = Focused Essay Plan</p>
    <div class="formula-flow"></div>
    <p class="formula-note">${module.formula.note}</p>
  `;

  const flow = block.querySelector(".formula-flow");
  module.formula.items.forEach((item, index) => {
    const pill = document.createElement("span");
    pill.className = "formula-pill";
    pill.textContent = item;
    flow.appendChild(pill);

    if (index < module.formula.items.length - 1) {
      const plus = document.createElement("span");
      plus.className = "formula-plus";
      plus.textContent = "+";
      flow.appendChild(plus);
    }
  });

  const equals = document.createElement("span");
  equals.className = "formula-equals";
  equals.textContent = "=";
  const result = document.createElement("span");
  result.className = "formula-pill formula-result";
  result.textContent = "Focused Essay Plan";

  flow.appendChild(equals);
  flow.appendChild(result);
  return block;
}

function buildDecodingCards(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">Decode the question step by step</h3>
    <div class="decoding-grid"></div>
  `;

  const grid = block.querySelector(".decoding-grid");
  module.parts.forEach((part) => {
    const card = document.createElement("div");
    card.className = "decoding-card";
    let exampleHtml = "";

    if (part.exampleValue) {
      exampleHtml = `<p class="example-label"><strong>Example:</strong> ${part.exampleValue}</p>`;
    }

    if (Array.isArray(part.examples)) {
      exampleHtml = `<div class="example-list"><strong>Examples:</strong><ul>${part.examples
        .map((item) => `<li>${item}</li>`)
        .join("")}</ul></div>`;
    }

    card.innerHTML = `
      <h4>${part.heading}</h4>
      <p>${part.meaning}</p>
      ${exampleHtml}
    `;
    grid.appendChild(card);
  });

  return block;
}

function buildQuestionDecodingPractice(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.practice.title}</h3>
    <p>${module.practice.question}</p>
    <div class="activity-grid"></div>
  `;

  const grid = block.querySelector(".activity-grid");
  module.practice.fields.forEach((field, index) => {
    const fieldBlock = document.createElement("div");
    fieldBlock.className = "activity-field";
    fieldBlock.innerHTML = `
      <label>
        <span>${field.label}</span>
        <input class="short-answer-input" data-practice-index="${index}" placeholder="${field.placeholder}" />
      </label>
    `;

    if (field.hint) {
      const hint = document.createElement("p");
      hint.className = "field-hint";
      hint.textContent = field.hint;
      fieldBlock.appendChild(hint);
    }

    grid.appendChild(fieldBlock);
  });

  const key = `module-question-decoding-${module.id}`;
  const fields = Array.from(grid.querySelectorAll("input, textarea"));

  function savePractice() {
    const values = fields.map((textarea) => textarea.value);
    localStorage.setItem(key, JSON.stringify(values));
  }

  function loadPractice() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      const values = JSON.parse(saved);
      fields.forEach((textarea, index) => {
        textarea.value = values[index] || "";
      });
    } catch {
      return;
    }
  }

  fields.forEach((textarea) => {
    textarea.addEventListener("input", savePractice);
  });

  const showAnswerButton = document.createElement("button");
  showAnswerButton.type = "button";
  showAnswerButton.className = "secondary-button show-answer-button";
  showAnswerButton.textContent = "Show possible answer";

  const sampleArea = document.createElement("div");
  sampleArea.className = "sample-ideas hidden";
  sampleArea.innerHTML = `
    <h4>Possible answer</h4>
    <div class="sample-item"><strong>Topic:</strong> <span>${module.practice.sampleAnswer.topic}</span></div>
    <div class="sample-item"><strong>Command word:</strong> <span>${module.practice.sampleAnswer.commandWord}</span></div>
    <div class="sample-item"><strong>Side A:</strong> <span>${module.practice.sampleAnswer.sideA}</span></div>
    <div class="sample-item"><strong>Side B:</strong> <span>${module.practice.sampleAnswer.sideB}</span></div>
    <div class="sample-item"><strong>Hidden debate:</strong> <span>${module.practice.sampleAnswer.hiddenDebate}</span></div>
    <div class="sample-item"><strong>My view:</strong> <span>${module.practice.sampleAnswer.myView}</span></div>
  `;

  showAnswerButton.addEventListener("click", () => {
    sampleArea.classList.toggle("hidden");
    showAnswerButton.textContent = sampleArea.classList.contains("hidden") ? "Show possible answer" : "Hide possible answer";
  });

  block.appendChild(showAnswerButton);
  block.appendChild(sampleArea);
  loadPractice();
  return block;
}

function buildEssayPlanBridge(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.essayPlan.title}</h3>
    <p><strong>Question:</strong> ${module.practice.question}</p>
    <div class="essay-plan-grid">
      ${module.essayPlan.steps
        .map(
          (step) => `
            <div class="detail-box">
              <h4>${step.label}</h4>
              <p>${step.text}</p>
            </div>
          `
        )
        .join("")}
    </div>
    <p class="module-note">${module.essayPlan.note}</p>
  `;
  return block;
}

function buildCommonMistakes(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">Common Question Decoding Mistakes</h3>
    <div class="mistake-grid"></div>
  `;

  const grid = block.querySelector(".mistake-grid");
  module.mistakes.forEach((item) => {
    const card = document.createElement("div");
    card.className = "mistake-card";
    card.innerHTML = `
      <p><strong>Mistake:</strong> ${item.mistake}</p>
      <p><strong>Fix:</strong> ${item.fix}</p>
    `;
    grid.appendChild(card);
  });

  return block;
}

function buildMiniQuiz(module) {
  const block = document.createElement("section");
  block.className = "section-block";
  block.innerHTML = `
    <h3 class="section-heading">${module.quiz.title}</h3>
    <p>For each question, identify the topic, two sides, and the hidden debate.</p>
    <div class="quiz-grid"></div>
  `;

  const grid = block.querySelector(".quiz-grid");
  module.quiz.questions.forEach((question, questionIndex) => {
    const questionBlock = document.createElement("div");
    questionBlock.className = "quiz-question";
    questionBlock.innerHTML = `
      <p><strong>${questionIndex + 1}.</strong> ${question.text}</p>
      <div class="quiz-field">
        <label><span>Topic</span><input class="short-answer-input" data-quiz-index="${questionIndex}" data-quiz-field="topic" placeholder="Type the topic here." /></label>
      </div>
      <div class="quiz-field">
        <label><span>Side A</span><input class="short-answer-input" data-quiz-index="${questionIndex}" data-quiz-field="sideA" placeholder="Type one side here." /></label>
      </div>
      <div class="quiz-field">
        <label><span>Side B</span><input class="short-answer-input" data-quiz-index="${questionIndex}" data-quiz-field="sideB" placeholder="Type the other side here." /></label>
      </div>
      <div class="quiz-field">
        <label><span>Hidden debate</span><input class="short-answer-input" data-quiz-index="${questionIndex}" data-quiz-field="hiddenDebate" placeholder="Type the hidden debate here." /></label>
      </div>
      <button type="button" class="secondary-button show-answer-button">Show possible decoding</button>
      <div class="sample-ideas hidden">
        <h4>Possible decoding</h4>
        <div class="sample-item"><strong>Topic:</strong> <span>${question.decoding.topic}</span></div>
        <div class="sample-item"><strong>Side A:</strong> <span>${question.decoding.sideA}</span></div>
        <div class="sample-item"><strong>Side B:</strong> <span>${question.decoding.sideB}</span></div>
        <div class="sample-item"><strong>Hidden debate:</strong> <span>${question.decoding.hiddenDebate}</span></div>
      </div>
    `;
    const showButton = questionBlock.querySelector(".show-answer-button");
    const sampleArea = questionBlock.querySelector(".sample-ideas");
    showButton.addEventListener("click", () => {
      sampleArea.classList.toggle("hidden");
      showButton.textContent = sampleArea.classList.contains("hidden") ? "Show possible decoding" : "Hide possible decoding";
    });
    grid.appendChild(questionBlock);
  });

  const key = `module-question-quiz-${module.id}`;
  const textareas = Array.from(block.querySelectorAll("input, textarea"));

  function saveQuiz() {
    const answers = module.quiz.questions.map((_, index) => {
      const questionFields = {
        topic: "",
        sideA: "",
        sideB: "",
        hiddenDebate: ""
      };
      textareas
        .filter((textarea) => Number(textarea.dataset.quizIndex) === index)
        .forEach((textarea) => {
          questionFields[textarea.dataset.quizField] = textarea.value;
        });
      return questionFields;
    });
    localStorage.setItem(key, JSON.stringify(answers));
  }

  function loadQuiz() {
    const saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      const answers = JSON.parse(saved);
      textareas.forEach((textarea) => {
        const questionIndex = Number(textarea.dataset.quizIndex);
        const fieldName = textarea.dataset.quizField;
        textarea.value = (answers[questionIndex] && answers[questionIndex][fieldName]) || "";
      });
    } catch {
      return;
    }
  }

  textareas.forEach((textarea) => {
    textarea.addEventListener("input", saveQuiz);
  });

  loadQuiz();
  return block;
}

function buildTransitionNote(module) {
  const block = document.createElement("section");
  block.className = "section-block transition-note";
  block.innerHTML = `<p>${module.transition}</p>`;
  return block;
}

function renderSection(section, moduleId) {
  if (section.formula) {
    return buildFormulaSection(section);
  }
  if (section.exampleComparisons) {
    return buildExampleComparisonSection(section);
  }
  if (section.modelPair) {
    return buildModelPairSection(section);
  }
  if (section.comparisonTable) {
    return buildComparisonSection(section);
  }
  if (section.weakStrong) {
    return buildWeakStrongSection(section);
  }
  if (section.activity) {
    return buildActivitySection(section, moduleId);
  }
  if (section.selfCheck) {
    return buildSelfCheckSection(section);
  }
  return buildSectionBlock(section.heading, section.text, section.list);
}

function renderModule() {
  const module = modules[currentModuleIndex];
  moduleLabel.textContent = `Module ${currentModuleIndex + 1} of ${modules.length}`;
  moduleTitle.textContent = module.title;
  moduleDescription.textContent = module.subtitle || "";
  moduleContent.innerHTML = "";
  selectedTopicId = null;

  updateProgressUI();
  setButtonStates();

  if (module.id === "welcome") {
    moduleContent.appendChild(buildWelcomeModule(module));
    return;
  }

  if (module.id === "examiner-wants") {
    if (module.intro) {
      moduleContent.appendChild(buildSectionBlock("Beginner opening", module.intro));
    }
    moduleContent.appendChild(buildExpectationCards(module));
    moduleContent.appendChild(buildAOBox(module));
    moduleContent.appendChild(buildExaminerOrNotActivity(module));
    moduleContent.appendChild(buildFixWeakActivity(module));
    if (module.examReminder) moduleContent.appendChild(buildExamReminder(module));
    if (module.checklist) moduleContent.appendChild(buildChecklist(module));
    moduleContent.appendChild(buildSectionBlock("What you learned", null, module.outcomes));
    moduleContent.appendChild(buildTransitionNote(module));
    return;
  }

  if (module.id === "guided-practice") {
    renderGuidedPractice();
    return;
  }

  if (module.id === "do-and-dont") {
    if (module.intro) {
      moduleContent.appendChild(buildSectionBlock(module.title, module.intro));
    }
    moduleContent.appendChild(buildDoDontRules(module));
    moduleContent.appendChild(buildFixMistakesActivity(module));
    moduleContent.appendChild(buildExamReminder(module));
    moduleContent.appendChild(buildChecklist(module));
    moduleContent.appendChild(buildSectionBlock("What you learned", null, module.outcomes));
    moduleContent.appendChild(buildTransitionNote(module));
    return;
  }

  if (module.id === "understanding-question") {
    if (module.intro) {
      moduleContent.appendChild(buildSectionBlock("Before you write", module.intro));
    }
    moduleContent.appendChild(buildQuestionFormulaSection(module));
    moduleContent.appendChild(buildDecodingCards(module));
    moduleContent.appendChild(buildQuestionDecodingPractice(module));
    moduleContent.appendChild(buildEssayPlanBridge(module));
    moduleContent.appendChild(buildCommonMistakes(module));
    moduleContent.appendChild(buildMiniQuiz(module));
    moduleContent.appendChild(buildSectionBlock("What you learned", null, module.outcomes));
    moduleContent.appendChild(buildSelfCheckSection({ heading: "Final self-check", selfCheck: module.finalSelfCheck }));
    moduleContent.appendChild(buildTransitionNote(module));
    return;
  }

  if (module.twoColumns) {
    const block = document.createElement("section");
    block.className = "section-block";
    block.innerHTML = `<h3 class="section-heading">${module.title}</h3>`;

    const grid = document.createElement("div");
    grid.className = "detail-grid two-column";

    const doBox = document.createElement("div");
    doBox.className = "detail-box emphasis";
    doBox.innerHTML = `<h4>Do</h4><ul>${module.twoColumns.do.map((item) => `<li>${item}</li>`).join("")}</ul>`;

    const dontBox = document.createElement("div");
    dontBox.className = "detail-box caution";
    dontBox.innerHTML = `<h4>Don't</h4><ul>${module.twoColumns.dont.map((item) => `<li>${item}</li>`).join("")}</ul>`;

    grid.appendChild(doBox);
    grid.appendChild(dontBox);
    block.appendChild(grid);
    moduleContent.appendChild(block);
  }

  if (Array.isArray(module.sections)) {
    module.sections.forEach((section) => {
      moduleContent.appendChild(renderSection(section, module.id));
    });
    if (module.outcomes) {
      moduleContent.appendChild(buildSectionBlock("What you learned", null, module.outcomes));
    }
    if (module.transition) {
      moduleContent.appendChild(buildTransitionNote(module));
    }
  }
}

function renderGuidedPractice() {
  moduleContent.innerHTML = "";
  const topicCompletionKey = "edexcel-topic-practice-completed";

  function getCompletedTopics() {
    try {
      return JSON.parse(localStorage.getItem(topicCompletionKey)) || {};
    } catch {
      return {};
    }
  }

  function saveCompletedTopic(topicId, completed) {
    const completedTopics = getCompletedTopics();
    completedTopics[topicId] = completed;
    localStorage.setItem(topicCompletionKey, JSON.stringify(completedTopics));
  }

  function countWords(text) {
    return text.trim().length === 0 ? 0 : text.trim().split(/\s+/).filter(Boolean).length;
  }

  function getModelAnswerWordCount(topic) {
    return countWords(topic.modelAnswer.map((part) => part.text).join(" "));
  }

  function getAnnotationNotes(topic) {
    const notesByTopic = {
      "social-media": [
        "This introduction opens the debate, shows both sides, and gives a balanced direction.",
        "This paragraph develops the harm side with a realistic example and clear explanation.",
        "This paragraph adds further explanation of effect and consequence.",
        "This paragraph balances the argument by considering the positive role of social media.",
        "This paragraph evaluates the real issue: not the platform alone, but how it is used.",
        "This conclusion gives a cautious final judgement instead of a simple yes/no answer."
      ],
      environment: [
        "This introduction opens the debate, shows the issue is shared responsibility, and gives a balanced direction.",
        "This paragraph explains why young people should act and gives practical examples.",
        "This paragraph develops the effect of local action and links it to confidence and responsibility.",
        "This paragraph balances the argument by showing that governments and companies have greater power.",
        "This paragraph evaluates the relationship between youth action and wider structural change.",
        "This conclusion gives a balanced judgement: young people should act, but responsibility must be shared."
      ],
      "money-happiness": [
        "This introduction separates financial security from lasting happiness.",
        "This paragraph explains why money can reduce pressure and create opportunity.",
        "This paragraph develops the importance of stability with cause and effect.",
        "This paragraph balances the argument by showing that money cannot guarantee wellbeing.",
        "This paragraph evaluates the limits of wealth when health, relationships and purpose are missing.",
        "This conclusion gives a mature judgement: money supports happiness, but it is not the deepest source."
      ],
      "life-skills": [
        "This introduction opens the debate between practical preparation and academic learning.",
        "This paragraph explains why life skills can reduce inequality between students.",
        "This paragraph develops the value of life skills with realistic adult-life examples.",
        "This paragraph balances the argument by defending academic subjects.",
        "This paragraph evaluates a sensible solution: adding life skills without replacing core learning.",
        "This conclusion gives a balanced final judgement about addition rather than replacement."
      ]
    };
    return notesByTopic[topic.id] || topic.modelAnswer.map((_, index) => `Paragraph ${index + 1} explains one clear role in the argument.`);
  }

  function buildStep(title, html, open = false) {
    return `
      <details class="topic-step" ${open ? "open" : ""}>
        <summary>${title}</summary>
        <div class="topic-step-body">
          ${html}
          <div class="topic-step-controls">
            <button class="secondary-button previous-step-button" type="button">Previous Step</button>
            <button class="primary-button next-step-button" type="button">Next Step</button>
          </div>
        </div>
      </details>
    `;
  }

  if (!selectedTopicId) {
    const intro = buildSectionBlock("Guided Topic Practice", "Choose a topic below. Then use the planning, sentence improvement and full essay writing sections to practise exam-style skills.");
    moduleContent.appendChild(intro);

    const topicGrid = document.createElement("div");
    topicGrid.className = "topic-grid";
    const completedTopics = getCompletedTopics();

    window.topics.forEach((topic) => {
      const card = document.createElement("article");
      card.className = "topic-card";
      card.innerHTML = `
        <div>
          <h3>${topic.title}</h3>
          <p>${topic.summary}</p>
          ${completedTopics[topic.id] ? `<p class="topic-complete-badge">Practice complete</p>` : ""}
        </div>
        <button class="primary-button" type="button">Start guided practice</button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        selectedTopicId = topic.id;
        renderGuidedPractice();
      });

      topicGrid.appendChild(card);
    });

    moduleContent.appendChild(topicGrid);
    const finishBlock = document.createElement("section");
    finishBlock.className = "section-block course-finish-panel";
    finishBlock.innerHTML = `
      <h3 class="section-heading">Finish the course</h3>
      <p>Use these controls when you have completed your final guided practice.</p>
      <div class="button-group">
        <button class="primary-button" id="finish-course-button" type="button">Finish Course</button>
        <button class="secondary-button" id="review-course-button" type="button">Review Course</button>
      </div>
      <p class="course-completion-message hidden" id="course-completion-message">You have completed the Q9 Discursive Writing Course. You can now return to any topic, rewrite your essay, or use the checklist to improve your final answer.</p>
    `;
    moduleContent.appendChild(finishBlock);
    finishBlock.querySelector("#finish-course-button").addEventListener("click", () => {
      showCourseCompletionMessage();
      finishBlock.querySelector("#course-completion-message").classList.remove("hidden");
    });
    finishBlock.querySelector("#review-course-button").addEventListener("click", () => {
      setActiveModule(0);
    });
    return;
  }

  const topic = window.topics.find((item) => item.id === selectedTopicId);
  if (!topic) {
    selectedTopicId = null;
    renderGuidedPractice();
    return;
  }

  const lessonHeader = document.createElement("section");
  lessonHeader.className = "section-block";
  lessonHeader.innerHTML = `
    <button class="secondary-button back-to-topics-button" type="button">Back to topic choices</button>
    <h3 class="section-heading">${topic.title} - Guided Topic Practice</h3>
    <p>${topic.summary}</p>
    <p class="small-copy"><strong>Question:</strong> ${topic.question}</p>
  `;
  moduleContent.appendChild(lessonHeader);

  lessonHeader.querySelector(".back-to-topics-button").addEventListener("click", () => {
    selectedTopicId = null;
    renderGuidedPractice();
  });

  const sentenceItems = topic.sentenceBuilders.map((entry) => `
    <div class="sentence-item">
      <p class="sentence-label">Good but limited sentence</p>
      <p class="sentence-weak">${entry.weak}</p>
      <p class="sentence-label">Excellent / Band 9 sentence</p>
      <p class="sentence-strong">${entry.strong}</p>
      <div class="feedback-grid">
        <div><strong>What is already good:</strong><p>The idea is relevant and understandable.</p></div>
        <div><strong>What is still limited:</strong><p>It needs more precision, explanation, balance, or evaluation.</p></div>
        <div><strong>What the excellent version improves:</strong><p>It adds cause and effect, mature vocabulary, balance, and exam control.</p></div>
        <div><strong>AO4/AO5 note:</strong><p>AO4 improves because the idea is clearer and more developed. AO5 improves because the language is more precise and controlled.</p></div>
      </div>
    </div>
  `).join("");

  const annotationNotes = getAnnotationNotes(topic);
  const modelParagraphs = topic.modelAnswer.map((part, index) => `
    <div class="model-paragraph-block">
      <p><span class="highlight-${part.type}">${part.text}</span></p>
      <p class="annotation-note"><strong>Paragraph ${index + 1} note:</strong> ${annotationNotes[index] || "This paragraph supports the argument and links to the question."}</p>
    </div>
  `).join("");

  const topicWorkshop = document.createElement("section");
  topicWorkshop.className = "guided-workshop";
  topicWorkshop.innerHTML = `
    ${buildStep("Step 1: Decode the Question", `
      <p><strong>Command words:</strong> ${topic.commandWords}</p>
      <p><strong>Hidden debate:</strong> ${topic.hiddenDebate}</p>
      <p><strong>Examiner wants:</strong> ${topic.examinerExpects}</p>
    `, true)}
    ${buildStep("Step 2: Plan Both Sides", `
      <div class="detail-grid two-column">
        <div class="detail-box emphasis"><h4>Side A</h4><p>${topic.sideA}</p></div>
        <div class="detail-box caution"><h4>Side B</h4><p>${topic.sideB}</p></div>
      </div>
      <div class="detail-grid">
        <div class="detail-box strong-highlight"><h4>Balanced view</h4><p>${topic.balancedOpinion}</p></div>
        <div class="detail-box note"><h4>Final position</h4><p>${topic.finalPosition}</p></div>
      </div>
    `)}
    ${buildStep("Step 3: Improve Sentences", `<div class="sentence-list">${sentenceItems}</div>`)}
    ${buildStep("Step 4: Build One Paragraph", `
      <p>Use the boxes below to plan one strong body paragraph. Then preview how the parts fit together.</p>
      <div class="paragraph-grid">
        <label><span>Point</span><textarea id="pb-point" placeholder="Main point"></textarea></label>
        <label><span>Reason</span><textarea id="pb-explain" placeholder="Why is this point true?"></textarea></label>
        <label><span>Example</span><textarea id="pb-evidence" placeholder="Realistic example or detail"></textarea></label>
        <label><span>Explanation</span><textarea id="pb-analysis" placeholder="What does this mean?"></textarea></label>
        <label><span>Evaluation</span><textarea id="pb-evaluation" placeholder="Add a stronger thought or contrast"></textarea></label>
        <label><span>Link back to question</span><textarea id="pb-link" placeholder="Connect to the question"></textarea></label>
      </div>
      <button class="primary-button paragraph-preview-button" type="button">Preview paragraph</button>
      <div class="detail-box note paragraph-preview-box"><h4>Paragraph preview</h4><p id="paragraph-preview">Your paragraph preview will appear here.</p></div>
      <div class="review-prompt">
        <h4>Review your paragraph</h4>
        <ul>
          <li>Did I make one clear point?</li>
          <li>Did I explain why it matters?</li>
          <li>Did I use a realistic example?</li>
          <li>Did I add evaluation?</li>
          <li>Did I link back to the question?</li>
        </ul>
      </div>
    `)}
    ${buildStep("Step 5: Read the Band 9 Model Answer", `
      <p class="model-word-count"><strong>Model answer word count:</strong> ${getModelAnswerWordCount(topic)} words</p>
      <div class="model-answer" id="model-answer">${modelParagraphs}</div>
    `)}
    ${buildStep("Step 6: Study the Annotation", `
      <div class="legend-box">
        <h4>Annotation legend</h4>
        <div class="legend-grid">
          <div><span class="highlight-theme legend-dot"></span>Theme / main point</div>
          <div><span class="highlight-support legend-dot"></span>Supporting detail</div>
          <div><span class="highlight-analysis legend-dot"></span>Explanation / analysis</div>
          <div><span class="highlight-contrast legend-dot"></span>Contrast</div>
          <div><span class="highlight-evaluation legend-dot"></span>Evaluation</div>
          <div><span class="highlight-link legend-dot"></span>Link to question</div>
        </div>
      </div>
      <div class="annotation-note-list">
        ${annotationNotes.map((note, index) => `<p><strong>Paragraph ${index + 1} note:</strong> ${note}</p>`).join("")}
      </div>
    `)}
    ${buildStep("Step 7: Write Your Full Essay", `
    <div class="practice-meta">
      <p class="small-copy"><strong>Target: approximately 400 words.</strong> Use the planning work above and the model answer as a guide.</p>
      <div class="practice-controls">
        <div class="counter essay-counter">Word count: <strong id="word-count">0</strong></div>
          <div class="word-warning" id="word-warning" aria-live="polite"></div>
        <div class="button-group">
          <button id="save-draft" class="secondary-button" type="button">Save Draft</button>
          <button id="clear-draft" class="secondary-button" type="button">Clear Draft</button>
          <button id="copy-essay" class="primary-button" type="button">Copy Answer</button>
        </div>
      </div>
    </div>
    <div class="essay-grid">
      <label><span>Introduction <em>50-70 words</em></span><textarea id="essay-intro" class="essay-field"></textarea></label>
      <label><span>Body Paragraph 1 <em>90-110 words</em></span><textarea id="essay-body-1" class="essay-field"></textarea></label>
      <label><span>Body Paragraph 2 <em>90-110 words</em></span><textarea id="essay-body-2" class="essay-field"></textarea></label>
      <label><span>Body Paragraph 3 / Evaluation <em>90-110 words</em></span><textarea id="essay-body-3" class="essay-field"></textarea></label>
      <label><span>Conclusion <em>40-60 words</em></span><textarea id="essay-conclusion" class="essay-field"></textarea></label>
    </div>
    <div class="review-prompt">
      <h4>Review your full essay</h4>
      <ul>
        <li>Did I answer the exact question?</li>
        <li>Did I consider both sides?</li>
        <li>Did I develop my ideas instead of listing them?</li>
        <li>Did I use realistic examples or details?</li>
        <li>Did I include evaluation and contrast?</li>
        <li>Did I link paragraphs back to the question?</li>
        <li>Did I write in a formal, controlled tone?</li>
        <li>Does my conclusion give a clear final judgement?</li>
        <li>Is my answer close to approximately 400 words?</li>
        <li>Are my grammar, punctuation, spelling, and paragraphing controlled?</li>
      </ul>
    </div>
    `)}
    ${buildStep("Step 8: Self-Check", `
      <div class="checklist-grid" id="topic-checklist-grid"></div>
      <div class="topic-completion-box">
        <button class="primary-button" id="topic-complete-button" type="button">Mark this topic practice complete</button>
        <p class="course-completion-message hidden" id="topic-complete-message">Topic practice saved as complete.</p>
      </div>
      <div class="button-group final-topic-actions">
        <button class="secondary-button back-to-topics-button-bottom" type="button">Back to topic choices</button>
        <button class="primary-button finish-course-topic-button" type="button">Finish Course</button>
        <button class="secondary-button review-course-topic-button" type="button">Review Course</button>
      </div>
      <p class="course-completion-message hidden" id="topic-course-completion-message">You have completed the Q9 Discursive Writing Course. You can now return to any topic, rewrite your essay, or use the checklist to improve your final answer.</p>
    `)}
  `;
  moduleContent.appendChild(topicWorkshop);

  const topicSteps = Array.from(topicWorkshop.querySelectorAll(".topic-step"));
  topicSteps.forEach((step, index) => {
    const previousButton = step.querySelector(".previous-step-button");
    const nextStepButton = step.querySelector(".next-step-button");
    previousButton.disabled = index === 0;
    nextStepButton.disabled = index === topicSteps.length - 1;
    previousButton.addEventListener("click", () => {
      if (index === 0) return;
      step.open = false;
      topicSteps[index - 1].open = true;
      topicSteps[index - 1].scrollIntoView({ behavior: "smooth", block: "start" });
    });
    nextStepButton.addEventListener("click", () => {
      if (index === topicSteps.length - 1) return;
      step.open = false;
      topicSteps[index + 1].open = true;
      topicSteps[index + 1].scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const topicDraftKey = `${draftPrefix}${topic.id}`;
  const paragraphFields = [
    document.getElementById("pb-point"),
    document.getElementById("pb-explain"),
    document.getElementById("pb-evidence"),
    document.getElementById("pb-analysis"),
    document.getElementById("pb-evaluation"),
    document.getElementById("pb-link")
  ];
  const essayFields = Array.from(document.querySelectorAll(".essay-field"));
  const wordCountElement = document.getElementById("word-count");
  const wordWarningElement = document.getElementById("word-warning");
  const previewBox = document.getElementById("paragraph-preview");
  const checklistGrid = document.getElementById("topic-checklist-grid");
  checklistGrid.innerHTML = "";
  [
    "I answered the exact question.",
    "I considered both sides.",
    "I developed my ideas instead of listing them.",
    "I used realistic examples or details.",
    "I included evaluation and contrast.",
    "I linked paragraphs back to the question.",
    "I wrote in a formal, controlled tone.",
    "My conclusion gives a clear final judgement.",
    "My answer is close to approximately 400 words.",
    "My grammar, punctuation, spelling, and paragraphing are controlled."
  ].forEach((item) => {
    const label = document.createElement("label");
    label.innerHTML = `<input type="checkbox" /> <span>${item}</span>`;
    checklistGrid.appendChild(label);
  });

  function updatePreview() {
    const [point, reason, example, explanation, evaluation, link] = paragraphFields.map((field) => field.value.trim());
    previewBox.textContent = `${point || "[Point]"} This matters because ${reason || "[reason]"}. For example, ${example || "[example]"}. This shows that ${explanation || "[explanation]"}. However, ${evaluation || "[evaluation]"}. Therefore, ${link || "[link back to the question]"}.`;
  }

  function updatePracticeCount() {
    const text = essayFields.map((field) => field.value.trim()).join(" ");
    const count = countWords(text);
    wordCountElement.textContent = count;
    if (count === 0) {
      wordWarningElement.textContent = "";
      wordWarningElement.className = "word-warning";
    } else if (count < 300) {
      wordWarningElement.textContent = "This may be underdeveloped for Section C.";
      wordWarningElement.className = "word-warning warning-low";
    } else if (count <= 450) {
      wordWarningElement.textContent = "Good exam-length range.";
      wordWarningElement.className = "word-warning good";
    } else if (count <= 520) {
      wordWarningElement.textContent = "Acceptable but check timing and control.";
      wordWarningElement.className = "word-warning warning-high";
    } else {
      wordWarningElement.textContent = "Likely too long for a 1-hour exam; reduce repetition.";
      wordWarningElement.className = "word-warning warning-high";
    }
  }

  function loadDraft() {
    const saved = localStorage.getItem(topicDraftKey);
    if (!saved) {
      paragraphFields.forEach((field) => field.value = "");
      essayFields.forEach((field) => field.value = "");
      updatePreview();
      updatePracticeCount();
      return;
    }

    try {
      const draft = JSON.parse(saved);
      paragraphFields.forEach((field, index) => {
        field.value = draft.paragraph?.[index] || "";
      });
      essayFields.forEach((field, index) => {
        field.value = draft.essay?.[index] || "";
      });
      updatePreview();
      updatePracticeCount();
    } catch {
      paragraphFields.forEach((field) => field.value = "");
      essayFields.forEach((field) => field.value = "");
      updatePreview();
      updatePracticeCount();
    }
  }

  function saveDraft() {
    const draft = {
      paragraph: paragraphFields.map((field) => field.value),
      essay: essayFields.map((field) => field.value)
    };
    localStorage.setItem(topicDraftKey, JSON.stringify(draft));
  }

  essayFields.forEach((field) => {
    field.addEventListener("input", () => {
      updatePracticeCount();
      saveDraft();
    });
  });

  paragraphFields.forEach((field) => {
    field.addEventListener("input", () => {
      saveDraft();
    });
  });
  document.querySelector(".paragraph-preview-button").addEventListener("click", () => {
    updatePreview();
    saveDraft();
  });

  const saveButton = document.getElementById("save-draft");
  const clearButton = document.getElementById("clear-draft");
  const copyButton = document.getElementById("copy-essay");

  saveButton.addEventListener("click", () => {
    saveDraft();
    saveButton.textContent = "Saved";
    setTimeout(() => {
      saveButton.textContent = "Save Draft";
    }, 1400);
  });

  clearButton.addEventListener("click", () => {
    paragraphFields.forEach((field) => field.value = "");
    essayFields.forEach((field) => field.value = "");
    saveDraft();
    updatePreview();
    updatePracticeCount();
  });

  copyButton.addEventListener("click", () => {
    const text = [
      `Introduction:\n${essayFields[0].value.trim()}`,
      `Body Paragraph 1:\n${essayFields[1].value.trim()}`,
      `Body Paragraph 2:\n${essayFields[2].value.trim()}`,
      `Body Paragraph 3 / Evaluation:\n${essayFields[3].value.trim()}`,
      `Conclusion:\n${essayFields[4].value.trim()}`
    ].join("\n\n");

    navigator.clipboard.writeText(text).then(() => {
      copyButton.textContent = "Copied!";
      setTimeout(() => {
        copyButton.textContent = "Copy Answer";
      }, 1400);
    }).catch(() => {
      copyButton.textContent = "Copy failed";
      setTimeout(() => {
        copyButton.textContent = "Copy Answer";
      }, 1400);
    });
  });

  document.getElementById("topic-complete-button").addEventListener("click", () => {
    saveCompletedTopic(topic.id, true);
    document.getElementById("topic-complete-message").classList.remove("hidden");
  });

  document.querySelector(".back-to-topics-button-bottom").addEventListener("click", () => {
    selectedTopicId = null;
    renderGuidedPractice();
  });

  document.querySelector(".finish-course-topic-button").addEventListener("click", () => {
    showCourseCompletionMessage();
    document.getElementById("topic-course-completion-message").classList.remove("hidden");
  });

  document.querySelector(".review-course-topic-button").addEventListener("click", () => {
    setActiveModule(0);
  });

  loadDraft();
}

function setActiveModule(index) {
  if (index < 0 || index >= modules.length) {
    return;
  }

  currentModuleIndex = index;
  selectedTopicId = null;
  saveProgress();
  renderModule();
}

homeButton.addEventListener("click", () => {
  setActiveModule(0);
});

backButton.addEventListener("click", () => {
  if (modules[currentModuleIndex].id === "guided-practice" && selectedTopicId) {
    selectedTopicId = null;
    renderGuidedPractice();
    return;
  }
  setActiveModule(currentModuleIndex - 1);
});

nextButton.addEventListener("click", () => {
  if (currentModuleIndex === modules.length - 1) {
    showCourseCompletionMessage();
    return;
  }
  setActiveModule(currentModuleIndex + 1);
});

completeButton.addEventListener("click", () => {
  const moduleId = modules[currentModuleIndex].id;
  moduleCompleted[moduleId] = !moduleCompleted[moduleId];
  saveProgress();
  updateProgressUI();
  setButtonStates();
});

window.addEventListener("DOMContentLoaded", () => {
  accessForm.addEventListener("submit", handleAccessSubmit);
  logoutButton.addEventListener("click", logOutOfCourse);
  if (hasCourseAccess()) {
    showCourse();
  } else {
    showAccessScreen();
  }
});
