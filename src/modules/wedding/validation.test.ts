import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldErrors, weddingPatchSchema, weddingSchema } from "./validation";

const details = {
  brideName: "  రాధ  ", groomName: " Jay ", weddingDate: "2028-02-29",
  location: { city: " Hyderabad " }, timeZone: "Asia/Kolkata",
};

test("wedding edits allow a subset of fields, trimming names and clearing optional text", () => {
  assert.deepEqual(weddingPatchSchema.parse({ title: "  ", description: "", groomName: " Jay " }),
    { title: "", description: "", groomName: "Jay" });
  assert.deepEqual(weddingPatchSchema.parse({ location: { city: " Pune " } }), { location: { city: "Pune" } });
  assert.deepEqual(weddingPatchSchema.parse({ timeZone: "UTC" }), { timeZone: "UTC" });
});

test("wedding edits reject empty, invalid and protected fields", () => {
  for (const patch of [
    {}, null, [], { location: {} }, { location: { city: " " } }, { brideName: "" },
    { description: null }, { weddingDate: "2027-02-29" }, { timeZone: "unknown" },
    { location: { city: "Pune", id: "other" } }, { title: "x".repeat(251) },
    { role: "ADMIN" }, { weddingId: "other" }, { __v: 1 }, { gallery: { isEnabled: true } },
    { website: { slug: "new" } }, { title: "OK", createdByUserId: "other" },
  ]) assert.equal(weddingPatchSchema.safeParse(patch).success, false);
});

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

test("boundary lengths allow a suggested title even with two maximum-length names", () => {
  const name = "A".repeat(120);
  const valid = {
    ...details, brideName: name, groomName: name, title: name + " & " + name,
    description: "x".repeat(1000), location: { city: name, latitude: -90, longitude: 180 },
  };
  assert.ok(weddingSchema.safeParse(valid).success);
  assert.ok(weddingSchema.safeParse({ ...valid, title: "x".repeat(250) }).success);
  for (const extra of [
    { brideName: name + "x" }, { groomName: name + "x" }, { location: { city: name + "x" } },
    { title: "x".repeat(251) }, { location: { city: "Goa", longitude: -181 } },
  ]) {
    assert.equal(weddingSchema.safeParse({ ...valid, ...extra }).success, false);
  }
});

test("dates are calendar days and time zones cannot be raw UTC offsets", () => {
  for (const weddingDate of ["0000-01-01", "2028-04-31", "2028-13-01", "2028-1-01", "2100-02-29"]) {
    assert.equal(weddingSchema.safeParse({ ...details, weddingDate }).success, false);
  }
  for (const timeZone of ["", "+05:30", "UTC+5", "Asia/Kolkata "]) {
    assert.equal(weddingSchema.safeParse({ ...details, timeZone }).success, false);
  }
  assert.ok(weddingSchema.safeParse({ ...details, timeZone: "UTC" }).success);
});
