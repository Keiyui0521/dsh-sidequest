import assert from "node:assert/strict";
import { createDshAdapter } from "../src/adapters/dsh-llm.js";
let ordinary = 0,
  temporary = 0;
const llm = {
  listProviders: () => [],
  listModels: () => [],
  prepareCall: async (config) => ({
    config,
    async *stream() {
      ordinary++;
      yield { type: "text-delta", text: "normal" };
    },
  }),
};
const request = {
  route: JSON.stringify(["acp", "test"]),
  messages: [
    {
      role: "user",
      content: [
        { type: "text", text: "Explain this image" },
        { type: "image", attachment: { attachmentId: "test" } },
      ],
    },
  ],
  signal: new AbortController().signal,
};
const bridge = {
  version: 1,
  mode: "tool-free",
  async *stream(options) {
    temporary++;
    assert.equal(options.sessionId, undefined);
    assert.equal(
      options.messages[0].content[1].attachment.attachmentId,
      "test",
    );
    assert.deepEqual(
      options.tools.map((t) => t.name),
      ["request_branch_approval"],
    );
    yield {
      type: "block-end",
      block: {
        type: "tool-call",
        name: "request_branch_approval",
        arguments: JSON.stringify({
          reason: "需要修改文件",
          task: "修改测试文件",
        }),
      },
    };
    yield { type: "finish", reason: { kind: "stop" } };
  },
};
const adapter = createDshAdapter(llm, {
  temporaryProvider: (p) => (p === "acp" ? bridge : undefined),
});
const chunks = [];
for await (const chunk of adapter.stream(request)) chunks.push(chunk);
assert.equal(temporary, 1);
assert.equal(ordinary, 0);
assert.equal(chunks[0].type, "branch-approval");
const unsafe = createDshAdapter(llm, {
  temporaryProvider: () => ({ ...bridge, mode: "native" }),
});
await assert.rejects(async () => {
  for await (const c of unsafe.stream(request)) {
  }
}, /不兼容/);
assert.equal(temporary, 1);
const fallback = createDshAdapter(llm);
for await (const c of fallback.stream(request)) {
}
assert.equal(ordinary, 1);
const abort = new AbortController();
abort.abort();
await assert.rejects(async () => {
  for await (const c of adapter.stream({ ...request, signal: abort.signal })) {
  }
}, /abort/i);
assert.equal(temporary, 1);
console.log(
  "PASS explicit temporary bridge, attachments, approval-only tools, no parent identity, incompatible bridge rejection and cancellation",
);
