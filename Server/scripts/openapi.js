// Prints the OpenAPI document: `npm run docs:openapi` writes it to openapi.json.
import { openapiSpec } from "../src/docs/openapi.js";
import { modules } from "../src/routes.js";
import { closeDb } from "../src/db/client.js";
import { cache } from "../src/lib/cache.js";

process.stdout.write(JSON.stringify(openapiSpec(modules), null, 2) + "\n");
await closeDb();
await cache.close();
