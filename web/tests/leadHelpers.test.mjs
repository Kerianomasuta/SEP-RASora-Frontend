import assert from "node:assert/strict";
import { test } from "node:test";
import {
  INITIAL_DESIGNERS,
  INITIAL_LEAD_JOBS,
} from "../src/features/lead-designer/api/leadMockData.ts";
import {
  canAssignToDesigner,
  computeAddedComponentDelta,
  countDesignerActiveSlots,
  requiresDeltaAudit,
  sumDeltaCost,
} from "../src/features/lead-designer/utils/leadHelpers.ts";

test("designer holding 3 active jobs cannot be assigned another job", () => {
  const fullDesigner = INITIAL_DESIGNERS.find((d) => d.id === "DS-02");
  const freeDesigner = INITIAL_DESIGNERS.find((d) => d.id === "DS-04");
  assert.ok(fullDesigner && freeDesigner);

  assert.equal(countDesignerActiveSlots("DS-02", INITIAL_LEAD_JOBS), 3);
  assert.equal(canAssignToDesigner(fullDesigner, INITIAL_LEAD_JOBS), false);

  assert.equal(countDesignerActiveSlots("DS-04", INITIAL_LEAD_JOBS), 0);
  assert.equal(canAssignToDesigner(freeDesigner, INITIAL_LEAD_JOBS), true);
});

test("warranty revision with added components triggers LD delta audit and calculates exact extra cost", () => {
  const jobWithDelta = INITIAL_LEAD_JOBS.find((j) => j.id === "JOB-101");
  const jobWithoutDelta = INITIAL_LEAD_JOBS.find((j) => j.id === "JOB-102");
  assert.ok(jobWithDelta && jobWithoutDelta);

  const deltas = computeAddedComponentDelta(
    jobWithDelta.previousBom,
    jobWithDelta.currentBom,
  );
  assert.equal(deltas.length, 2);
  assert.equal(sumDeltaCost(deltas), 3_400_000 + 1_250_000);
  assert.equal(requiresDeltaAudit(jobWithDelta), true);
  assert.equal(requiresDeltaAudit(jobWithoutDelta), false);
});
