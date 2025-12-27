import { GamePage } from '@/components/GamePage'
import { Toaster } from '@/components/ui/sonner'

/**
 * Main App component
 * Includes Toaster for global toast notifications
 * 
 * Requirements: 1.4, 9.4 - Display error messages and feedback
 */
function App() {
  return (
    <>
      <GamePage />
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}

export default App
