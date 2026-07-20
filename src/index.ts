import express from "express";
import cors, { type CorsOptions } from "cors";
import dotenv from "dotenv";
import { createContainer } from "./container";
import { userRoutes } from "./routes/user.route";
import { authRoute } from "./routes/auth.route";
import { landRoutes } from "./routes/land.route";
import { raceRoutes } from "./routes/race.route";
import { cattleRoutes } from "./routes/cattle.route";
import { transactionRoutes } from "./routes/transaction.route";
import { dashboardRoutes } from "./routes/dashboard.route";
import { errorHandler } from "./middlewares/error.middleware";
import { loggerMiddleware } from "./middlewares/logger.middleware";

const container = createContainer();

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.length === 0 ||
      allowedOrigins.includes("*") ||
      allowedOrigins.includes(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

app.use(express.json());

app.use(loggerMiddleware);

app.use("/users", userRoutes(container.userService, container.authService));
app.use("/auth", authRoute(container.authService));
app.use("/lands", landRoutes(container.landService, container.authService));
app.use("/races", raceRoutes(container.raceService, container.authService));
app.use(
  "/cattles",
  cattleRoutes(
    container.cattleService,
    container.cattleMovementService,
    container.authService,
  ),
);
app.use(
  "/transactions",
  transactionRoutes(container.transactionService, container.authService),
);
app.use(
  "/dashboard",
  dashboardRoutes(container.dashboardService, container.authService),
);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
