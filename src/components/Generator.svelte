<script>
  import { buildPrompt, describeIssue, examples, generateFromText, zipProject } from "../lib/core.js";
  import { fill } from "../lib/i18n.js";

  // text: the "generator" section of a dictionary in src/i18n/; issueMessages: its "issues" section.
  let { text, issueMessages } = $props();

  const VALIDATE_DELAY_MS = 250;

  let description = $state("");
  let specText = $state("");
  let copyLabel = $state(text.copy);
  let promptOpen = $state(false);
  let promptElement;
  let result = $state({ status: "empty" });

  const prompt = $derived(buildPrompt(description));

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      copyLabel = text.copied;
    } catch {
      // Clipboard can be blocked; show and select the prompt so the person can copy it by hand.
      copyLabel = text.copyManually;
      promptOpen = true;
      setTimeout(() => window.getSelection().selectAllChildren(promptElement));
    }
    setTimeout(() => (copyLabel = text.copy), 2500);
  }

  // Run counter: a slow older run must not overwrite a newer result.
  let runId = 0;
  let timer;

  async function check(text) {
    const id = ++runId;
    if (!text.trim()) {
      result = { status: "empty" };
      return;
    }
    try {
      const { spec, files } = await generateFromText(text);
      if (id === runId) result = { status: "valid", spec, files };
    } catch (error) {
      if (id !== runId) return;
      const issues = error.issues ?? [{ path: "", message: error.message }];
      result = { status: "invalid", issues };
    }
  }

  function onSpecInput() {
    clearTimeout(timer);
    timer = setTimeout(() => check(specText), VALIDATE_DELAY_MS);
  }

  function loadExample(event) {
    const example = examples.find((e) => e.id === event.currentTarget.value);
    event.currentTarget.value = "";
    if (!example) return;
    specText = JSON.stringify(example.spec, null, 2);
    check(specText);
  }

  function download() {
    const { spec, files } = result;
    const blob = new Blob([zipProject(spec, files)], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${spec.name}.zip`;
    link.click();
    // The click starts the download synchronously, so the URL can be released afterwards.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const summary = $derived.by(() => {
    if (result.status !== "valid") return null;
    const { spec } = result;
    return [
      [text.project, spec.name],
      [text.framework, spec.framework],
      [text.database, spec.database ?? text.noneDatabase],
      [text.modules, spec.modules?.length ? spec.modules.join(", ") : text.noneList],
      [text.entities, spec.entities?.length ? spec.entities.map((e) => e.name).join(", ") : text.noneList],
    ];
  });
</script>

<ol class="steps">
  <li class="step">
    <h2><span class="num">1</span> {text.step1Title}</h2>
    <p class="hint">{text.step1Hint}</p>
    <label class="visually-hidden" for="description">{text.descriptionLabel}</label>
    <textarea
      id="description"
      rows="4"
      bind:value={description}
      placeholder={text.descriptionPlaceholder}
    ></textarea>
    <div class="row">
      <button class="primary" onclick={copyPrompt}>{copyLabel}</button>
      <span class="muted">{text.pasteHint}</span>
    </div>
    {#if text.promptNote}
      <p class="note">{text.promptNote}</p>
    {/if}
    <details bind:open={promptOpen}>
      <summary>{text.showPrompt}</summary>
      <pre class="prompt" bind:this={promptElement}>{prompt}</pre>
    </details>
  </li>

  <li class="step">
    <h2><span class="num">2</span> {text.step2Title}</h2>
    <div class="row between">
      <label for="spec">{text.specLabel}</label>
      <select aria-label={text.loadExample} onchange={loadExample}>
        <option value="">{text.loadExample}</option>
        {#each examples as example (example.id)}
          <option value={example.id}>{example.spec.name} ({example.spec.database ?? text.noDatabase})</option>
        {/each}
      </select>
    </div>
    <textarea
      id="spec"
      class="code"
      rows="14"
      spellcheck="false"
      bind:value={specText}
      oninput={onSpecInput}
      placeholder={'{ "specVersion": "1.0", "projectType": "backend", ... }'}
    ></textarea>

    <div class="status" aria-live="polite">
      {#if result.status === "invalid"}
        <div class="box error">
          <strong>{text.fixIssues}</strong>
          <ul>
            {#each result.issues as issue, index (index)}
              <li>
                {#if issue.path}<code class="path">{issue.path}</code>{/if}
                {describeIssue(issue, issueMessages)}
              </li>
            {/each}
          </ul>
        </div>
      {:else if result.status === "valid"}
        <div class="box ok"><strong>{text.valid}</strong> {fill(text.filesReady, { count: result.files.length })}</div>
      {/if}
    </div>
  </li>

  <li class="step">
    <h2><span class="num">3</span> {text.step3Title}</h2>
    {#if summary}
      <dl class="summary">
        {#each summary as [label, value] (label)}
          <dt>{label}</dt>
          <dd>{value}</dd>
        {/each}
      </dl>
      <button class="primary" onclick={download}>{fill(text.download, { file: `${result.spec.name}.zip` })}</button>
      <details>
        <summary>{text.filesInZip}</summary>
        <ul class="files">
          {#each result.files as file (file.path)}
            <li><code>{file.path}</code></li>
          {/each}
        </ul>
      </details>
    {:else}
      <p class="muted">{text.downloadHint}</p>
    {/if}
  </li>
</ol>

<style>
  .steps {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 1.25rem;
  }
  .step {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.25rem 1.5rem;
  }
  h2 {
    font-size: 1.1rem;
    margin: 0 0 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .num {
    display: inline-grid;
    place-items: center;
    width: 1.7rem;
    height: 1.7rem;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    font-size: 0.9rem;
    flex: none;
  }
  .hint,
  .muted {
    color: var(--muted);
    font-size: 0.92rem;
  }
  .hint {
    margin: 0 0 0.75rem;
  }
  .note {
    font-size: 0.92rem;
    margin: 0;
    padding: 0.6rem 0.8rem;
    border-left: 3px solid var(--accent);
    background: var(--bg);
    border-radius: 4px;
  }
  textarea,
  select {
    width: 100%;
    box-sizing: border-box;
    font: inherit;
    color: inherit;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.6rem 0.75rem;
  }
  select {
    width: auto;
    padding: 0.35rem 0.5rem;
  }
  textarea:focus,
  select:focus,
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .code,
  pre,
  code {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 0.85rem;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin: 0.75rem 0;
  }
  .row.between {
    justify-content: space-between;
    margin-top: 0;
  }
  button.primary {
    font: inherit;
    font-weight: 600;
    background: var(--accent);
    color: var(--on-accent);
    border: none;
    border-radius: 8px;
    padding: 0.6rem 1.1rem;
    cursor: pointer;
  }
  button.primary:hover {
    filter: brightness(1.08);
  }
  details {
    margin-top: 0.75rem;
  }
  summary {
    cursor: pointer;
    color: var(--muted);
  }
  .prompt {
    max-height: 22rem;
    overflow: auto;
    white-space: pre-wrap;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.75rem;
  }
  .status {
    margin-top: 0.75rem;
  }
  .box {
    border-radius: 8px;
    padding: 0.75rem 1rem;
    font-size: 0.95rem;
  }
  .path {
    margin-right: 0.4rem;
  }
  .box ul {
    margin: 0.5rem 0 0;
    padding-left: 1.2rem;
  }
  .error {
    background: var(--error-bg);
    border: 1px solid var(--error-border);
  }
  .ok {
    background: var(--ok-bg);
    border: 1px solid var(--ok-border);
  }
  .summary {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 0.3rem 1rem;
    margin: 0 0 1rem;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .files {
    columns: 2 16rem;
    padding-left: 1.2rem;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>
