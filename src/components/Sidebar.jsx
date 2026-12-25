import { NavLink } from 'react-router-dom'

function Sidebar({ userName, userEmail, onLogout }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg font-sans font-medium transition ${
      isActive
        ? 'bg-accent text-navy'
        : 'text-gray-300 hover:bg-white/5'
    }`

  return (
    <div className="w-64 bg-navy text-cream flex flex-col p-6 min-h-screen">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-9 h-9 bg-accent rounded-lg flex items-center justify-center text-lg">
          🧾
        </div>
        <span className="font-serif text-lg font-semibold">Campus Split</span>
      </div>

      <div className="bg-white/5 rounded-lg p-4 mb-6">
        <p className="text-xs uppercase tracking-widest text-gray-400 mb-2 font-sans">Your Pocket</p>
        <p className="font-serif font-semibold">{userName}</p>
        <p className="text-xs text-gray-400 font-sans truncate">{userEmail}</p>
      </div>

      <nav className="flex flex-col gap-2 flex-1">
        <NavLink to="/dashboard" className={linkClass}>
          🏠 Overview
        </NavLink>
        <NavLink to="/groups/new" className={linkClass}>
          👥 New Group
        </NavLink>
        <NavLink to="/settings" className={linkClass}>
          ⚙️ Settings
        </NavLink>
      </nav>

      <button
        onClick={onLogout}
        className="text-left text-gray-400 hover:text-white font-sans text-sm mt-6"
      >
        ⏻ Sign out
      </button>
    </div>
  )
}

export default Sidebar