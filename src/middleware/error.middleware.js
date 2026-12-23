import { NODE_ENV } from "../config.js";

export const globalErrorHandler = (error, req, res, next) => {
    const status = error.cause?.status ?? 500;
    const response = {
        message: status >= 500 && NODE_ENV === "production" ? "Internal server error" : (error.message || "Internal server error"),
        status,
        issues: error.cause?.issues
    };
    if (NODE_ENV !== "production") response.stack = error.stack;
    if (status >= 500) console.error(error);
    return res.status(status).json(response);
};
