import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import { registrationApi } from '../services/api.js'
import { formatDate, downloadQRCode } from '../utils/validators.js'

function TicketPage() {
  const { token } = useParams()
  const [registration, setRegistration] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const qrRef = useRef()

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const result = await registrationApi.getByToken(token)
        setRegistration(result)
      } catch (err) {
        setError(err.message || '入场券不存在或已过期')
      } finally {
        setLoading(false)
      }
    }
    fetchTicket()
  }, [token])

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas')
    if (canvas) {
      downloadQRCode(canvas, `入场券-${registration.name}.png`)
    }
  }

  if (loading) {
    return (
      <div className="ticket-page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="ticket-page">
        <div className="ticket-card">
          <h2 style={{ color: '#ef4444', marginBottom: '12px' }}>入场券无效</h2>
          <p style={{ color: '#666' }}>{error || '无法找到该入场券信息'}</p>
        </div>
      </div>
    )
  }

  const ticketUrl = `${window.location.origin}/sign-in?token=${token}`

  return (
    <div className="ticket-page">
      <div className="ticket-card">
        <div className="ticket-header">
          <h2>电子入场券</h2>
          <div className="ticket-event">科技峰会 2026</div>
        </div>

        <div className="qr-container" ref={qrRef}>
          <QRCodeCanvas
            value={ticketUrl}
            size={200}
            level="H"
            includeMargin={true}
          />
        </div>

        <div className="ticket-info">
          <div className="info-item">
            <span className="info-label">姓名</span>
            <span className="info-value">{registration.name}</span>
          </div>
          <div className="info-item">
            <span className="info-label">手机号</span>
            <span className="info-value">{registration.mobile}</span>
          </div>
          <div className="info-item">
            <span className="info-label">公司</span>
            <span className="info-value">{registration.company}</span>
          </div>
          <div className="info-item">
            <span className="info-label">职位</span>
            <span className="info-value">{registration.position}</span>
          </div>
          <div className="info-item">
            <span className="info-label">行业</span>
            <span className="info-value">{registration.industry}</span>
          </div>
          <div className="info-item">
            <span className="info-label">报名时间</span>
            <span className="info-value">{formatDate(registration.created_at)}</span>
          </div>
        </div>

        <button onClick={handleDownload} className="btn btn-primary">
          下载入场券
        </button>
      </div>
    </div>
  )
}

export default TicketPage
