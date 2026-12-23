import mongoose from "mongoose";
import { DB_URI } from "../config.js";
import { connectRedis } from "./redis.connection.js";

export const connectInfrastructure = async () => {
    if (!DB_URI) throw new Error("DB_URI is not configured");
    await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log("MongoDB connection established");
    await connectRedis();
};
