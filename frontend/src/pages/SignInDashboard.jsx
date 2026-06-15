import { useState, useEffect } from 'react'
import ReactECharts from 'echarts-for-react'
import { signInApi } from '../../services/api.js'

function SignInDashboard() {
  const [data, setData] = useState({
    total_registrations: 0,
    signed_in_count: 0,
    sign_in_rate: 0,
    trend_data: [],
    recent_sign_ins: []
  })
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState('')

  const fetchData = async () => {
    try {
      const result = await signInApi.getDashboard()
      setData(result || data)
      setLastRefresh(new Date().toLocaleTimeString('zh-CN'))
    } catch (err) {
      console.error('Failed to fetch sign-in dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleRefresh = () => {
    setLoading(true)
    fetchData()
  }

  const trendOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: data.trend_data?.map(item => item.time) || [],
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8' }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: '#334155' } }
    },
    series: [
      {
        name: '签到人数',
        type: 'bar',
        barWidth: '60%',
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#10b981' },
              { offset: 1, color: '#059669' }
            ]
          },
          borderRadius: [4, 4, 0, 0]
        },
        data: data.trend_data?.map(item => item.count) || []
      }
    ]
  }

  if (loading) {
    return (
      <div className="sign-in-dashboard">
        <div className="loading" style={{ height: '100vh' }}>
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="sign-in-dashboard">
      <div className="dashboard-header">
        <h1>📋 签到看板</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: '#94a3b8', fontSize: '14px' }}>
            最后更新: {lastRefresh}
          </span>
          <button
            className="btn btn-primary"
            style={{ width: 'auto', padding: '8px 20px', fontSize: '14px' }}
            onClick={handleRefresh}
          >
            🔄 刷新
          </button>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat-value">{data.total_registrations}</div>
          <div className="dashboard-stat-label">总报名人数</div>
        </div>
        <div className="dashboard-stat" style={{ borderLeft: '3px solid #10b981' }}>
          <div className="dashboard-stat-value" style={{ color: '#34d399' }}>
            {data.signed_in_count}
          </div>
          <div className="dashboard-stat-label">已签到人数</div>
        </div>
        <div className="dashboard-stat" style={{ borderLeft: '3px solid #f59e0b' }}>
          <div className="dashboard-stat-value" style={{ color: '#fbbf24' }}>
            {data.sign_in_rate}%
          </div>
          <div className="dashboard-stat-label">签到率</div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="dashboard-chart" style={{ height: '360px' }}>
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>
            📊 近1小时签到趋势（每10分钟）
          </h3>
          <ReactECharts
            option={trendOption}
            style={{ height: '280px' }}
            theme="dark"
          />
        </div>
        <div className="dashboard-chart" style={{ height: '360px' }}>
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>
            🕐 最近签到记录
          </h3>
          <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
            {data.recent_sign_ins?.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>
                暂无签到记录
              </div>
            ) : (
              data.recent_sign_ins?.map((item, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid #334155',
                    color: '#cbd5e1'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#fff' }}>{item.name}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      {item.company} {item.position ? `· ${item.position}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '12px', color: '#64748b' }}>
                    {item.sign_in_time}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignInDashboard
