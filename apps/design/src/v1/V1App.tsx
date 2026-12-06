import { Shell } from "./components/Shell";
import { ColorsCatalogPage } from "./pages/ColorsCatalogPage";
import { ColorsEditorPage } from "./pages/ColorsEditorPage";
import { ComponentDetailPage } from "./pages/ComponentDetailPage";
import { ComponentsPage } from "./pages/ComponentsPage";
import { HomePage } from "./pages/HomePage";
import { IconsPage } from "./pages/IconsPage";
import { NotFoundPage, PlaceholderPage } from "./pages/PlaceholderPage";
import { TokensPage } from "./pages/TokensPage";
import { componentSlugFromPath, routeFromPath, usePathname } from "./router";

export function V1App() {
  const pathname = usePathname();
  const route = routeFromPath(pathname);
  const componentSlug = componentSlugFromPath(pathname);

  return (
    <Shell>
      {route === "home" && <HomePage />}
      {route === "colors" && <ColorsCatalogPage />}
      {route === "colors-editor" && <ColorsEditorPage />}
      {route === "icons" && <IconsPage />}
      {route === "tokens" && <TokensPage />}
      {route === "components" && <ComponentsPage />}
      {route === "component-detail" && componentSlug && <ComponentDetailPage slug={componentSlug} />}
      {route === "motion" && <PlaceholderPage kind="motion" />}
      {route === "not-found" && <NotFoundPage />}
      {route === "component-detail" && !componentSlug && <NotFoundPage />}
    </Shell>
  );
}
