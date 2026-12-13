import assert from "node:assert/strict";
import { test } from "node:test";
import { proposeAutoFix } from "../src/lib/autoFix.ts";
import { runAiVerification } from "../src/lib/rasEngine.ts";
import { INITIAL_MODELS } from "../src/data/mockData.ts";

const base = INITIAL_MODELS[0];

test("a proposal leaves the original model untouched", () => {
  const broken = {
    ...base,
    equipments: base.equipments.filter((e) => e.type !== "water_pump"),
  };
  const snapshot = JSON.stringify(broken);
  const proposal = proposeAutoFix(broken, runAiVerification);
  assert.equal(JSON.stringify(broken), snapshot);
  assert.ok(proposal.model.equipments.some((e) => e.type === "water_pump"));
  assert.ok(proposal.changes.some((c) => c.includes("Bơm")));
});

test("the before and after counts come from the verifier", () => {
  const broken = {
    ...base,
    equipments: base.equipments.filter(
      (e) => e.type !== "aerator" && e.type !== "oxygen_cone"
    ),
  };
  const proposal = proposeAutoFix(broken, runAiVerification);
  const count = (m) =>
    runAiVerification(m).filter((f) => f.severity === "blocking").length;
  assert.equal(proposal.blockingBefore, count(broken));
  assert.equal(proposal.blockingAfter, count(proposal.model));
  assert.ok(proposal.blockingAfter < proposal.blockingBefore);
});

test("biofilter media is never reduced", () => {
  const big = {
    ...base,
    equipments: base.equipments.map((e) =>
      e.type === "biofilter" ? { ...e, mediaVolumeM3: 3.5 } : e
    ),
  };
  const proposal = proposeAutoFix(big, runAiVerification);
  const bio = proposal.model.equipments.find((e) => e.type === "biofilter");
  assert.equal(bio.mediaVolumeM3, 3.5);
});

test("a model with nothing to fix proposes no changes", () => {
  const proposal = proposeAutoFix(base, runAiVerification);
  assert.deepEqual(proposal.changes, []);
});
