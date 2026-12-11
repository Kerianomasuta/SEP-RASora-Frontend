import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateSystemMetrics,
  runAiVerification,
} from "../src/lib/rasEngine.ts";
import { INITIAL_MODELS, INITIAL_RELEASES } from "../src/data/mockData.ts";

const base = INITIAL_MODELS[0];
const blockingCodes = (model) =>
  runAiVerification(model)
    .filter((f) => f.severity === "blocking")
    .map((f) => f.code);
const without = (...types) => {
  const equipments = base.equipments.filter((e) => !types.includes(e.type));
  const ids = new Set(equipments.map((e) => e.id));
  return {
    ...base,
    equipments,
    pipes: base.pipes.filter((p) => ids.has(p.fromId) && ids.has(p.toId)),
  };
};
const withFishLoad = (fishLoad) => ({
  ...base,
  fishLoad: { ...base.fishLoad, ...fishLoad },
});

test("the sample design has no blocking finding", () => {
  assert.deepEqual(blockingCodes(base), []);
  assert.equal(calculateSystemMetrics(base).overallStatus, "passed");
});

test("released sample versions have no blocking finding", () => {
  for (const release of INITIAL_RELEASES) {
    assert.deepEqual(blockingCodes(release.snapshotModel), []);
  }
});

test("each missing core device is blocking", () => {
  assert.ok(blockingCodes(without("biofilter")).includes("REQ-BIO-01"));
  assert.ok(blockingCodes(without("water_pump")).includes("REQ-PUMP-01"));
  assert.ok(blockingCodes(without("aerator")).includes("REQ-OXY-01"));
  assert.ok(blockingCodes(without("round_tank")).includes("REQ-TANK-01"));
});

test("an oxygen cone counts as an oxygen source", () => {
  const cone = {
    ...base,
    equipments: base.equipments.map((e) =>
      e.type === "aerator"
        ? { ...e, type: "oxygen_cone", oxygenSupplyKgDay: 8 }
        : e
    ),
  };
  assert.deepEqual(blockingCodes(cone), []);
});

test("overstocking is blocked for oxygen and density", () => {
  const codes = blockingCodes(withFishLoad({ targetBiomassKg: 800 }));
  assert.ok(codes.includes("OXY-CAP-01"));
  assert.ok(codes.includes("BIO-DEN-01"));
});

test("density at the declared limit passes, just above is blocked", () => {
  const limit = calculateSystemMetrics(base).tankWaterVolumeM3 * 20;
  const at = withFishLoad({ stockingDensityKgM3: 20, targetBiomassKg: limit - 0.1 });
  const above = withFishLoad({ stockingDensityKgM3: 20, targetBiomassKg: limit + 0.1 });
  assert.ok(!blockingCodes(at).includes("BIO-DEN-01"));
  assert.ok(blockingCodes(above).includes("BIO-DEN-01"));
});

test("a pump that is too small is blocked", () => {
  const weak = {
    ...base,
    equipments: base.equipments.map((e) =>
      e.type === "water_pump" ? { ...e, flowCapacityM3h: 5 } : e
    ),
  };
  assert.ok(blockingCodes(weak).includes("HYD-FLW-01"));
});

test("too little biofilter media is blocked", () => {
  const small = {
    ...base,
    equipments: base.equipments.map((e) =>
      e.type === "biofilter" ? { ...e, mediaVolumeM3: 0.3 } : e
    ),
  };
  assert.ok(blockingCodes(small).includes("BIO-TAN-01"));
});

test("a design that does not pass always has a blocking finding", () => {
  const empty = { ...base, equipments: [], pipes: [] };
  const models = [
    empty,
    ...INITIAL_MODELS,
    ...["biofilter", "water_pump", "aerator", "round_tank"].map((t) => without(t)),
    ...[100, 380, 500, 800, 5000].map((kg) => withFishLoad({ targetBiomassKg: kg })),
    ...[0.5, 4, 10].map((pct) => withFishLoad({ feedRatePct: pct })),
  ];
  for (const model of models) {
    if (calculateSystemMetrics(model).overallStatus !== "passed") {
      assert.ok(blockingCodes(model).length > 0, model.name);
    }
  }
});
