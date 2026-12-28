import { LayoutDashboard, FileText, Mic, LogOut, X } from "lucide-react";

export function Brand({ compact = false }) {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true">IA</div>
      {!compact && (
        <span className="brand-name">
          InterviewArena <strong>AI</strong>
        </span>
      )}
    </div>
  );
}

const NAV_ITEMS = [
  { id: "home", label: "Dashboard", icon: LayoutDashboard },
  { id: "classic", label: "Classic Interview", icon: FileText },
  { id: "voice", label: "Voice Interview", icon: Mic },
];

function Sidebar({ currentView, onNavigate, currentUser, onLogout, isOpen, onClose }) {
  const initial = (currentUser?.name || "C").trim().charAt(0).toUpperCase();

  return (
    <aside className={`sidebar ${isOpen ? "open" : ""}`} aria-label="Main navigation">
      <div className="sidebar-top">
        <Brand />
        <button
          type="button"
          className="icon-button sidebar-close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section">Workspace</span>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active ? "active" : ""}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-card">
          <div className="avatar" aria-hidden="true">{initial}</div>
          <div className="profile-text">
            <strong>{currentUser?.name || "Candidate"}</strong>
            <span>{currentUser?.email || "Signed in"}</span>
          </div>
        </div>

        <button type="button" className="nav-item logout" onClick={onLogout}>
          <LogOut size={18} aria-hidden="true" />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
