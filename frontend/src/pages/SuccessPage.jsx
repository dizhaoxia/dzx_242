import { useState, useRef, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import { downloadQRCode, formatDate } from '../utils/validators.js'

function SuccessPage() {
  const location = useLocation()
  const registration = location.state?.registration
  const qrRef = useRef()
  const [ticketUrl, setTicketUrl] = useState('')

  useEffect(() => {
    if (registration?.qrcode_token) {
      setTicketUrl(`${window.location.origin}/ticket/${registration.qrcode_token}`)
    }
  }, [registration])

  if (!registration) {
    return (
      <div className="container" style={{ paddingTop: '40px' }}>
        <div className="card">
          <h2 className="title">未找到报名信息</h2>
          <p className="subtitle">请先完成报名</p>
          <Link to="/" className="btn btn-primary">返回报名</Link>
        </div>
      </div>
    )
  }

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas')
    if (canvas) {
      downloadQRCode(canvas, `入场券-${registration.name}.png`)
    }
  }

  return (
    <div className="container" style={{ paddingTop: '40px' }}>
      <div className="card">
        <div className="success-icon">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h1 className="title">报名成功！</h1>
        <p className="subtitle">请保存好您的电子入场券</p>

        <div className="info-section">
          <div className="info-item">
            <span className="info-label">姓名</span>
            <span className="info-value">{registration.name}</span>
          </div>
          <div className="info-item">
            <span className="info-label">手机号</span>
            <span className="info-value">{registration.mobile}</span>
          </div>
          <div className="info-item">
            <span className="info-label">邮箱</span>
            <span className="info-value">{registration.email}</span>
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

        <div className="qr-container" ref={qrRef}>
          <QRCodeCanvas
            value={ticketUrl}
            size={200}
            level="H"
            includeMargin={true}
          />
          <p style={{ marginTop: '12px', color: '#666', fontSize: '13px' }}>
            扫描二维码查看电子入场券
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={handleDownload} className="btn btn-success">
            下载二维码
          </button>
          <Link to="/" className="btn btn-secondary" style={{ textDecoration: 'none', textAlign: 'center' }}>
            返回首页
          </Link>
        </div>
      </div>
    </div>
  )
}

export default SuccessPage
