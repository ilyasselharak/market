#!/usr/bin/env node
// Gives a role to an existing account, from the terminal only (the browser can never set a role).
//   npm run promote -- you@example.com            → ADMIN
//   npm run promote -- you@example.com STAFF
//   npm run promote -- you@example.com ADMIN --prod
import { spawnSync } from "node:child_process";

const [email, roleArg, ...rest] = process.argv.slice(2);
const role = (roleArg && !roleArg.startsWith("--") ? roleArg : "ADMIN").toUpperCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["ADMIN", "STAFF", "CUSTOMER"].includes(role)) {
  console.error("Usage: npm run promote -- <email> [ADMIN|STAFF|CUSTOMER] [--prod]");
  process.exit(1);
}
const flags = [...(roleArg?.startsWith("--") ? [roleArg] : []), ...rest].filter((f) => f === "--prod");
const args = ["convex", "run", "seed:promote", JSON.stringify({ email: email.toLowerCase(), role }), ...flags];
const r = spawnSync("npx", args, { stdio: "inherit" });
process.exit(r.status ?? 1);
