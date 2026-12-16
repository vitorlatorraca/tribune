import { AppShell } from "@/components/layout/AppShell";
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from "@/pages/Auth";
import { MyClubLayout } from "@/pages/MyClub";
import { SelectClubPage } from "@/pages/SelectClub";
import { BookmarksPage } from "@/pages/Bookmarks";
import { FeedPage } from "@/pages/Feed";
import { FixtureDetailPage } from "@/pages/FixtureDetail";
import { FixturesPage, MyClubFixturesPage } from "@/pages/Fixtures";
import { MyClubTablePage } from "@/pages/MyClubTable";
import { JournalistPage, MyClubNewsPage, NewsArticlePage } from "@/pages/News";
import { MyClubRatingsPage } from "@/pages/Ratings";
import { MyClubTerracePage, TerraceTopicPage } from "@/pages/Terrace";
import { MyClubTransfersPage, TransfersPage } from "@/pages/Transfers";
import {
  ExplorePage,
  MessagesPage,
  NotFoundPage,
  NotificationsPage,
  SettingsPage,
} from "@/pages/Stubs";
import { ProfilePage } from "@/pages/Profile";
import { useAuthStore } from "@/stores/auth";
import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

function RequireUser({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RootRedirect() {
  const user = useAuthStore((s) => s.user);
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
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
  );
}
