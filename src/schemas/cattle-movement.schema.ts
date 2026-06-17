import { z } from "zod";

export const createCattleMovementSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid cattle ID format"),
  }),
  body: z
    .object({
      type: z.enum(["MOVED", "SOLD", "DIED", "TRANSFERRED"], {
        message:
          "Type must be 'MOVED', 'SOLD', 'DIED' or 'TRANSFERRED'",
      }),
      fromLandId: z.string().uuid("Invalid land ID format"),
      toLandId: z.string().uuid("Invalid land ID format").optional(),
      occurredAt: z
        .string()
        .refine((val) => !isNaN(new Date(val).getTime()), {
          message: "Invalid date",
        })
        .optional(),
      notes: z.string().max(500).optional(),
    })
    .refine(
      (val) => {
        if (val.type === "MOVED") {
          return val.toLandId !== undefined && val.toLandId !== val.fromLandId;
        }
        return true;
      },
      {
        message: "MOVED requires a different toLandId",
        path: ["toLandId"],
      },
    )
    .refine(
      (val) => {
        if (val.type === "MOVED") {
          return val.toLandId !== undefined;
        }
        return true;
      },
      {
        message: "MOVED requires a toLandId",
        path: ["toLandId"],
      },
    ),
});
