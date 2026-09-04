import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Load repo-root .env when running from the server workspace. */
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
