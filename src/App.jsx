import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './components/layout/MainLayout'
import { FavoritesProvider } from './context/FavoritesContext'
import { PlayerProvider } from './context/PlayerContext'
import { AddSong } from './pages/AddSong'
import { Home } from './pages/Home'
import { Library } from './pages/Library'

function App() {
  return (
    <BrowserRouter>
      <FavoritesProvider>
        <PlayerProvider>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/biblioteca" element={<Library />} />
              <Route path="/agregar" element={<AddSong />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </PlayerProvider>
      </FavoritesProvider>
    </BrowserRouter>
  )
}

export default App
