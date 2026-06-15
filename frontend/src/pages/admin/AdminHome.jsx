import { useState, useEffect } from 'react'
import { statsApi } from '../../services/api.js'

function AdminHome() {
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    events: 0,
    industries: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const result = await statsApi.getDashboard()
        setStats(result || {})
      } catch (err) {
        console.error('Failed to fetch stats:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>
  }

  return (
    <div>
      <div className="admin-header">
        <h1>管理首页</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total || 0}</div>
          <div className="stat-label">总报名人数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.today || 0}</div>
          <div className="stat-label">今日新增</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.events || 0}</div>
          <div className="stat-label">活动数量</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.industries?.length || 0}</div>
          <div className="stat-label">行业分布</div>
        </div>
      </div>

      <div className="admin-card">
        <h2 style={{ marginBottom: '20px', fontSize: '18px', color: '#1a1a2e' }}>快捷操作</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-primary" 
            style={{ width: 'auto' }}
            onClick={() => window.open('/dashboard', '_blank')}
          >
            📊 查看数据大屏
          </button>
          <button 
            className="btn btn-success" 
            style={{ width: 'auto' }}
            onClick={() => window.open('/big-screen', '_blank')}
          >
            🖥️ 实时签到大屏
          </button>
          <button 
            className="btn btn-secondary" 
            style={{ width: 'auto' }}
            onClick={() => window.open('/', '_blank')}
          >
            📝 打开报名页面
          </button>
          <button 
            className="btn btn-secondary" 
            style={{ width: 'auto' }}
            onClick={() => window.location.href = '/admin/settings'}
          >
            ⚙️ 主题设置
          </button>
        </div>
      </div>

      {stats.industries && stats.industries.length > 0 && (
        <div className="admin-card">
          <h2 style={{ marginBottom: '20px', fontSize: '18px', color: '#1a1a2e' }}>行业分布</h2>
          <table className="table">
            <thead>
              <tr>
                <th>行业</th>
                <th>人数</th>
                <th>占比</th>
              </tr>
            </thead>
            <tbody>
              {stats.industries.map((item, index) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{item.value}</td>
                  <td>{item.percentage || '0%'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AdminHome
