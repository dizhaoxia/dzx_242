import { useState, useEffect, useRef, useCallback } from 'react'
import ReactECharts from 'echarts-for-react'
import * as echarts from 'echarts'
import { signInApi, settingsApi } from '../services/api.js'

const DEFAULT_THEME = {
  primary_color: '#667eea',
  secondary_color: '#764ba2',
  success_color: '#10b981',
  warning_color: '#f59e0b',
  danger_color: '#ef4444',
  info_color: '#3b82f6',
  background_color: '#0f172a',
  card_background: 'rgba(30, 41, 59, 0.8)',
}

const CHART_COLORS = ['#667eea', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

function hexToRgba(hex, alpha = 1) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (result) {
    return `rgba(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}, ${alpha})`
  }
  return hex
}

function useCountUp(targetValue, duration = 1000) {
  const [displayValue, setDisplayValue] = useState(0)
  const startTimeRef = useRef(null)
  const startValueRef = useRef(0)
  const animationRef = useRef(null)

  useEffect(() => {
    if (targetValue === displayValue) return

    startValueRef.current = displayValue
    startTimeRef.current = null

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1)
      const easeOut = 1 - Math.pow(1 - progress, 3)
      const current = Math.floor(startValueRef.current + (targetValue - startValueRef.current) * easeOut)
      setDisplayValue(current)

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animationRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [targetValue, duration])

  return displayValue
}

function WelcomeDanmaku({ messages }) {
  return (
    <div className="danmaku-container">
      {messages.map((msg, index) => (
        <div
          key={msg.id}
          className="danmaku-item"
          style={{
            top: `${(index * 50) % 200}px`,
            animationDelay: `${index * 0.3}s`,
          }}
        >
          <span className="danmaku-icon">🎉</span>
          <span className="danmaku-text">{msg.message}</span>
        </div>
      ))}
    </div>
  )
}

function StatCard({ label, value, suffix = '', color, icon }) {
  const displayValue = useCountUp(value, 800)

  return (
    <div className="big-screen-stat-card" style={{ borderColor: color }}>
      <div className="stat-icon" style={{ background: `linear-gradient(135deg, ${color}20 0%, ${color}40 100%)` }}>
        {icon}
      </div>
      <div className="stat-content">
        <div className="stat-value" style={{ color: color }}>
          {displayValue.toLocaleString()}
          {suffix}
        </div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  )
}

