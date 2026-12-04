// The top bar shared by the Home and Jobs pages.
import Icon from "./Icon";

export default function FeedNav({ current, menuOpen, onMenu, q, onSearch, closing, onHome, onNetwork, onJobs, onNotifications, onMe, onSheets, onClosing }) {
  // [icon, name, what it does, badge]. Messaging has nothing behind it yet; its number is a sample.
  const nav = [["home", "Home", onHome], ["people", "Network", onNetwork], ["briefcase", "Jobs", onJobs], ["message", "Messaging", null, 2], ["bell", "Notifications", onNotifications, closing]];
  return (
    <header className="feed-nav">
      <button type="button" className="feed-menu" aria-label={menuOpen ? "Hide side menu" : "Show side menu"} title={menuOpen ? "Hide side menu" : "Show side menu"} aria-expanded={menuOpen} onClick={onMenu}><Icon name="sidebar" size={20} /></button>
      <label className="feed-search"><Icon name="search" size={15} /><input aria-label="Search jobs" placeholder="Search" value={q} onChange={(e) => onSearch(e.target.value)} /></label>
      <nav aria-label="Sections">
        {nav.map(([icon, name, go, n]) => (
          <button key={name} type="button" aria-current={name === current ? "page" : undefined} title={go ? undefined : "Not available yet"} onClick={go || undefined}>
            <span className="feed-nav-icon"><Icon name={icon} size={22} />{n > 0 && <em>{n > 99 ? "99+" : n}</em>}</span>{name}
          </button>))}
        <button type="button" onClick={onMe}><img src="/profile.jpg?v=2" alt="" />Me ▾</button>
        <button type="button" className="feed-nav-extra" onClick={onSheets}><span className="feed-nav-icon"><Icon name="grid" size={22} /></span>My Sheets</button>
      </nav>
      <button type="button" className="feed-promo" onClick={onClosing}>Closing soon:<br />view {closing} jobs</button>
    </header>);
}
