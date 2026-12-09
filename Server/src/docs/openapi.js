// Builds the OpenAPI 3.1 document by walking the real Express routers: paths and methods come from
// the routes, request schemas from the zod schemas given to validate(), auth from authenticate /
// authorize, so the feature endpoints can't drift from the code (test/openapi.test.js checks every
// route is present). Only the three endpoints outside the feature routers (/health, /config and the
// Stripe webhook) are described by hand below. Response bodies are documented generically.
import { z } from "zod";
import { env } from "../config/env.js";
import { SESSION_COOKIE } from "../lib/session.js";

const toJson = (schema) => {
  const { $schema: _ignored, ...json } = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  return json;
};

const ref = (name) => ({ $ref: `#/components/responses/${name}` });

function parameters(schema, where) {
  if (!schema) return [];
  const json = toJson(schema);
  return Object.entries(json.properties ?? {}).map(([name, s]) => ({
    name,
    in: where,
    required: where === "path" || (json.required ?? []).includes(name),
    schema: s,
  }));
}

function operation(tag, { handlers, inherited }) {
  const all = [...inherited, ...handlers];
  const auth = all.some((h) => h.requiresAuth);
  const role = all.map((h) => h.minRole).find(Boolean);
  const schemas = Object.assign({}, ...all.map((h) => h.schemas ?? {}));
  const upload = all.map((h) => h.uploadField).find(Boolean);
  const name = handlers.at(-1)?.name || "handler";

  const op = {
    tags: [tag],
    operationId: `${tag.toLowerCase()}_${name}`,
    summary: name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
    parameters: [...parameters(schemas.params, "path"), ...parameters(schemas.query, "query")],
    responses: {
      200: { description: "OK", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
      400: ref("BadRequest"),
      ...(auth ? { 401: ref("Unauthorized"), 403: ref("Forbidden") } : {}),
      404: ref("NotFound"),
      409: ref("Conflict"),
      429: ref("TooManyRequests"),
    },
  };
  if (role) op.description = `Requires the **${role}** role or higher.`;
  if (auth) op.security = [{ sessionCookie: [] }, { bearer: [] }];
  else op.security = [];

  if (upload) {
    op.requestBody = {
      required: true,
      content: {
        "multipart/form-data": {
          schema: { type: "object", required: [upload], properties: { [upload]: { type: "string", format: "binary" } } },
        },
      },
    };
  } else if (schemas.body) {
    op.requestBody = { required: true, content: { "application/json": { schema: toJson(schemas.body) } } };
  }
  return op;
}

function collect(prefix, tag, router, paths) {
  const inherited = [];
  for (const layer of router.stack) {
    if (!layer.route) {
      inherited.push(layer.handle); // router.use(authenticate, authorize("host")) etc.
      continue;
    }
    const path = (prefix + (layer.route.path === "/" ? "" : layer.route.path)).replace(/:(\w+)/g, "{$1}");
    const handlers = layer.route.stack.map((l) => l.handle);
    for (const method of Object.keys(layer.route.methods)) {
      paths[path] ??= {};
      paths[path][method] = operation(tag, { handlers, inherited: [...inherited] });
    }
  }
}

const errorResponse = (description) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

let cached;

/** The OpenAPI document. Built once, on first use (after every router is mounted). */
export function openapiSpec(modules) {
  if (cached) return cached;
  const paths = {
    "/health": {
      get: { tags: ["System"], operationId: "health", summary: "Health check", security: [], responses: { 200: { description: "Database reachable" }, 503: { description: "Database unreachable" } } },
    },
    "/config": {
      get: { tags: ["System"], operationId: "config", summary: "Public client settings", security: [], responses: { 200: { description: "{ data: { card_payments, currency } }" } } },
    },
    "/payments/stripe/webhook": {
      post: {
        tags: ["System"],
        operationId: "stripeWebhook",
        summary: "Stripe webhook",
        description: "Called by Stripe only. Verified with the `Stripe-Signature` header.",
        security: [],
        responses: { 200: { description: "Event accepted" }, 400: { description: "Bad signature" } },
      },
    },
  };
  for (const [prefix, router, tag] of modules) collect(prefix, tag, router, paths);

  cached = {
    openapi: "3.1.0",
    info: {
      title: "AutoInnovates API",
      version: "1.0.0",
      description:
        "Car rental marketplace API. Every success response is `{ data }` (lists add `meta` with paging); every error is `{ error: { code, message, details? } }`. Browsers authenticate with the httpOnly session cookie set by `POST /auth/login`; other clients can send the same token as a Bearer header.",
    },
    servers: [{ url: `${env.PUBLIC_API_URL.replace(/\/+$/, "")}/api/v1` }],
    paths,
    components: {
      securitySchemes: {
        sessionCookie: { type: "apiKey", in: "cookie", name: SESSION_COOKIE },
        bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        Envelope: {
          type: "object",
          properties: {
            data: {},
            meta: {
              type: "object",
              properties: { page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } },
            },
          },
        },
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message"],
              properties: {
                code: { type: "string", examples: ["VALIDATION_ERROR"] },
                message: { type: "string" },
                details: { type: "array", items: { type: "object", properties: { field: { type: "string" }, message: { type: "string" } } } },
              },
            },
          },
        },
      },
      responses: {
        BadRequest: errorResponse("Invalid input"),
        Unauthorized: errorResponse("Not signed in, or the session is no longer valid"),
        Forbidden: errorResponse("Signed in, but not allowed"),
        NotFound: errorResponse("Not found (also returned for resources you may not see)"),
        Conflict: errorResponse("The request conflicts with the current state"),
        TooManyRequests: errorResponse("Rate limited"),
      },
    },
  };
  return cached;
}
