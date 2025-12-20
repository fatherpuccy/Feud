import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import axios from "axios";

function extractBaseUrl(doc) {
  if (doc.openapi && Array.isArray(doc.servers) && doc.servers.length) {
    return String(doc.servers[0].url);
  }
  const scheme = Array.isArray(doc.schemes) && doc.schemes.length ? doc.schemes[0] : "https";
  const host = doc.host || "";
  const basePath = doc.basePath || "";
  return `${scheme}://${host}${basePath}`;
}

function fillPathParams(p) {
  return p.replace(/\{([^}]+)\}/g, () => "1");
}

async function probeDoc(filePath) {
  const raw = await readFile(filePath, "utf8");
  const doc = JSON.parse(raw);
  const baseURL = extractBaseUrl(doc).replace(/\/$/, "");
  const client = axios.create({ baseURL, validateStatus: () => true, withCredentials: true });
  const paths = doc.paths || {};
  const results = [];
  for (const p of Object.keys(paths)) {
    const item = paths[p] || {};
    for (const method of Object.keys(item)) {
      if (["get", "post", "put", "patch", "delete", "head", "options"].includes(method)) {
        const targetMethod = method.toLowerCase() === "get" ? "get" : "options";
        const url = fillPathParams(p);
        try {
          const res = await client.request({ url, method: targetMethod });
          results.push({ method, url: baseURL + url, status: res.status, ok: true });
        } catch (e) {
          results.push({ method, url: baseURL + url, status: e?.response?.status, ok: false });
        }
      }
    }
  }
  return results;
}

async function main() {
  const dir = process.argv[2] || path.join(process.cwd(), "src", "api", "swagger");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  if (!files.length) {
    console.log("No Swagger JSON files found in:", dir);
    process.exit(0);
  }
  for (const f of files) {
    const p = path.join(dir, f);
    console.log(`\nProbing API defined in ${p}`);
    const res = await probeDoc(p);
    for (const r of res) {
      console.log(`${r.ok ? "OK" : "ERR"}: [${r.method.toUpperCase()}] ${r.url} -> ${r.status ?? "n/a"}`);
    }
  }
}

// Execute unconditionally to avoid Windows path issues with import.meta.url
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
