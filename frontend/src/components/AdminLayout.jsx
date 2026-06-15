import { Outlet, NavLink } from 'react-router-dom'

function AdminLayout() {
  return (
    <div className="admin-layout">
      <div className="admin-sidebar">
        <h2>管理后台</h2>
        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => isActive ? 'active' : ''}>
            <span>🏠 首页</span>
          </NavLink>
          <NavLink to="/admin/events" className={({ isActive }) => isActive ? 'active' : ''}>
            <span>📅 活动管理</span>
          </NavLink>
          <NavLink to="/admin/registrations" className={({ isActive }) => isActive ? 'active' : ''}>
            <span>👥 报名列表</span>
          </NavLink>
          <NavLink to="/admin/sign-in-logs" className={({ isActive }) => isActive ? 'active' : ''}>
            <span>📋 签到记录</span>
          </NavLink>
          <NavLink to="/admin/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <span>⚙️ 主题设置</span>
          </NavLink>
          <NavLink to="/sign-in" target="_blank" rel="noopener noreferrer">
            <span>🎫 签到入口</span>
          </NavLink>
          <NavLink to="/sign-in-dashboard" target="_blank" rel="noopener noreferrer">
            <span>📊 签到看板</span>
          </NavLink>
          <NavLink to="/big-screen" target="_blank" rel="noopener noreferrer">
            <span>🖥️ 实时大屏</span>
          </NavLink>
          <NavLink to="/dashboard" target="_blank" rel="noopener noreferrer">
            <span>📈 数据大屏</span>
          </NavLink>
          <NavLink to="/" target="_blank" rel="noopener noreferrer">
            <span>📝 报名页面</span>
          </NavLink>
        </nav>
      </div>
      <div className="admin-content">
        <Outlet />
      </div>
    </div>
  )
}

export default AdminLayout
