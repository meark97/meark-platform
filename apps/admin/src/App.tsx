import { Suspense, lazy, useEffect, useMemo, useState, type FormEvent } from "react";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router-dom";
import { ConfirmHost } from "./components/confirm";
import { Shell } from "./components/Shell";
import { Button, Field, Input, ToastHost } from "./components/ui";
import { api, getDevEmail, setDevEmail, type Identity } from "./lib/api";
import { FEATURE_KEYS, FEATURE_PAGES } from "./config/feature-pages";

/** 页面按路由懒加载：登录壳与 Shell 先到场，后台正文按需下载 */
const Dashboard = lazy(() => import("./pages/Dashboard").then((mod) => ({ default: mod.Dashboard })));
const PostsPage = lazy(() => import("./pages/Posts").then((mod) => ({ default: mod.PostsPage })));
const PostEditor = lazy(() => import("./pages/PostEditor").then((mod) => ({ default: mod.PostEditor })));
const BlocksPage = lazy(() => import("./pages/Blocks").then((mod) => ({ default: mod.BlocksPage })));
const MediaPage = lazy(() => import("./pages/Media").then((mod) => ({ default: mod.MediaPage })));
const ProfilePage = lazy(() => import("./pages/Profile").then((mod) => ({ default: mod.ProfilePage })));
const SettingsPage = lazy(() => import("./pages/Settings").then((mod) => ({ default: mod.SettingsPage })));
const AuditPage = lazy(() => import("./pages/Audit").then((mod) => ({ default: mod.AuditPage })));
const PlaceholderPage = lazy(() =>
  import("./pages/Placeholder").then((mod) => ({ default: mod.PlaceholderPage })),
);

type BootState = "loading" | "ready" | "unauthorized";

/** Worker 在 HTML 里注入了 data-auth：没有会话就直接画登录卡，不再等 /api/me 往返 */
const preAuthenticated = document.body.dataset.auth === "1";

export function App() {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [boot, setBoot] = useState<BootState>(preAuthenticated ? "loading" : "unauthorized");

  const loadIdentity = async (showSpinner = true): Promise<void> => {
    if (showSpinner) setBoot("loading");
    try {
      setIdentity(await api.me());
      setBoot("ready");
    } catch {
      setIdentity(null);
      setBoot("unauthorized");
    }
  };

  useEffect(() => {
    // 没会话时登录卡已在首帧画出，这里只做静默复核，避免把首屏再换回加载态
    void loadIdentity(preAuthenticated);
  }, []);

  if (boot === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="flex flex-col items-center gap-3">
          <span className="ad-login__mark" aria-hidden="true">
            M
          </span>
          <p className="text-xs text-[color:var(--mk-text-3)]">正在载入控制台</p>
        </div>
      </div>
    );
  }

  if (boot === "unauthorized" || !identity) {
    return (
      <LoginScreen
        devMode={import.meta.env.DEV}
        onDevLogin={(email) => {
          setDevEmail(email);
          void loadIdentity();
        }}
      />
    );
  }

  return <AuthedApp identity={identity} />;
}

function AuthedApp({ identity }: { identity: Identity }) {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          path: "/",
          element: <ShellLayout identity={identity} />,
          children: [
            { index: true, element: <Dashboard /> },
            { path: "posts", element: <PostsPage /> },
            { path: "posts/new", element: <PostEditor /> },
            { path: "posts/:id", element: <PostEditor /> },
            { path: "blocks", element: <BlocksPage /> },
            { path: "media", element: <MediaPage /> },
            { path: "profile", element: <ProfilePage /> },
            { path: "settings", element: <SettingsPage /> },
            { path: "audit", element: <AuditPage /> },
            ...FEATURE_KEYS.map((feature) => ({
              path: FEATURE_PAGES[feature].path.replace(/^\//, ""),
              element: <PlaceholderPage feature={feature} />,
            })),
            { path: "*", element: <Dashboard /> },
          ],
        },
      ]),
    [identity],
  );

  return (
    <>
      <RouterProvider router={router} />
      <ConfirmHost />
      <ToastHost />
    </>
  );
}

function ShellLayout({ identity }: { identity: Identity }) {
  return (
    <Shell identity={identity}>
      <Suspense fallback={<PageLoading />}>
        <Outlet />
      </Suspense>
    </Shell>
  );
}

function PageLoading() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <div className="ad-skeleton h-7 w-48" />
      <div className="ad-skeleton h-4 w-80 max-w-full" />
      <div className="ad-skeleton mt-4 h-64 w-full" />
    </div>
  );
}

function LoginScreen({ devMode, onDevLogin }: { devMode: boolean; onDevLogin: (email: string) => void }) {
  const [email, setEmail] = useState(getDevEmail() || "dev@meark.cn");

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (email.trim()) onDevLogin(email.trim());
  };

  return (
    <div className="ad-login">
      <div className="ad-login__card">
        <div className="flex items-center gap-2">
          <span className="ad-login__mark" aria-hidden="true">
            M
          </span>
          <span className="ad-brand__name">MEARK</span>
        </div>
        <h1 className="ad-login__title">站群管理后台</h1>
        <p className="ad-login__desc">
          只有白名单账号可以进入。用 GitHub 账号登录，登录状态保持 7 天。
        </p>

        <a className="ad-btn ad-btn--primary mt-6 w-full" href="/auth/github">
          使用 GitHub 登录
        </a>

        {devMode ? (
          <form className="mt-5" onSubmit={submit}>
            <div className="ad-login__divider" />
            <Field label="本地开发身份" hint="仅本地生效，模拟 x-meark-dev-email">
              <Input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="dev@meark.cn"
                autoComplete="off"
              />
            </Field>
            <Button type="submit" className="mt-3 w-full">
              以开发身份进入
            </Button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
