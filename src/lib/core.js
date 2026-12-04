// Bundles the core repo (schema, prompt, templates) so the browser needs no server.
import { generate, unsupportedIssues } from "../../core/engine/src/generate.js";
import { formatMessage } from "../../core/engine/src/issues.js";
import { parseSpecText } from "../../core/engine/src/parse.js";
import { buildPrompt as renderPrompt } from "../../core/engine/src/prompt.js";
import { createZip } from "../../core/engine/src/zip.js";
import schema from "../../core/spec/schemas/backend-1.0.schema.json";
import validate from "../generated/validate-backend.js";
import promptTemplate from "../../core/spec/prompts/backend-1.0.md.mustache?raw";

const TEMPLATES_DIR = "../../core/templates/";

const configs = import.meta.glob("../../core/templates/*/framework.json", { eager: true, import: "default" });
const manifests = import.meta.glob("../../core/templates/*/manifest.json", { eager: true, import: "default" });
const templateFiles = import.meta.glob("../../core/templates/*/files/**", { eager: true, query: "?raw", import: "default" });
const exampleFiles = import.meta.glob("../../core/spec/examples/backend/*.json", { eager: true, import: "default" });

const frameworkConfigs = Object.values(configs);
const configByName = Object.fromEntries(frameworkConfigs.map((config) => [config.framework, config]));

function loadFramework(name) {
  const dir = `${TEMPLATES_DIR}${name}`;
  const config = configs[`${dir}/framework.json`];
  if (!config) throw new Error(`Unknown framework "${name}"`);
  return {
    config,
    manifest: manifests[`${dir}/manifest.json`],
    readTemplate: (path) => {
      const text = templateFiles[`${dir}/files/${path}`];
      if (text === undefined) throw new Error(`Missing template "${path}"`);
      return text;
    },
  };
}

// Only examples the current templates can generate are offered.
export const examples = Object.entries(exampleFiles)
  .map(([path, spec]) => ({ id: path.split("/").pop().replace(".json", ""), spec }))
  .filter(({ spec }) => configByName[spec.framework] && !unsupportedIssues(spec, configByName[spec.framework]).length);

export function buildPrompt(description) {
  const example = examples.find((e) => e.id === "fastapi-shop")?.spec ?? examples[0].spec;
  return renderPrompt(promptTemplate, { schema, example, configs: frameworkConfigs, description });
}

// Returns { spec, files } or throws SpecError / Error.
export async function generateFromText(text) {
  const spec = parseSpecText(text);
  const files = await generate(spec, { validate, loadFramework });
  return { spec, files };
}

export function zipProject(spec, files) {
  return createZip(files, spec.name);
}

// catalog: translated issue texts by code; missing codes fall back to English.
export function describeIssue(issue, catalog) {
  return issue.code ? formatMessage(issue.code, issue.params, catalog) : issue.message;
}
