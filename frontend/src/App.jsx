import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router'
import { ThemeProvider } from './context/ThemeContext'
import { WallpaperProvider } from './context/WallpaperContext'
import ChatPage from './Pages/ChatPage'
import AuthPage from './Pages/AuthPage'
import { useAuth } from '@clerk/react'

function App() {
  const [count, setCount] = useState(0)
  const { isSignedIn, isLoaded } = useAuth()

  if (!isLoaded)
    return (
      <div>
        <h1>Loading...</h1>
      </div>
    )
  return (
    <ThemeProvider>
      <WallpaperProvider>
        <Routes>
          <Route
            path="/"
            element={
              isSignedIn ? <ChatPage /> : <Navigate to={'/auth'} replace />
            }
          ></Route>
          <Route
            path="/auth"
            element={!isSignedIn ? <AuthPage /> : <Navigate to={'/'} replace />}
          ></Route>
        </Routes>
      </WallpaperProvider>
    </ThemeProvider>
  )
}

export default App
