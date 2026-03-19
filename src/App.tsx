import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomeScreen from './components/screens/HomeScreen'
import GameScreen from './components/screens/GameScreen'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/game/:roomCode" element={<GameScreen />} />
      </Routes>
    </BrowserRouter>
  )
}
