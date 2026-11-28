import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Assistant from './pages/Assistant'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import Saved from './pages/Saved'
import SchemeDetail from './pages/SchemeDetail'
import Schemes from './pages/Schemes'
import Tracker from './pages/Tracker'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/schemes" element={<Schemes />} />
        <Route path="/schemes/:id" element={<SchemeDetail />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/tracker" element={<Tracker />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
