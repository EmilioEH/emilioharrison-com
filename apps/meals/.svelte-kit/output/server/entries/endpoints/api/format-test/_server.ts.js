import { json } from "@sveltejs/kit";
import { g as getEnv } from "../../../../chunks/env.js";
import { F as FirestoreVersionConflictError, g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../chunks/firebase-rest.js";
import { k as askGemini, d as createGeminiClient, m as formatForCooking } from "../../../../chunks/cooking-format-core.js";
import { a as PICK_FIELDS } from "../../../../chunks/pick.js";
import { b as buildFormattingInput } from "../../../../chunks/normalize-recipe.js";
async function createClaudeClient(apiKey, onTry) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  return new Anthropic({
    apiKey,
    maxRetries: 4,
    fetch: (url, init) => {
      onTry();
      return fetch(url, init);
    }
  });
}
function toJsonSchema(schema) {
  const type = String(schema.type).toLowerCase();
  if (type === "array") return { type, items: toJsonSchema(schema.items ?? {}) };
  if (type !== "object") return { type };
  return {
    type,
    properties: Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([key, value]) => [key, toJsonSchema(value)])
    ),
    required: schema.required ?? [],
    additionalProperties: false
  };
}
function askClaude(client, { model, effort, maxTokens }, onCall) {
  return async (turns, schema, signal) => {
    const message = await client.messages.create(
      {
        model,
        max_tokens: maxTokens,
        thinking: { type: "adaptive" },
        output_config: { effort, format: { type: "json_schema", schema: toJsonSchema(schema) } },
        messages: turns.map(({ role, text: text2 }) => ({ role: role === "model" ? "assistant" : "user", content: text2 }))
      },
      { signal }
    );
    const text = message.content.reduce((last, block) => block.type === "text" ? block.text : last, "");
    const { input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens } = message.usage;
    onCall({
      text,
      inputTokens: input_tokens + (cache_creation_input_tokens ?? 0) + (cache_read_input_tokens ?? 0),
      outputTokens: output_tokens
    });
    if (message.stop_reason === "refusal") throw new Error("Claude declined to answer");
    return message.stop_reason === "end_turn" && text ? text : "(unfinished)";
  };
}
const WAYS = ["haiku", "haiku-more", "sonnet", "strong"];
const CLAUDE_MAX_TOKENS = 16e3;
const TESTED = {
  haiku: {
    company: "anthropic",
    price: { input: 0.1, output: 0.5 },
    settings: { model: "claude-haiku-5-5", effort: "medium", maxTokens: CLAUDE_MAX_TOKENS }
  },
  /** So cheap that extra thinking still costs less than the others. */
  "haiku-more": {
    company: "anthropic",
    price: { input: 0.1, output: 0.5 },
    settings: { model: "claude-haiku-5-5", effort: "high", maxTokens: CLAUDE_MAX_TOKENS }
  },
  /** Low, like the Gemini it is compared with. */
  sonnet: {
    company: "anthropic",
    price: { input: 2, output: 10 },
    settings: { model: "claude-sonnet-5-6", effort: "low", maxTokens: CLAUDE_MAX_TOKENS }
  },
  /** Exactly as in the first round. */
  strong: {
    company: "google",
    price: { input: 1.5, output: 7.5 },
    settings: {
      model: "gemini-helium",
      thinkingConfig: { thinkingLevel: "LOW" },
      maxOutputTokens: 9e3
    }
  }
};
const LIMIT_USD = 0.95;
const EXPECTED_USD = 0.6;
const costOf = (way, inputTokens, outputTokens) => (inputTokens * TESTED[way].price.input + outputTokens * TESTED[way].price.output) / 1e6;
function mostItCanCost(way, inputCharacters) {
  const tested = TESTED[way];
  const longest = tested.company === "google" ? tested.settings.maxOutputTokens : tested.settings.maxTokens;
  return costOf(way, Math.ceil(inputCharacters / 2) + 2e3, longest);
}
const MAX_SOURCE_CHARACTERS = 4e4;
function findTamales(all) {
  const score = (recipe) => {
    if (!recipe.ingredients?.length || !recipe.steps?.length) return 0;
    if (!/\btamal/i.test(recipe.title ?? "")) return 0;
    const list = JSON.stringify(recipe.ingredients);
    return 1 + (/pork/i.test(recipe.title) ? 4 : 0) + (/red chil/i.test(recipe.title) ? 2 : 0) + (/pork/i.test(list) ? 2 : 0) + (/husk/i.test(list) ? 1 : 0);
  };
  return all.filter((recipe) => score(recipe) > 0).sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))[0];
}
function withStateWords(input, recipe) {
  const saved = (recipe.ingredients ?? []).filter((item) => item.name?.trim() || item.original?.trim());
  const ingredients = input.ingredients?.map((item, index) => {
    const line = item.original || `${item.amount ?? ""} ${item.name}`.trim();
    const prep = saved.length === input.ingredients?.length ? saved[index].prep?.trim() : void 0;
    const isSaid = !prep || line.toLowerCase().includes(prep.toLowerCase());
    return { ...item, original: isSaid ? line : `${line}, ${prep}` };
  });
  return {
    ...input,
    ...ingredients ? { ingredients } : {},
    ...input.sourceText ? { sourceText: input.sourceText.slice(0, MAX_SOURCE_CHARACTERS) } : {}
  };
}
const COLLECTION = "model_tests";
const FIRST_TEST_ID = "format-test";
const TEST_ID = "format-test-2";
const PREP_ID = "format-item-saved-prep";
const TAMALES = "tamales";
const RUN_TIMEOUT_MS = 24e4;
const STALE_RUN_MS = 28e4;
const BUDGET_PAUSE_MS = 3e3;
const MAX_TRIES = 3;
const MAX_WRITE_ATTEMPTS = 12;
const refuse = (status, error) => ({ status, body: { error } });
const itemId = (item) => `format-item-${item}`;
const resultId = (key) => `format-result-${key}`;
async function readTest({ db, familyId }, id = TEST_ID) {
  const found = await db.getDocumentWithVersion(COLLECTION, id);
  if (!found?.data.json) return null;
  if (found.data.familyId !== familyId) return "other-family";
  return { test: JSON.parse(found.data.json), version: found.updateTime };
}
async function changeTest(context, change) {
  for (let attempt = 1; ; attempt++) {
    const found = await readTest(context);
    if (!found || found === "other-family") throw new Error("The format test has not been started");
    const { save, result } = change(found.test);
    if (!save) return result;
    try {
      await context.db.updateDocumentIfUnchanged(COLLECTION, TEST_ID, { json: JSON.stringify(found.test) }, found.version);
      return result;
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_ATTEMPTS) throw err;
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120));
    }
  }
}
const isStale = (run, now) => run.status === "running" && now.getTime() - Date.parse(run.startedAt ?? "") >= STALE_RUN_MS;
async function viewTest(context, keys) {
  const found = await readTest(context);
  const about = {
    expectedCents: Math.round(EXPECTED_USD * 100),
    isReady: Boolean(keys.geminiApiKey && keys.anthropicApiKey)
  };
  if (found === "other-family") return refuse(403, "This test belongs to another family.");
  if (!found) return { status: 200, body: { phase: "new", ...about, runs: [] } };
  const now = (context.now ?? (() => /* @__PURE__ */ new Date()))();
  const runs = Object.entries(found.test.runs).map(([key, run]) => ({
    key,
    status: isStale(run, now) ? "waiting" : run.status
  }));
  return { status: 200, body: { phase: "started", ...about, runs } };
}
async function readFirstRound(context) {
  const found = await readTest(context, FIRST_TEST_ID);
  if (!found || found === "other-family") return null;
  const items = [...new Set(Object.values(found.test.runs).map((run) => run.item))];
  const isDone = (item) => found.test.runs[`${item}-strong`]?.status === "done";
  return { items, done: items.filter(isDone) };
}
async function startTest(context, keys) {
  const { db, familyId } = context;
  const existing = await readTest(context);
  if (existing === "other-family") return refuse(403, "This test belongs to another family.");
  if (existing) return { status: 200, body: { started: true } };
  if (!keys.geminiApiKey || !keys.anthropicApiKey) return refuse(503, "A key is still missing on the server.");
  const first = await readFirstRound(context);
  if (!first) return refuse(400, "The first test is not there, so there is nothing to compare with.");
  const all = await db.runQuery(
    "recipes",
    { field: "familyId", op: "EQUAL", value: familyId },
    { select: [...PICK_FIELDS, "servings", "cookingLayout"] }
  );
  const tamales = findTamales(all);
  const input = tamales && buildFormattingInput(tamales).input;
  if (!tamales || !input) return refuse(400, "Your tamales were not found, so the test has not started.");
  const inputs = await Promise.all(first.items.map((item) => db.getDocument(COLLECTION, itemId(item))));
  const titles = new Set(inputs.map((doc) => JSON.parse(doc?.json ?? "{}").title));
  const savedPrep = all.filter((recipe) => recipe === tamales || titles.has(recipe.title?.trim())).map(({ title, ingredients }) => ({
    title,
    ingredients: (ingredients ?? []).map(({ name, original, prep }) => ({ name, original, prep }))
  }));
  await Promise.all([
    db.setDocument(COLLECTION, itemId(TAMALES), { familyId, json: JSON.stringify(withStateWords(input, tamales)) }),
    db.setDocument(COLLECTION, PREP_ID, { familyId, json: JSON.stringify(savedPrep) })
  ]);
  const order = ["haiku", "strong", "sonnet", "haiku-more"];
  const runs = Object.fromEntries(
    order.flatMap(
      (way) => [TAMALES, ...first.items].filter((item) => way !== "strong" || !first.done.includes(item)).map((item) => [`${item}-${way}`, { item, way, status: "waiting", tries: 0 }])
    )
  );
  await db.setDocument(COLLECTION, TEST_ID, { familyId, json: JSON.stringify({ runs, spentUsd: 0 }) });
  return { status: 200, body: { started: true } };
}
class OutOfBudgetError extends Error {
}
const pause = (ms, signal) => new Promise((resolve, reject) => {
  signal.throwIfAborted();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
});
async function runOne(context, key, opts) {
  const { db, familyId, now = () => /* @__PURE__ */ new Date() } = context;
  if (!opts.geminiApiKey || !opts.anthropicApiKey) return refuse(503, "A key is still missing on the server.");
  const found = await readTest(context);
  if (!found) return refuse(404, "The test has not been started.");
  if (found === "other-family") return refuse(403, "This test belongs to another family.");
  const known = Object.hasOwn(found.test.runs, key) ? found.test.runs[key] : void 0;
  const stored = known && await db.getDocument(COLLECTION, itemId(known.item));
  if (!known || !stored?.json) return refuse(404, "That recipe is not in the test.");
  const { way } = known;
  const claim = await changeTest(context, (test) => {
    const run = test.runs[key];
    if (run.status !== "waiting" && !isStale(run, now())) return { save: false, result: run.status };
    if (run.tries >= MAX_TRIES) {
      run.status = "failed";
      return { save: true, result: "failed" };
    }
    test.runs[key] = { item: run.item, way, status: "running", tries: run.tries + 1, startedAt: now().toISOString() };
    return { save: true, result: "mine" };
  });
  if (claim !== "mine") return { status: 200, body: { status: claim } };
  const calls = [];
  let seconds = 0;
  let costUsd = 0;
  let askedAt = Date.now();
  const onTry = () => void (askedAt = Date.now());
  const withinBudget = (ask) => async (turns, schema, signal) => {
    const held = mostItCanCost(way, JSON.stringify([turns, schema]).length);
    for (; ; ) {
      const isHeld = await changeTest(context, (test) => {
        if (test.spentUsd + held <= LIMIT_USD) {
          test.spentUsd += held;
          test.runs[key].heldUsd = held;
          return { save: true, result: "held" };
        }
        const isBusy = Object.values(test.runs).some((run) => run.heldUsd && run.status === "running" && !isStale(run, now()));
        return { save: false, result: isBusy ? "busy" : "out" };
      });
      if (isHeld === "held") break;
      if (isHeld === "out") throw new OutOfBudgetError("The spending limit was reached");
      await pause(opts.budgetPauseMs ?? BUDGET_PAUSE_MS, signal);
    }
    const before = calls.length;
    let isBillKnown = false;
    onTry();
    try {
      return await ask(turns, schema, signal);
    } catch (err) {
      isBillKnown = Boolean(err && typeof err === "object" && "status" in err && typeof err.status === "number");
      throw err;
    } finally {
      seconds += (Date.now() - askedAt) / 1e3;
      const call = calls.at(before);
      const cost = call ? costOf(way, call.inputTokens, call.outputTokens) : isBillKnown ? 0 : held;
      costUsd += cost;
      await changeTest(context, (test) => {
        test.spentUsd += cost - held;
        delete test.runs[key].heldUsd;
        return { save: true, result: null };
      });
    }
  };
  const tested = TESTED[way];
  const onCall = (call) => void calls.push(call);
  let result = {};
  let canTryAgain = false;
  try {
    const ask = tested.company === "google" ? askGemini(await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey), tested.settings, onCall) : askClaude(await (opts.createClaude ?? createClaudeClient)(opts.anthropicApiKey, onTry), tested.settings, onCall);
    result = await formatForCooking(withinBudget(ask), JSON.parse(stored.json), {
      timeoutMs: opts.timeoutMs ?? RUN_TIMEOUT_MS
    });
  } catch (err) {
    console.error(`[format-test] ${tested.settings.model} failed on ${key}:`, err);
    canTryAgain = Boolean(err && typeof err === "object" && "status" in err && typeof err.status === "number");
    result = { error: (err instanceof Error ? err.message : String(err)).slice(0, 300) };
  }
  const kept = {
    ...result,
    seconds: Math.round(seconds * 10) / 10,
    cents: Math.round(costUsd * 1e4) / 100,
    model: tested.settings.model,
    thinking: tested.company === "google" ? String(tested.settings.thinkingConfig.thinkingLevel) : tested.settings.effort,
    outputTokens: calls.reduce((sum, call) => sum + call.outputTokens, 0)
  };
  await db.setDocument(COLLECTION, resultId(key), { familyId, json: JSON.stringify(kept) });
  const status = await changeTest(context, (test) => {
    const run = test.runs[key];
    run.status = !result.error ? "done" : canTryAgain && run.tries < MAX_TRIES ? "waiting" : "failed";
    return { save: true, result: run.status };
  });
  return { status: 200, body: { status } };
}
async function readResults(context) {
  const found = await readTest(context);
  if (!found) return refuse(404, "The test has not been started.");
  if (found === "other-family") return refuse(403, "This test belongs to another family.");
  const read = async (id) => {
    const doc = await context.db.getDocument(COLLECTION, id);
    return doc?.json ? JSON.parse(doc.json) : null;
  };
  const { runs, spentUsd } = found.test;
  const items = [...new Set(Object.values(runs).map((run) => run.item))];
  const earlier = items.filter((item) => !runs[`${item}-strong`]).map((item) => ({ key: `${item}-strong`, item, way: "strong", round: 1 }));
  const now = Object.entries(runs).map(([key, { item, way, status, tries }]) => ({ key, item, way, round: 2, status, tries }));
  const all = [...earlier, ...now];
  const [recipes, results, savedPrep] = await Promise.all([
    Promise.all(items.map((item) => read(itemId(item)))),
    Promise.all(all.map(({ key }) => read(resultId(key)))),
    read(PREP_ID)
  ]);
  return {
    status: 200,
    body: {
      about: "Our Table: second test of the new cooking format",
      ways: WAYS,
      spentCents: Math.round(spentUsd * 1e4) / 100,
      recipes: Object.fromEntries(items.map((item, i) => [item, recipes[i]])),
      savedPrep,
      runs: all.map((run, i) => ({ ...run, result: results[i] }))
    }
  };
}
async function forFamily({ locals, platform }, work) {
  const session = locals.session;
  if (!session) return json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    if (!familyId) return json({ error: "User does not belong to a household" }, { status: 403 });
    const { status, body } = await work(
      { db, familyId },
      { geminiApiKey: getEnv(platform, "GEMINI_API_KEY"), anthropicApiKey: getEnv(platform, "ANTHROPIC_API_KEY") }
    );
    return json(body, { status, headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("Format test endpoint error:", err);
    return json({ error: "That did not work. Please try again." }, { status: 500 });
  }
}
const GET = (event) => forFamily(event, event.url.searchParams.has("results") ? readResults : viewTest);
const POST = (event) => forFamily(event, async (context, keys) => {
  const body = await event.request.json().catch(() => null) ?? {};
  if (body.action === "start") return startTest(context, keys);
  if (body.action === "run" && typeof body.key === "string") {
    const run = runOne(context, body.key, keys);
    event.platform?.context?.waitUntil(run.catch(() => {
    }));
    return run;
  }
  return { status: 400, body: { error: "That request was not complete." } };
});
export {
  GET,
  POST
};
