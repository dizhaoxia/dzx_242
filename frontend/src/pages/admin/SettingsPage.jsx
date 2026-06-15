import { useState, useEffect } from 'react'
import { settingsApi } from '../../services/api.js'

const defaultTheme = {
  primary_color: '#667eea',
  secondary_color: '#764ba2',
  success_color: '#10b981',
  warning_color: '#f59e0b',
  danger_color: '#ef4444',
  info_color: '#3b82f6',
  background_color: '#0f172a',
  card_background: 'rgba(30, 41, 59, 0.8)',
}

const themeFields = [
  { key: 'primary_color', label: '主色调', description: '大屏主色，用于强调元素' },
  { key: 'secondary_color', label: '辅助色', description: '渐变和辅助元素使用' },
  { key: 'success_color', label: '成功色', description: '签到成功、正向数据' },
  { key: 'warning_color', label: '警告色', description: '提醒和提示信息' },
  { key: 'danger_color', label: '危险色', description: '错误和警告信息' },
]

function SettingsPage() {
  const [theme, setTheme] = useState(defaultTheme)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const fetchTheme = async () => {
      try {
        const data = await settingsApi.getTheme()
        if (data) {
          setTheme(data)
        }
      } catch (err) {
        console.error('Failed to fetch theme settings:', err)
      }
    }
    fetchTheme()
  }, [])

  const handleColorChange = (key, value) => {
    setTheme(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      await settingsApi.updateTheme(theme)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      console.error('Failed to save theme settings:', err)
      alert('保存失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    if (confirm('确定要恢复默认主题吗？')) {
      setTheme(defaultTheme)
      setLoading(true)
      try {
        await settingsApi.updateTheme(defaultTheme)
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      } catch (err) {
        console.error('Failed to reset theme:', err)
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <div className="admin-settings">
      <h2>主题设置</h2>
      <p className="page-description">配置大屏主题配色，修改后实时同步到所有连接的大屏</p>

      <div className="settings-card">
        <h3>配色方案</h3>
        <div className="color-settings-grid">
          {themeFields.map(field => (
            <div key={field.key} className="color-setting-item">
              <div className="color-setting-header">
                <label>{field.label}</label>
                <input
                  type="color"
                  value={theme[field.key] || '#000000'}
                  onChange={(e) => handleColorChange(field.key, e.target.value)}
                  className="color-picker"
                />
              </div>
              <p className="color-setting-desc">{field.description}</p>
              <input
                type="text"
                value={theme[field.key] || ''}
                onChange={(e) => handleColorChange(field.key, e.target.value)}
                className="color-input"
              />
            </div>
          ))}
        </div>

        <div className="settings-preview">
          <h4>预览效果</h4>
          <div
            className="preview-box"
            style={{
              background: `linear-gradient(135deg, ${theme.primary_color} 0%, ${theme.secondary_color} 100%)`,
            }}
          >
            <div className="preview-content">
              <div className="preview-stat">
                <span className="preview-label">总签到人数</span>
                <span className="preview-value">128</span>
              </div>
              <div
                className="preview-badge"
                style={{ backgroundColor: theme.success_color }}
              >
                签到率 85%
              </div>
            </div>
          </div>
        </div>

        <div className="settings-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={loading}
          >
            恢复默认
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? '保存中...' : saved ? '✓ 已保存' : '保存设置'}
          </button>
        </div>
      </div>

      <div className="settings-card">
        <h3>打开大屏</h3>
        <p className="page-description">配置完成后，打开实时大屏查看效果</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.open('/big-screen', '_blank')}
        >
          🖥️ 打开实时签到大屏
        </button>
      </div>
    </div>
  )
}

export default SettingsPage
