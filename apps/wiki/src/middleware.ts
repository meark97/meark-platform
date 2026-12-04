import { createLogger, requestIdOf, tagResponse } from "@meark/observability";
import { SITE_KEY } from "@meark/sites";
import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (context, next) => {
  const requestId = requestIdOf(context.request);
  const log = createLogger({
    worker: "meark-wiki",
    path: context.url.pathname,
    site: SITE_KEY.WIKI,
    actor: "anonymous",
    requestId,
  });
  const started = Date.now();

  let response: Response;
  try {
    response = await next();
  } catch (cause) {
    log.error("unhandled", { cause });
    throw cause;
  }

  log.info("request", { status: response.status, ms: Date.now() - started });
  return tagResponse(response, requestId);
});
