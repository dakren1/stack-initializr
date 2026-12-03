// Precompiles the spec schema so the browser validates without eval (strict CSP).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import { AJV_OPTIONS } from "../core/engine/src/validator.js";

const schemaPath = new URL("../core/spec/schemas/backend-1.0.schema.json", import.meta.url);
const outDir = new URL("../src/generated/", import.meta.url);

const ajv = new Ajv2020({ ...AJV_OPTIONS, code: { source: true, esm: true } });
const validate = ajv.compile(JSON.parse(readFileSync(schemaPath, "utf8")));

// Ajv still emits require() for its runtime helpers even in ESM mode.
const imports = [];
const code = standaloneCode(ajv, validate).replace(/require\("([^"]+)"\)/g, (match, module) => {
  const name = `runtime${imports.length}`;
  imports.push(`import ${name} from "${module}.js";`);
  return name;
});

mkdirSync(outDir, { recursive: true });
writeFileSync(new URL("validate-backend.js", outDir), `${imports.join("\n")}\n${code}`);
console.log("Compiled backend-1.0 schema");
