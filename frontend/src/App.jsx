import { Routes, Route } from 'react-router-dom'
import RegisterPage from './pages/RegisterPage.jsx'
import SuccessPage from './pages/SuccessPage.jsx'
import TicketPage from './pages/TicketPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import AdminHome from './pages/admin/AdminHome.jsx'
import EventsPage from './pages/admin/EventsPage.jsx'
import RegistrationsPage from './pages/admin/RegistrationsPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<RegisterPage />} />
      <Route path="/success" element={<SuccessPage />} />
      <Route path="/ticket/:token" element={<TicketPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminHome />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="registrations" element={<RegistrationsPage />} />
      </Route>
    </Routes>
  )
}

export default App
