import { Shell } from "./components/Shell";
import { ColorsCatalogPage } from "./pages/ColorsCatalogPage";
import { ColorsEditorPage } from "./pages/ColorsEditorPage";
import { HomePage } from "./pages/HomePage";
import { IconsPage } from "./pages/IconsPage";
import { NotFoundPage, PlaceholderPage } from "./pages/PlaceholderPage";
import { TokensPage } from "./pages/TokensPage";
import { routeFromPath, usePathname } from "./router";

export function V1App() {
  const pathname = usePathname();
  const route = routeFromPath(pathname);

  return (
    <Shell>
      {route === "home" && <HomePage />}
      {route === "colors" && <ColorsCatalogPage />}
      {route === "colors-editor" && <ColorsEditorPage />}
      {route === "icons" && <IconsPage />}
      {route === "tokens" && <TokensPage />}
      {route === "components" && <PlaceholderPage kind="components" />}
      {route === "motion" && <PlaceholderPage kind="motion" />}
      {route === "not-found" && <NotFoundPage />}
    </Shell>
  );
}
