import { z } from "zod";

const shortText = (message: string) => z.string().trim().min(1, message).max(120, "Use at most 120 characters.");
const optionalText = (max: number) => z.string().trim().max(max).optional();

function validZone(value: string) {
  if (!/^(?:UTC|[A-Za-z_]+\/[A-Za-z0-9_+/-]+)$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const detailsSchema = z.strictObject({
  brideName: shortText("Enter the bride’s name."),
  groomName: shortText("Enter the groom’s name."),
  weddingDate: z.iso.date("Choose a valid wedding date.").refine(
    (date) => !date.startsWith("0000"), "Choose a valid wedding date.",
  ),
  location: z.strictObject({
    city: shortText("Enter your wedding city or location."),
    state: optionalText(120),
    country: optionalText(120),
    formattedAddress: optionalText(500),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    googlePlaceId: optionalText(256),
  }),
  timeZone: z.string().max(100).refine(validZone, "Choose a valid time zone."),
});

export const weddingSchema = detailsSchema.extend({
  title: optionalText(250),
  description: optionalText(1000),
});

export type WeddingInput = z.infer<typeof weddingSchema>;

export const weddingPatchSchema = weddingSchema.partial().extend({
  location: detailsSchema.shape.location.partial()
    .refine((location) => Object.keys(location).length > 0, "Enter a location change.").optional(),
}).refine((patch) => Object.keys(patch).length > 0, "Change at least one detail.");

export type WeddingPatch = z.infer<typeof weddingPatchSchema>;

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    if (issue.path.length) errors[issue.path.join(".")] ??= issue.message;
  }
  return errors;
}
