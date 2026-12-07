import assert from "assert";
import { resolveHost, isLoopbackHost, buildAllowedOrigins, isOriginAllowed } from "./network";

let passed = 0;
function check(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e: any) { console.log(`  FAIL ${name}\n       ${e.message}`); process.exitCode = 1; }
}

console.log("resolveHost");
check("defaults to loopback when unset", () => assert.strictEqual(resolveHost(undefined), "127.0.0.1"));
check("defaults to loopback when empty or whitespace", () => {
  assert.strictEqual(resolveHost(""), "127.0.0.1");
  assert.strictEqual(resolveHost("   "), "127.0.0.1");
});
check("honours an explicit opt-in", () => assert.strictEqual(resolveHost("0.0.0.0"), "0.0.0.0"));

console.log("isLoopbackHost");
check("loopback spellings are loopback", () => {
  for (const h of ["127.0.0.1", "localhost", "::1"]) assert.strictEqual(isLoopbackHost(h), true);
});
check("all-interfaces and LAN addresses are not", () => {
  for (const h of ["0.0.0.0", "::", "192.168.1.5"]) assert.strictEqual(isLoopbackHost(h), false);
});

console.log("origin allow-list");
const allowed = buildAllowedOrigins(3000);
check("own dashboard origins are allowed", () => {
  assert.strictEqual(isOriginAllowed("http://127.0.0.1:3000", allowed), true);
  assert.strictEqual(isOriginAllowed("http://localhost:3000", allowed), true);
});
check("no Origin header (CLI / curl) passes", () => assert.strictEqual(isOriginAllowed(undefined, allowed), true));
check("another website is rejected", () => assert.strictEqual(isOriginAllowed("https://evil.example", allowed), false));
check("same host on a different port is rejected", () => assert.strictEqual(isOriginAllowed("http://localhost:5173", allowed), false));
check("look-alike host is rejected", () => assert.strictEqual(isOriginAllowed("http://localhost.evil.example:3000", allowed), false));
check("'null' origin (sandboxed iframe / file://) is rejected", () => assert.strictEqual(isOriginAllowed("null", allowed), false));
check("CORS_ORIGINS adds dev origins, trims spaces and trailing slashes", () => {
  const withDev = buildAllowedOrigins(3000, " http://localhost:5173/ , https://x.test ,, ");
  assert.strictEqual(isOriginAllowed("http://localhost:5173", withDev), true);
  assert.strictEqual(isOriginAllowed("https://x.test", withDev), true);
  assert.strictEqual(isOriginAllowed("https://evil.example", withDev), false);
});
check("port is part of the allowed origin", () => {
  assert.strictEqual(isOriginAllowed("http://localhost:3000", buildAllowedOrigins(4000)), false);
  assert.strictEqual(isOriginAllowed("http://localhost:4000", buildAllowedOrigins(4000)), true);
});

console.log(`\n${passed} checks passed${process.exitCode ? " — WITH FAILURES" : ""}`);