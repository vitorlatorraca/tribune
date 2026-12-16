import { AppShell } from "@/components/layout/AppShell";
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from "@/pages/Auth";
import { useAuthStore } from "@/stores/auth";
import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

// Pages load on demand: the demo datasets and club content no longer ship in
// the first bundle a visitor downloads just to see the login screen.
const SelectClubPage = lazy(() =>
  import("@/pages/SelectClub").then((m) => ({ default: m.SelectClubPage })),
);
const BookmarksPage = lazy(() =>
  import("@/pages/Bookmarks").then((m) => ({ default: m.BookmarksPage })),
);
const FeedPage = lazy(() => import("@/pages/Feed").then((m) => ({ default: m.FeedPage })));
const FixtureDetailPage = lazy(() =>
  import("@/pages/FixtureDetail").then((m) => ({ default: m.FixtureDetailPage })),
);
const FixturesPage = lazy(() =>
  import("@/pages/Fixtures").then((m) => ({ default: m.FixturesPage })),
);
const MyClubFixturesPage = lazy(() =>
  import("@/pages/Fixtures").then((m) => ({ default: m.MyClubFixturesPage })),
);
const MyClubLayout = lazy(() => import("@/pages/MyClub").then((m) => ({ default: m.MyClubLayout })));
const MyClubTablePage = lazy(() =>
  import("@/pages/MyClubTable").then((m) => ({ default: m.MyClubTablePage })),
);
const JournalistPage = lazy(() => import("@/pages/News").then((m) => ({ default: m.JournalistPage })));
const MyClubNewsPage = lazy(() => import("@/pages/News").then((m) => ({ default: m.MyClubNewsPage })));
const NewsArticlePage = lazy(() =>
  import("@/pages/News").then((m) => ({ default: m.NewsArticlePage })),
);
const MyClubRatingsPage = lazy(() =>
  import("@/pages/Ratings").then((m) => ({ default: m.MyClubRatingsPage })),
);
const MyClubTerracePage = lazy(() =>
  import("@/pages/Terrace").then((m) => ({ default: m.MyClubTerracePage })),
);
const TerraceTopicPage = lazy(() =>
  import("@/pages/Terrace").then((m) => ({ default: m.TerraceTopicPage })),
);
const MyClubTransfersPage = lazy(() =>
  import("@/pages/Transfers").then((m) => ({ default: m.MyClubTransfersPage })),
);
const TransfersPage = lazy(() =>
  import("@/pages/Transfers").then((m) => ({ default: m.TransfersPage })),
);
const ExplorePage = lazy(() => import("@/pages/Stubs").then((m) => ({ default: m.ExplorePage })));
const MessagesPage = lazy(() => import("@/pages/Stubs").then((m) => ({ default: m.MessagesPage })));
const NotFoundPage = lazy(() => import("@/pages/Stubs").then((m) => ({ default: m.NotFoundPage })));
const NotificationsPage = lazy(() =>
  import("@/pages/Stubs").then((m) => ({ default: m.NotificationsPage })),
);
const SettingsPage = lazy(() => import("@/pages/Stubs").then((m) => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import("@/pages/Profile").then((m) => ({ default: m.ProfilePage })));

function RequireUser({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

const HomePage = lazy(() => import("@/pages/Home").then((m) => ({ default: m.HomePage })));

export function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-paper text-sm text-muted">
          Loading Tribune…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/select-club" element={<SelectClubPage />} />

        <Route
          element={
            <RequireUser>
              <AppShell />
            </RequireUser>
          }
        >
          <Route path="/dashboard" element={<FeedPage />} />
          <Route path="/transfers" element={<TransfersPage />} />
          <Route path="/fixtures" element={<FixturesPage />} />
          <Route path="/fixtures/:matchId" element={<FixtureDetailPage />} />
          <Route path="/news/:slug" element={<NewsArticlePage />} />
          <Route path="/profile/:handle" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/journalist" element={<JournalistPage />} />

          <Route path="/my-club" element={<MyClubLayout />}>
            <Route path="table" element={<MyClubTablePage />} />
            <Route path="fixtures" element={<MyClubFixturesPage />} />
            <Route path="transfers" element={<MyClubTransfersPage />} />
            <Route path="terrace" element={<MyClubTerracePage />} />
            <Route path="terrace/:topicId" element={<TerraceTopicPage />} />
            <Route path="ratings" element={<MyClubRatingsPage />} />
            <Route path="news" element={<MyClubNewsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
