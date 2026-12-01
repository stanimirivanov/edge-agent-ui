const json = "application/json";

export function gatewayRequest(
  path: string,
  method: "GET" | "POST",
  signal: AbortSignal,
) {
  return fetch(path, {
    method,
    mode: "same-origin",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { Accept: json },
    signal,
  });
}

export function hasNoStore(response: Response, noStore: string) {
  return (
    response.headers.get("Cache-Control")?.trim().toLowerCase() === noStore
  );
}

export function hasGatewayJson(response: Response, noStore: string) {
  const contentType = response.headers
    .get("Content-Type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  return contentType === json && hasNoStore(response, noStore);
}
