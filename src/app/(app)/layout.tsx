import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { CommandPalette } from "@/components/layout/command-palette";

// Every page under this layout already calls getOrCreateUser() itself (it
// needs the row for queries anyway). Next.js renders a layout and its child
// page as independent concurrent RSC trees, not sequentially — calling it
// here too raced with the page's own call and could let the page query for
// data (e.g. demo-seeded content) before the other call's writes committed.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
      <CommandPalette />
    </div>
  );
}
