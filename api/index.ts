/**
 * Vercel serverless entry — mounts the Express app.
 * Wire via vercel.json rewrites to /api/*
 */
import { createApp } from "../server/src/app.js";

export default createApp();
