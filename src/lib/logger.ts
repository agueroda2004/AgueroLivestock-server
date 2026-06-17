import pino from "pino";
import pinoHttp from "pino-http";

const transport = pino.transport({
  target: "pino-roll",
  options: {
    file: "logs/log",
    frequency: "daily",
    size: "10M",
    compress: "gzip",
    extension: ".log",
    dateFormat: "yyyy-MM-dd",
    limit: {
      count: 7,
      removeOtherLogFiles: true,
    },
  },
});

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || "info",
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  transport,
);

export const httpLogger = pinoHttp({
  logger,
  customProps(req, res) {
    return {
      userId: (req as any).userId || null,
      role: (req as any).role || null,
    };
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  serializers: {
    req: (req) => ({
      method: req.method,
      url: req.url,
      query: req.query,
      headers: {
        "user-agent": req.headers["user-agent"],
        "content-type": req.headers["content-type"],
        authorization: req.headers["authorization"] ? "[REDACTED]" : null,
      },
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});
