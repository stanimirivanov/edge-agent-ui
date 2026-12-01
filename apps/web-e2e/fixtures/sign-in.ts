import { once } from "node:events";
import { createServer, type RequestListener } from "node:http";
import { test } from "./browser";
import { noStore, sessionPath } from "./gateway";

export const sessionCookie = "__Host-edgeagent_session";
export const cookieValue = `${sessionCookie}=synthetic-session`;
export const cookieAttributes = "Secure; HttpOnly; SameSite=Lax; Path=/";
export const callbackPath = `${sessionPath}/callback?state=synthetic&code=example`;
export const authorizationPath = "/synthetic-issuer/authorization";

async function listen(handler: RequestListener) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("The sign-in fixture requires a loopback port");
  }
  return {
    origin: `http://127.0.0.1:${address.port}`,
    async close() {
      server.close();
      await once(server, "close");
    },
  };
}

export const signInTest = test.extend({
  baseURL: async ({ baseURL: previewUrl }, use) => {
    if (!previewUrl) throw new Error("The sign-in fixture requires a preview");
    let gatewayOrigin = "";
    const issuer = await listen((_request, response) => {
      response
        .writeHead(303, {
          ...noStore,
          Location: gatewayOrigin + callbackPath,
        })
        .end();
    });
    const issuerUrl = issuer.origin + authorizationPath;
    try {
      const gateway = await listen(async (request, response) => {
        if (request.url === `${sessionPath}/sign-in`) {
          response.writeHead(303, { ...noStore, Location: issuerUrl }).end();
        } else if (request.url === callbackPath) {
          response
            .writeHead(303, {
              ...noStore,
              Location: "/research",
              "Set-Cookie": `${cookieValue}; ${cookieAttributes}`,
            })
            .end();
        } else {
          try {
            const upstream = new URL(previewUrl);
            upstream.pathname = request.url?.split("?", 1)[0] ?? "/";
            const asset = await fetch(upstream);
            response
              .writeHead(asset.status, {
                "Content-Type":
                  asset.headers.get("Content-Type") ?? "text/plain",
              })
              .end(Buffer.from(await asset.arrayBuffer()));
          } catch {
            response.writeHead(502).end();
          }
        }
      });
      gatewayOrigin = gateway.origin;
      try {
        await use(gatewayOrigin);
      } finally {
        await gateway.close();
      }
    } finally {
      await issuer.close();
    }
  },
});
