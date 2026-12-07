import { DocsShell } from "./components/DocsShell";
import { Shell } from "./components/Shell";
import { componentBySlug } from "./data/components";
import { ColorsCatalogPage } from "./pages/ColorsCatalogPage";
import { ColorsEditorPage } from "./pages/ColorsEditorPage";
import { ComponentDetailPage } from "./pages/ComponentDetailPage";
import { ComponentsPage } from "./pages/ComponentsPage";
import { HomePage } from "./pages/HomePage";
import { IconsPage } from "./pages/IconsPage";
import { MotionPage } from "./pages/MotionPage";
import { NotFoundPage } from "./pages/PlaceholderPage";
import { TokensPage } from "./pages/TokensPage";
import { componentSlugFromPath, routeFromPath, usePathname } from "./router";

export function V1App() {
  const pathname = usePathname();
  const route = routeFromPath(pathname);
  const componentSlug = componentSlugFromPath(pathname);
  const detailComponent = componentSlug ? componentBySlug(componentSlug) : undefined;

  return (
    <Shell>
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
    </Shell>
  );
}
