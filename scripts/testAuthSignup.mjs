import axios from "axios";
import { readFile } from "node:fs/promises";

async function getAuthBase() {
  const p = new URL('../src/api/authenticationService.js', import.meta.url);
  const src = await readFile(p, 'utf8');
  const m = src.match(/export const SERVICE_BASE_URL = "([^"]+)"/);
  if (m) return m[1];
  throw new Error('Could not parse SERVICE_BASE_URL from authenticationService.js');
}

async function main() {
  const base = (process.env.REACT_APP_API_BASE_URL || process.env.REACT_APP_API_URL) || await getAuthBase();
  const url = String(base).replace(/\/$/, "") + "/auth/signup";
  const client = axios.create({ validateStatus: () => true, timeout: 15000 });
  const res = await client.post(url, { username: "test-user", email: "test@example.com", password: "invalid", referral_code: "ABC123" }).catch((e) => ({ status: e?.response?.status, error: e?.message }));
  if (res?.status) {
    console.log(`Signup endpoint responded with status: ${res.status} at ${url}`);
  } else {
    console.log(`Signup request failed without status at ${url}:`, res?.error || 'unknown error');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

