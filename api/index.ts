import "dotenv/config";
import { createApiApp } from "../dist-server/server/app.js";

const app = createApiApp();

export default app;
