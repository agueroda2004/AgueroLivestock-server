import { z } from "zod";

const isoDate = z
  .string()
  .refine((val) => !isNaN(new Date(val).getTime()), {
    message: "Invalid date",
  });

export const getDashboardStatsSchema = z.object({
  query: z
    .object({
      dateFrom: isoDate.optional(),
      dateTo: isoDate.optional(),
      landId: z
        .string()
        .uuid("landId must be a valid UUID")
        .optional(),
    })
    .refine(
      (val) => {
        if (val.dateFrom && val.dateTo) {
          return new Date(val.dateFrom) <= new Date(val.dateTo);
        }
        return true;
      },
      {
        message: "dateFrom must be before or equal to dateTo",
        path: ["dateTo"],
      },
    ),
});
