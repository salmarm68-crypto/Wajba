import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import NotificationsCommandes from "./NotificationsCommandes";

export default function Layout() {
  return (
    <>
      <Navbar />
      <NotificationsCommandes />
      <main className="max-w-6xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </>
  );
}
