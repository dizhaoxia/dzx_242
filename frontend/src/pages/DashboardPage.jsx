import { useState, useEffect, useRef } from 'react'
import ReactECharts from 'echarts-for-react'
import { statsApi } from '../services/api.js'

function DashboardPage() {
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    thisHour: 0,
    avgPerHour: 0,
    industries: [],
    trendData: [],
    recentRegistrations: []
  })
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)

  const fetchStats = async () => {
    try {
      const result = await statsApi.getDashboard()
      setStats(result.data || {
        total: 0,
        today: 0,
        thisHour: 0,
        avgPerHour: 0,
        industries: [],
        trendData: [],
        recentRegistrations: []
      })
    } catch (err) {
      console.error('Failed to fetch stats:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws/stats`
    
    try {
      wsRef.current = new WebSocket(wsUrl)

      wsRef.current.onopen = () => {
        console.log('WebSocket connected')
        setConnected(true)
      }

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'stats_update') {
            setStats(prev => ({
              ...prev,
              ...data.data,
              recentRegistrations: data.data.recentRegistrations || prev.recentRegistrations
            }))
          }
        } catch (e) {
          console.error('WebSocket parse error:', e)
        }
      }

      wsRef.current.onclose = () => {
        console.log('WebSocket disconnected')
        setConnected(false)
      }

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error)
        setConnected(false)
      }
    } catch (e) {
      console.error('WebSocket connection failed:', e)
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      if (!connected) {
        fetchStats()
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [connected])

  const industryOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: {
        color: '#94a3b8'
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['40%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#1e293b',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 20,
            fontWeight: 'bold',
            color: '#fff'
          }
        },
        labelLine: {
          show: false
        },
        data: stats.industries?.map(item => ({
          name: item.name,
          value: item.value,
          itemStyle: {
            color: getRandomColor(item.name)
          }
        })) || []
      }
    ]
  }

  const trendOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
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
      data: stats.trendData?.map(item => item.time) || [],
      axisLine: {
        lineStyle: {
          color: '#475569'
        }
      },
      axisLabel: {
        color: '#94a3b8'
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        lineStyle: {
          color: '#475569'
        }
      },
      axisLabel: {
        color: '#94a3b8'
      },
      splitLine: {
        lineStyle: {
          color: '#334155'
        }
      }
    },
    series: [
      {
        name: '报名人数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          width: 3,
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#764ba2' }
            ]
          }
        },
        itemStyle: {
          color: '#667eea',
          borderColor: '#fff',
          borderWidth: 2
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(102, 126, 234, 0.5)' },
              { offset: 1, color: 'rgba(102, 126, 234, 0.05)' }
            ]
          }
        },
        data: stats.trendData?.map(item => item.count) || []
      }
    ]
  }

  const positionOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    series: [
      {
        type: 'pie',
        radius: '60%',
        center: ['50%', '50%'],
        roseType: 'radius',
        itemStyle: {
          borderRadius: 8
        },
        label: {
          color: '#94a3b8',
          fontSize: 12
        },
        labelLine: {
          lineStyle: {
            color: '#475569'
          }
        },
        data: [
          { value: stats.positions?.CEO || 0, name: 'CEO/创始人', itemStyle: { color: '#f43f5e' } },
          { value: stats.positions?.CTO || 0, name: 'CTO/技术总监', itemStyle: { color: '#8b5cf6' } },
          { value: stats.positions?.Manager || 0, name: '部门经理', itemStyle: { color: '#06b6d4' } },
          { value: stats.positions?.Engineer || 0, name: '工程师', itemStyle: { color: '#10b981' } },
          { value: stats.positions?.Other || 0, name: '其他', itemStyle: { color: '#f59e0b' } }
        ].filter(item => item.value > 0)
      }
    ]
  }

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading" style={{ height: '100vh' }}>
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>📊 实时数据大屏</h1>
        <p style={{ color: '#94a3b8' }}>
          {connected ? (
            <span style={{ color: '#10b981' }}>● WebSocket 实时连接中</span>
          ) : (
            <span style={{ color: '#f59e0b' }}>● 轮询更新中</span>
          )}
          {' '}| 最后更新: {new Date().toLocaleTimeString('zh-CN')}
        </p>
      </div>

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat-value">{stats.total || 0}</div>
          <div className="dashboard-stat-label">总报名人数</div>
        </div>
        <div className="dashboard-stat">
          <div className="dashboard-stat-value" style={{ color: '#34d399' }}>{stats.today || 0}</div>
          <div className="dashboard-stat-label">今日新增</div>
        </div>
        <div className="dashboard-stat">
          <div className="dashboard-stat-value" style={{ color: '#f472b6' }}>{stats.thisHour || 0}</div>
          <div className="dashboard-stat-label">本小时新增</div>
        </div>
        <div className="dashboard-stat">
          <div className="dashboard-stat-value" style={{ color: '#fbbf24' }}>{stats.avgPerHour || 0}</div>
          <div className="dashboard-stat-label">平均每小时</div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="dashboard-chart">
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>📈 报名趋势</h3>
          <ReactECharts 
            option={trendOption} 
            style={{ height: '320px' }}
            theme="dark"
          />
        </div>
        <div className="dashboard-chart">
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>🏢 行业分布</h3>
          <ReactECharts 
            option={industryOption} 
            style={{ height: '320px' }}
            theme="dark"
          />
        </div>
      </div>

      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="dashboard-chart">
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>💼 职位分布</h3>
          <ReactECharts 
            option={positionOption} 
            style={{ height: '300px' }}
            theme="dark"
          />
        </div>
        <div className="dashboard-chart">
          <h3 style={{ color: '#fff', marginBottom: '16px', fontSize: '16px' }}>🕐 最近报名</h3>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {stats.recentRegistrations?.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>
                暂无报名数据
              </div>
            ) : (
              stats.recentRegistrations?.map((reg, index) => (
                <div 
                  key={index} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    padding: '12px 0',
                    borderBottom: '1px solid #334155',
                    color: '#cbd5e1'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#fff' }}>{reg.name}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>{reg.company} · {reg.position}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#667eea' }}>{reg.industry}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>{reg.time}</div>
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

const colorMap = {}
let colorIndex = 0
const colorPalette = [
  '#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe',
  '#00f2fe', '#43e97b', '#38f9d7', '#fa709a', '#fee140',
  '#a8edea', '#fed6e3', '#d299c2', '#fef9d7', '#b2f7ef'
]

function getRandomColor(name) {
  if (colorMap[name]) return colorMap[name]
  const color = colorPalette[colorIndex % colorPalette.length]
  colorIndex++
  colorMap[name] = color
  return color
}

export default DashboardPage
