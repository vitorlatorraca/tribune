import { StubPanel } from "@/pages/MyClub";
import { NavLink } from "react-router-dom";

export function NotificationsPage() {
  return <StubPanel title="Notifications" body="Likes, replies, follows and journalist publishes." />;
}

export function MessagesPage() {
  return <StubPanel title="Messages" body="Direct messages stub." />;
}

export function SettingsPage() {
  return <StubPanel title="Settings" body="Account, club, notifications, and display preferences." />;
}

export function ExplorePage() {
  return <StubPanel title="Explore" body="Discover journalists, topics and rising terrace threads." />;
}

export function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <h1 className="font-display text-4xl italic">404</h1>
      <p className="mt-2 text-muted">That page isn’t on the terrace.</p>
      <NavLink to="/dashboard" className="mt-4 inline-block text-floodlight underline">
        Back to Feed
      </NavLink>
    </div>
  );
}
