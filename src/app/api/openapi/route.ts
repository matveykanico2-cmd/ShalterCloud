import { route } from "@/lib/server/http";

export const GET = route(async () => ({
  openapi: "3.0.3",
  info: { title: "Shalter Cloud API", version: "1.0.0", description: "Authenticated REST API for Shalter Cloud." },
  servers: [{ url: "/" }],
  security: [{ cookieAuth: [] }],
  components: { securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "sg_session" } }, schemas: { Error: { type: "object", properties: { error: { type: "string" } } } } },
  paths: {
    "/api/me": { get: { summary: "Get the current user", responses: { "200": { description: "Current user" } } } },
    "/api/feed": { get: { summary: "Read the personalized feed", responses: { "200": { description: "Feed page" } } } },
    "/api/posts": { post: { summary: "Create a post", responses: { "200": { description: "Created post" } } } },
    "/api/notifications": { get: { summary: "List notifications", responses: { "200": { description: "Notifications" } } } },
    "/api/conversations/{id}/messages": { get: { summary: "List messages", parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }], responses: { "200": { description: "Messages" } } }, post: { summary: "Send a message", parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }], responses: { "200": { description: "Sent message" } } } },
    "/api/live": { get: { summary: "List live rooms", responses: { "200": { description: "Live rooms" } } }, post: { summary: "Start or schedule a live", responses: { "200": { description: "Live room" } } } },
  },
}));
