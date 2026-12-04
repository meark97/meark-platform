import type { Db } from "@meark/db";
import type { HeaderMap } from "./response";

export interface RouteContext {
  db: Db;
  request: Request;
  url: URL;
  cors: HeaderMap;
}
