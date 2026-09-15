import { config } from "dotenv";
import path from "node:path";

// Scripts run outside Next.js's own env loading, so load .env.local explicitly.
config({ path: path.join(process.cwd(), ".env.local") });