function RecentSignIns({ items }) {
  const listRef = useRef(null)

  return (
    <div className="recent-signins-container" ref={listRef}>
      {items.length === 0 ? (
        <div className="empty-state">暂无签到记录</div>
      ) : (
        <div className="recent-signins-list">
          {items.map((item, index) => (
            <div
              key={`${item.sign_in_time}-${item.name}-${index}`}
              className={`recent-signin-item ${index === 0 ? 'new-item' : ''}`}
            >
              <div className="signin-avatar">
                {item.name.charAt(0)}
              </div>
              <div className="signin-info">
                <div className="signin-name">{item.name}</div>
                <div className="signin-detail">
                  {item.company}
                  {item.position ? ` · ${item.position}` : ''}
                </div>
              </div>
              <div className="signin-time">
                {item.sign_in_time.split(' ')[1]}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SignInBigScreen() {
  const [data, setData] = useState({
    total_registrations: 0,
    signed_in_count: 0,
    sign_in_rate: 0,
    realtime_data: [],
    recent_sign_ins: [],
    position_distribution: [],
    industry_distribution: [],
    hourly_distribution: [],
  })
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [welcomeMessages, setWelcomeMessages] = useState([])
  const [currentTime, setCurrentTime] = useState(new Date())
  const [theme, setTheme] = useState(DEFAULT_THEME)
  const wsRef = useRef(null)
  const messageIdRef = useRef(0)
  const containerRef = useRef(null)

  const applyTheme = useCallback((themeData) => {
    if (!themeData) return
    const root = document.documentElement
    if (themeData.primary_color) {
      root.style.setProperty('--theme-primary', themeData.primary_color)
    }
    if (themeData.secondary_color) {
      root.style.setProperty('--theme-secondary', themeData.secondary_color)
    }
    if (themeData.success_color) {
      root.style.setProperty('--theme-success', themeData.success_color)
    }
    if (themeData.warning_color) {
      root.style.setProperty('--theme-warning', themeData.warning_color)
    }
    if (themeData.background_color) {
      root.style.setProperty('--theme-bg', themeData.background_color)
    }
    if (themeData.card_background) {
      root.style.setProperty('--theme-card-bg', themeData.card_background)
    }
    setTheme({ ...DEFAULT_THEME, ...themeData })
  }, [])

  const addWelcomeMessage = useCallback((msgData) => {
    const id = ++messageIdRef.current
    setWelcomeMessages(prev => {
      const newMessages = [...prev, { ...msgData, id }]
      return newMessages.slice(-5)
    })

    setTimeout(() => {
      setWelcomeMessages(prev => prev.filter(m => m.id !== id))
    }, 5000)
  }, [])

  const initWebSocket = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws/stats`
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected')
    }

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)

        if (message.type === 'dashboard_update') {
          setData(message.data)
          setLastUpdate(new Date().toLocaleTimeString('zh-CN'))
        } else if (message.type === 'welcome') {
          addWelcomeMessage(message.data)
        } else if (message.type === 'theme_update') {
          applyTheme(message.data)
        }
      } catch (e) {
        console.error('Failed to parse WebSocket message:', e)
      }
    }

    ws.onclose = () => {
      console.log('WebSocket disconnected, reconnecting in 3s...')
      setTimeout(initWebSocket, 3000)
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    wsRef.current = ws
  }, [addWelcomeMessage, applyTheme])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await signInApi.getDashboard()
        setData(result || data)
        setLastUpdate(new Date().toLocaleTimeString('zh-CN'))
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }

    const fetchTheme = async () => {
      try {
        const themeData = await settingsApi.getTheme()
        applyTheme(themeData)
      } catch (err) {
        console.error('Failed to fetch theme settings:', err)
      }
    }

    fetchData()
    fetchTheme()
    initWebSocket()

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [initWebSocket, applyTheme])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  const chartColors = [
    theme.primary_color,
    theme.success_color,
    theme.warning_color,
    theme.danger_color,
    theme.info_color,
    theme.secondary_color,
  ]

  const realtimeOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.realtime_data?.map(item => item.time) || [],
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [
      {
        name: '签到人数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: {
          width: 2,
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: theme.primary_color },
            { offset: 1, color: theme.success_color },
          ]),
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: hexToRgba(theme.primary_color, 0.3) },
            { offset: 1, color: hexToRgba(theme.primary_color, 0.02) },
          ]),
        },
        itemStyle: { color: theme.success_color },
        data: data.realtime_data?.map(item => item.count) || [],
        animationDuration: 500,
      },
    ],
  }

  const hourlyOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
    },
    legend: {
      data: ['签到人数'],
      textStyle: { color: '#94a3b8' },
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.hourly_distribution?.map(item => item.time) || [],
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [
      {
        name: '签到人数',
        type: 'line',
        smooth: true,
        stack: 'total',
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: hexToRgba(theme.success_color, 0.4) },
            { offset: 1, color: hexToRgba(theme.success_color, 0.05) },
          ]),
        },
        lineStyle: { color: theme.success_color, width: 2 },
        itemStyle: { color: theme.success_color },
        data: data.hourly_distribution?.map(item => item.count) || [],
      },
    ],
  }

  const positionOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
      formatter: '{b}: {c}人 ({d}%)',
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: { color: '#94a3b8', fontSize: 12 },
      itemWidth: 12,
      itemHeight: 12,
    },
    series: [
      {
        name: '职位分布',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#0f172a',
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold',
            color: '#fff',
          },
        },
        labelLine: {
          show: false,
        },
        data: data.position_distribution?.map((item, index) => ({
          name: item.name,
          value: item.value,
          itemStyle: { color: chartColors[index % chartColors.length] },
        })) || [],
      },
    ],
  }

  const industryOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
      axisPointer: { type: 'shadow' },
    },
    grid: {
      left: '3%',
      right: '8%',
      bottom: '3%',
      top: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    yAxis: {
      type: 'category',
      data: data.industry_distribution?.map(item => item.name).reverse() || [],
      axisLine: { lineStyle: { color: '#475569' } },
      axisLabel: { color: '#94a3b8', fontSize: 12 },
    },
    series: [
      {
        name: '人数',
        type: 'bar',
        barWidth: '50%',
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: theme.primary_color },
            { offset: 1, color: theme.secondary_color },
          ]),
        },
        data: data.industry_distribution?.map(item => item.value).reverse() || [],
      },
    ],
  }

  if (loading) {
    return (
      <div className="big-screen-container">
        <div className="loading" style={{ height: '100vh' }}>
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="big-screen-container" ref={containerRef}>
      <WelcomeDanmaku messages={welcomeMessages} />

      <header className="big-screen-header">
        <div className="header-left">
          <h1 className="header-title">
            <span className="title-icon">📊</span>
            实时签到数据大屏
          </h1>
        </div>
        <div className="header-center">
          <div className="current-time">{currentTime.toLocaleString('zh-CN')}</div>
          <div className="update-time">数据更新: {lastUpdate}</div>
        </div>
        <div className="header-right">
          <button className="fullscreen-btn" onClick={toggleFullscreen}>
            {isFullscreen ? '⛶ 退出全屏' : '⛶ 全屏展示'}
          </button>
        </div>
      </header>

      <section className="stats-section">
        <StatCard
          label="总报名人数"
          value={data.total_registrations || 0}
          color={theme.primary_color}
          icon="👥"
        />
        <StatCard
          label="已签到人数"
          value={data.signed_in_count || 0}
          color={theme.success_color}
          icon="✅"
        />
        <StatCard
          label="签到率"
          value={data.sign_in_rate || 0}
          suffix="%"
          color={theme.warning_color}
          icon="📈"
        />
        <StatCard
          label="待签到人数"
          value={Math.max(0, (data.total_registrations || 0) - (data.signed_in_count || 0))}
          color={theme.secondary_color}
          icon="⏳"
        />
      </section>

      <section className="charts-section">
        <div className="chart-row">
          <div className="chart-panel chart-wide">
            <div className="chart-header">
              <h3>📈 签到流量实时趋势（近5分钟）</h3>
              <span className="chart-badge">每10秒更新</span>
            </div>
            <div className="chart-body">
              <ReactECharts
                option={realtimeOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
                notMerge={false}
                lazyUpdate={true}
              />
            </div>
          </div>

          <div className="chart-panel">
            <div className="chart-header">
              <h3>🕐 最近签到</h3>
              <span className="chart-badge">最新10条</span>
            </div>
            <div className="chart-body">
              <RecentSignIns items={data.recent_sign_ins?.slice(0, 10) || []} />
            </div>
          </div>
        </div>

        <div className="chart-row">
          <div className="chart-panel">
            <div className="chart-header">
              <h3>📊 今日签到时段分布</h3>
            </div>
            <div className="chart-body">
              <ReactECharts
                option={hourlyOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
                notMerge={false}
                lazyUpdate={true}
              />
            </div>
          </div>

          <div className="chart-panel">
            <div className="chart-header">
              <h3>👔 职位分布</h3>
            </div>
            <div className="chart-body">
              <ReactECharts
                option={positionOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
                notMerge={false}
                lazyUpdate={true}
              />
            </div>
          </div>

          <div className="chart-panel">
            <div className="chart-header">
              <h3>🏢 行业TOP5</h3>
            </div>
            <div className="chart-body">
              <ReactECharts
                option={industryOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
                notMerge={false}
                lazyUpdate={true}
              />
            </div>
          </div>
        </div>
      </section>

      <footer className="big-screen-footer">
        <div className="footer-item">
          <span className="footer-label">活动状态</span>
          <span className="footer-value status-active">进行中</span>
        </div>
        <div className="footer-item">
          <span className="footer-label">数据来源</span>
          <span className="footer-value">实时同步</span>
        </div>
        <div className="footer-item">
          <span className="footer-label">刷新频率</span>
          <span className="footer-value">5秒/次</span>
        </div>
      </footer>
    </div>
  )
}

export default SignInBigScreen
