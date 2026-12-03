<script>
  import { buildPrompt, examples, generateFromText, zipProject } from "../lib/core.js";

  const VALIDATE_DELAY_MS = 250;

  let description = $state("");
  let specText = $state("");
  let copyLabel = $state("Copy prompt");
  let promptOpen = $state(false);
  let promptElement;
  let result = $state({ status: "empty" });

  const prompt = $derived(buildPrompt(description));

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      copyLabel = "Copied";
    } catch {
      // Clipboard can be blocked; show and select the prompt so the person can copy it by hand.
      copyLabel = "Press Ctrl+C or Cmd+C to copy";
      promptOpen = true;
      setTimeout(() => window.getSelection().selectAllChildren(promptElement));
    }
    setTimeout(() => (copyLabel = "Copy prompt"), 2500);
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
      ["Project", spec.name],
      ["Framework", spec.framework],
      ["Database", spec.database ?? "none"],
      ["Modules", spec.modules?.length ? spec.modules.join(", ") : "none"],
      ["Entities", spec.entities?.length ? spec.entities.map((e) => e.name).join(", ") : "none"],
    ];
  });
</script>

<ol class="steps">
  <li class="step">
    <h2><span class="num">1</span> Describe your project and copy the prompt</h2>
    <p class="hint">
      Write what your backend does: its main entities, their fields and how they relate. You can also leave this empty
      and describe it in your AI chat.
    </p>
    <label class="visually-hidden" for="description">Project description</label>
    <textarea
      id="description"
      rows="4"
      bind:value={description}
      placeholder="A library API. Books have a title, an ISBN and a publish date. Members borrow books through loans with a due date."
    ></textarea>
    <div class="row">
      <button class="primary" onclick={copyPrompt}>{copyLabel}</button>
      <span class="muted">Paste it into ChatGPT, Claude, Gemini or any AI you use.</span>
    </div>
    <details bind:open={promptOpen}>
      <summary>Show the prompt</summary>
      <pre class="prompt" bind:this={promptElement}>{prompt}</pre>
    </details>
  </li>

  <li class="step">
    <h2><span class="num">2</span> Paste the JSON your AI returned</h2>
    <div class="row between">
      <label for="spec">JSON spec</label>
      <select aria-label="Load an example" onchange={loadExample}>
        <option value="">Load an example...</option>
        {#each examples as example (example.id)}
          <option value={example.id}>{example.spec.name} ({example.spec.database ?? "no database"})</option>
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
          <strong>Fix these and paste again, or send them back to your AI:</strong>
          <ul>
            {#each result.issues as issue, index (index)}
              <li>
                {#if issue.path}<code class="path">{issue.path}</code>{/if}
                {issue.message}
              </li>
            {/each}
          </ul>
        </div>
      {:else if result.status === "valid"}
        <div class="box ok"><strong>Valid spec.</strong> {result.files.length} files ready.</div>
      {/if}
    </div>
  </li>

  <li class="step">
    <h2><span class="num">3</span> Download your project</h2>
    {#if summary}
      <dl class="summary">
        {#each summary as [label, value] (label)}
          <dt>{label}</dt>
          <dd>{value}</dd>
        {/each}
      </dl>
      <button class="primary" onclick={download}>Download {result.spec.name}.zip</button>
      <details>
        <summary>Files in the ZIP</summary>
        <ul class="files">
          {#each result.files as file (file.path)}
            <li><code>{file.path}</code></li>
          {/each}
        </ul>
      </details>
    {:else}
      <p class="muted">The download appears here once the JSON is valid.</p>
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
