import { lazy, Suspense } from "react";
import { DocsShell } from "./components/DocsShell";
import { Shell } from "./components/Shell";
import { componentBySlug } from "./data/components";
import { HomePage } from "./pages/HomePage";
import { componentSlugFromPath, routeFromPath, usePathname } from "./router";

const ColorsCatalogPage = lazy(() =>
  import("./pages/ColorsCatalogPage").then((module) => ({ default: module.ColorsCatalogPage })),
);
const ColorsEditorPage = lazy(() =>
  import("./pages/ColorsEditorPage").then((module) => ({ default: module.ColorsEditorPage })),
);
const ComponentDetailPage = lazy(() =>
  import("./pages/ComponentDetailPage").then((module) => ({ default: module.ComponentDetailPage })),
);
const ComponentsPage = lazy(() =>
  import("./pages/ComponentsPage").then((module) => ({ default: module.ComponentsPage })),
);
const IconsPage = lazy(() =>
  import("./pages/IconsPage").then((module) => ({ default: module.IconsPage })),
);
const MotionPage = lazy(() =>
  import("./pages/MotionPage").then((module) => ({ default: module.MotionPage })),
);
const TokensPage = lazy(() =>
  import("./pages/TokensPage").then((module) => ({ default: module.TokensPage })),
);
const NotFoundPage = lazy(() =>
  import("./pages/PlaceholderPage").then((module) => ({ default: module.NotFoundPage })),
);

function RouteFallback() {
  return (
    <div className="bl-route-loading" role="status" aria-live="polite">
      <span className="bl-route-loading__bar" aria-hidden="true" />
      <span>正在加载页面…</span>
    </div>
  );
}

export function V1App() {
  const pathname = usePathname();
  const route = routeFromPath(pathname);
  const componentSlug = componentSlugFromPath(pathname);
  const detailComponent = componentSlug ? componentBySlug(componentSlug) : undefined;

  return (
    <Shell>
      <Suspense fallback={<RouteFallback />}>
        {route === "home" && <HomePage />}
        {route === "colors" && (
          <DocsShell section="design">
            <ColorsCatalogPage />
          </DocsShell>
        )}
        {route === "colors-editor" && <ColorsEditorPage />}
        {route === "icons" && (
          <DocsShell section="design">
            <IconsPage />
          </DocsShell>
        )}
        {route === "tokens" && (
          <DocsShell section="design">
            <TokensPage />
          </DocsShell>
        )}
        {route === "components" && (
          <DocsShell section="components">
            <ComponentsPage />
          </DocsShell>
        )}
        {route === "component-detail" && componentSlug && detailComponent && (
          <DocsShell section="components">
            <ComponentDetailPage slug={componentSlug} />
          </DocsShell>
        )}
        {route === "motion" && <MotionPage />}
        {route === "not-found" && <NotFoundPage />}
        {route === "component-detail" && !detailComponent && <NotFoundPage />}
      </Suspense>
    </Shell>
  );
}
