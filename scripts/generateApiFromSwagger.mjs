import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

function toCamelCase(input) {
  return String(input)
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, (m) => m.toLowerCase());
}

function toPascalCase(input) {
  const c = toCamelCase(input);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function deriveFunctionName(method, p, operationId) {
  if (operationId) return toCamelCase(operationId);
  const parts = p
    .split("/")
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/^\{(.+?)\}$/);
      if (m) return `By${toPascalCase(m[1])}`;
      return toPascalCase(seg.replace(/[^a-zA-Z0-9]/g, " "));
    });
  return toCamelCase(`${method} ${parts.join(" ")}`);
}

function extractBaseUrl(doc) {
  if (doc.openapi && Array.isArray(doc.servers) && doc.servers.length) {
    return String(doc.servers[0].url);
  }
  const scheme = Array.isArray(doc.schemes) && doc.schemes.length ? doc.schemes[0] : "https";
  const host = doc.host || "";
  const basePath = doc.basePath || "";
  return `${scheme}://${host}${basePath}`;
}

async function generateFor(inputPath, serviceName) {
  const raw = await readFile(inputPath, "utf8");
  const doc = JSON.parse(raw);

  const baseURL = extractBaseUrl(doc);
  const paths = doc.paths || {};
  const operations = [];

  for (const p of Object.keys(paths)) {
    const item = paths[p] || {};
    for (const method of Object.keys(item)) {
      if (["get", "post", "put", "patch", "delete", "head", "options"].includes(method)) {
        const op = item[method] || {};
        const fn = deriveFunctionName(method, p, op.operationId);
        operations.push({ method: method.toUpperCase(), path: p, name: fn });
      }
    }
  }

  const imports = `import apiClient from "./apiClient";\nimport { handleApiError } from "./errors";`;
  const header = `${imports}\n\nexport const SERVICE_BASE_URL = ${JSON.stringify(baseURL)};\n`;

  const body = operations
    .map(({ method, path: p, name }) => {
      return `export async function ${name}(options = {}) {\n  const { pathParams = {}, query, data, headers } = options;\n  let url = ${JSON.stringify(p)};\n  url = url.replace(/\\{([^}]+)\\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));\n  try {\n    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: ${JSON.stringify(
        method
      )}, params: query, data, headers });\n    return res.data;\n  } catch (e) {\n    return handleApiError(e);\n  }\n}`;
    })
    .join("\n\n");

  const footer = `\n\nexport default { ${operations.map((o) => o.name).join(", ")} };\n`;

  const content = `${header}\n${body}${footer}`;

  const base = path.basename(inputPath).toLowerCase();
  let outName = serviceName ? serviceName : base.replace(/\.[^.]+$/, "");
  if (!serviceName) {
    if (/auth/.test(outName)) outName = "auth";
    if (/game/.test(outName)) outName = "game";
    if (/(pay|stripe)/.test(outName)) outName = "payment";
  }
  const fileName = `${outName}Service.js`;
  const outPath = path.join(process.cwd(), "src", "api", fileName);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, content, "utf8");
  return { fileName, outPath, operations: operations.length, baseURL };
}

async function main() {
  const [, , inputPath, nameArg] = process.argv;
  if (!inputPath) {
    console.error("Usage: node scripts/generateApiFromSwagger.mjs <swagger.json> [serviceName]");
    process.exit(1);
  }
  const result = await generateFor(inputPath, nameArg);
  console.log(
    `Generated ${result.fileName} with ${result.operations} endpoints (baseURL: ${result.baseURL})`
  );
}

// Execute when invoked via `node` (always in this project context)
main().catch((e) => {
  console.error(e);
  process.exit(1);
});

export default generateFor;
