import "dotenv/config";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connectMongo, MongoStore } from "./mongo-store.js";
import { MemoryStore } from "./memory-store.js";

const config = loadConfig();
const store = config.storage === "mongo" ? new MongoStore() : new MemoryStore();

if (config.storage === "mongo" && config.mongoUri) await connectMongo(config.mongoUri);

const app = buildApp({ store, config });
await app.listen({ host: config.host, port: config.port });
