import express from "express";
import dns from "dns";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";
import { readFileSync } from "fs";

import { globalErrorHandler } from "./middleware/error.middleware.js";
import {
    authController,
    userController,
    messageController,
    identityRequestController,
    conversationController,
    questionController
} from "./modules/index.js";

import { NODE_ENV, ORIGINS, PORT } from "./config.js";
import { connectInfrastructure } from "./DB/database.connection.js";
import { client } from "./DB/redis.connection.js";
import { generateLimiter } from "./common/utils/limiter.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();

const corsOptions = {
    origin(origin, callback) {
        if (!origin || ORIGINS.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error("Origin is not allowed by CORS", {
                cause: { status: 403 }
            })
        );
    },
    credentials: true
};

app.disable("x-powered-by");
app.set("trust proxy", NODE_ENV === "production" ? 1 : false);

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));

app.use("/assets", express.static("./assets", {
    dotfiles: "deny",
    index: false
}));

app.use(generateLimiter({ ttl: 15, limit: 200 }));

// Swagger API Documentation
const openApiDocument = parse(
    readFileSync(new URL("../docs/openapi.yaml", import.meta.url), "utf8")
);

openApiDocument.servers = [
    { url: `http://localhost:${PORT}` }
];

app.use(
    "/api-docs",
    helmet({ contentSecurityPolicy: false }),
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument)
);

// Root & Health
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Sarahah API is running"
    });
});

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use("/auth", authController);
app.use("/user", userController);
app.use("/message", messageController);
app.use("/identity-request", identityRequestController);
app.use("/conversation", conversationController);
app.use("/questions", questionController);

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        status: 404,
        message: "Route not found"
    });
});

// Global Error Handler
app.use(globalErrorHandler);

let server;

const shutdown = async (signal) => {
    console.log(`${signal} received. Shutting down gracefully.`);

    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }

    if (client.isOpen) {
        await client.quit();
    }

    await mongoose.disconnect();
    process.exit(0);
};

try {
    await connectInfrastructure();

    server = app.listen(PORT, () => {
        console.log(`Sarahah API listening on port ${PORT}`);
        console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
    });

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));

} catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
}
