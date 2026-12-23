import { rateLimit } from "express-rate-limit";

/** Per-process limiter. For multi-instance deployments, replace the default store with a shared Redis store. */
export const generateLimiter = ({
    ttl = 15,
    message = "Too many requests. Please try again later.",
    status = 429,
    limit = 100,
    skipSuccessfulRequests = false,
    skipFailedRequests = false
} = {}) => rateLimit({
    windowMs: ttl * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,
    skipFailedRequests,
    handler: (req, res) => res.status(status).json({ status, message })
});
