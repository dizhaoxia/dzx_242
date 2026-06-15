import { Routes, Route } from 'react-router-dom'
import RegisterPage from './pages/RegisterPage.jsx'
import SuccessPage from './pages/SuccessPage.jsx'
import TicketPage from './pages/TicketPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import SignInPage from './pages/SignInPage.jsx'
import SignInDashboard from './pages/SignInDashboard.jsx'
import SignInBigScreen from './pages/SignInBigScreen.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import AdminHome from './pages/admin/AdminHome.jsx'
import EventsPage from './pages/admin/EventsPage.jsx'
import RegistrationsPage from './pages/admin/RegistrationsPage.jsx'
import SignInLogsPage from './pages/admin/SignInLogsPage.jsx'
import SettingsPage from './pages/admin/SettingsPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<RegisterPage />} />
      <Route path="/success" element={<SuccessPage />} />
      <Route path="/ticket/:token" element={<TicketPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/sign-in-dashboard" element={<SignInDashboard />} />
      <Route path="/big-screen" element={<SignInBigScreen />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminHome />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="registrations" element={<RegistrationsPage />} />
        <Route path="sign-in-logs" element={<SignInLogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}

export default App
