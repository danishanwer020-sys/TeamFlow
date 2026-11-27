import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AuthGuard from "./AuthGuard.jsx";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthGuard />
  </StrictMode>,
)
