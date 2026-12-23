import { createClient } from "redis";
import { REDIS_URI } from "../config.js";

export const client = createClient({ url: REDIS_URI });
client.on("error", (error) => console.error("Redis client error:", error.message));

export async function connectRedis() {
    if (!REDIS_URI) throw new Error("REDIS_URI is not configured");
    if (!client.isOpen) await client.connect();
    console.log("Redis connection established");
}
