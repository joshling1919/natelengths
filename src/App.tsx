import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomeScreen from './components/screens/HomeScreen'
import GameScreen from './components/screens/GameScreen'
import DialDemo from './components/dial/DialDemo'
import DevWalkthrough from './components/screens/DevWalkthrough'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/game/:roomCode" element={<GameScreen />} />
        <Route path="/dial-demo" element={<DialDemo />} />
        <Route path="/dev" element={<DevWalkthrough />} />
      </Routes>
    </BrowserRouter>
  )
}
