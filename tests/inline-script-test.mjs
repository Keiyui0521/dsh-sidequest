import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { escapeInlineScript } from "../src/server/inline-script.js";
const fixture = `'<html><head></head><body></body></html></ScRiPt>'`;
assert.equal(
  vm.runInNewContext(escapeInlineScript(fixture)),
  vm.runInNewContext(fixture),
);
const source = escapeInlineScript(
  readFileSync(new URL("../dist/vendor.js", import.meta.url), "utf8"),
);
assert.doesNotMatch(source, /<\/?(?:script|head|body)\b/i);
assert.doesNotThrow(() => new vm.Script(source));
console.log(
  "PASS vendor injection preserves JavaScript and cannot break host HTML placement",
);
