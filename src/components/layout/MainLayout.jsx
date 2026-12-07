import { Outlet } from 'react-router-dom'
import { MusicPlayer } from './MusicPlayer'
import { Sidebar } from './Sidebar'
import './MainLayout.css'

export function MainLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <div className="app-content">
          <Outlet />
        </div>
      </main>
      <MusicPlayer />
    </div>
  )
}
