import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldErrors, weddingSchema } from "./validation";

const details = {
  brideName: "  రాధ  ", groomName: " Jay ", weddingDate: "2028-02-29",
  location: { city: " Hyderabad " }, timeZone: "Asia/Kolkata",
};

test("wedding creation accepts a date-only value and trims multilingual names and locations", () => {
  const saved = weddingSchema.parse(details);
  assert.deepEqual(saved, { ...details, brideName: "రాధ", groomName: "Jay", location: { city: "Hyderabad" } });
  assert.ok(weddingSchema.safeParse({ ...details, timeZone: "America/New_York" }).success);
});

test("invalid dates, times, missing names and invalid time zones get field feedback", () => {
  const result = weddingSchema.safeParse({
    ...details, brideName: " ", groomName: "", weddingDate: "2027-02-29",
    location: { city: " " }, timeZone: "Asia/Imaginary",
  });
  assert.equal(result.success, false);
  assert.deepEqual(Object.keys(fieldErrors(result.error)).sort(),
    ["brideName", "groomName", "location.city", "timeZone", "weddingDate"]);
  assert.equal(weddingSchema.safeParse({ ...details, weddingDate: "2027-10-12T11:00Z" }).success, false);
});

test("wedding input rejects untrusted ownership, oversized fields and invalid coordinates", () => {
  for (const extra of [
    { weddingId: "foreign" }, { role: "ADMIN" }, { createdByUserId: "other" },
    { website: { isPublished: true } }, { gallery: { isEnabled: true } },
    { location: { city: "Delhi", latitude: 92 } }, { description: "x".repeat(1001) },
  ]) {
    assert.equal(weddingSchema.safeParse({ ...details, ...extra }).success, false);
  }
});
