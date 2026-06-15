import { useState, useEffect } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { registrationApi } from '../../services/api.js'
import { formatDate, downloadCSV } from '../../utils/validators.js'

function RegistrationsPage() {
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchName, setSearchName] = useState('')
  const [searchPhone, setSearchPhone] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [selectedReg, setSelectedReg] = useState(null)

  const fetchRegistrations = async () => {
    setLoading(true)
    setError('')
    try {
      const searchQuery = searchName.trim() || searchPhone.trim()
      const params = {
        page,
        page_size: pageSize,
        search: searchQuery || undefined
      }
      const result = await registrationApi.list(params)
      setRegistrations(result.items || [])
      setTotal(result.total || 0)
    } catch (err) {
      setError('获取报名列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRegistrations()
  }, [page, searchName, searchPhone])

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
  }

  const handleReset = () => {
    setSearchName('')
    setSearchPhone('')
    setPage(1)
  }

  const handleExport = async () => {
    setExporting(true)
    setError('')
    try {
      const searchQuery = searchName.trim() || searchPhone.trim()
      const params = {
        search: searchQuery || undefined
      }
      const blob = await registrationApi.exportCSV(params)
      downloadCSV(blob, `报名列表-${new Date().toLocaleDateString('zh-CN')}.csv`)
    } catch (err) {
      setError('导出失败，请稍后重试')
    } finally {
      setExporting(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  const renderPagination = () => {
    const pages = []
    const maxVisible = 5
    let start = Math.max(1, page - Math.floor(maxVisible / 2))
    let end = Math.min(totalPages, start + maxVisible - 1)
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pages.push(
        <button
          key={i}
          className={i === page ? 'active' : ''}
          onClick={() => setPage(i)}
        >
          {i}
        </button>
      )
    }
    return pages
  }

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>
  }

  return (
    <div>
      <div className="admin-header">
        <h1>报名列表</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className="btn btn-success" 
            style={{ width: 'auto', padding: '10px 20px' }}
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting ? '导出中...' : '📥 导出CSV'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="admin-card">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="搜索姓名..."
            value={searchName}
            onChange={e => setSearchName(e.target.value)}
          />
          <input
            type="text"
            placeholder="搜索手机号..."
            value={searchPhone}
            onChange={e => setSearchPhone(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" style={{ width: 'auto', padding: '10px 24px' }}>
            搜索
          </button>
          <button type="button" className="btn btn-secondary" style={{ width: 'auto', padding: '10px 24px' }} onClick={handleReset}>
            重置
          </button>
        </form>

        <div style={{ marginBottom: '16px', color: '#666' }}>
          共 {total} 条记录
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>姓名</th>
              <th>手机号</th>
              <th>公司</th>
              <th>职位</th>
              <th>行业</th>
              <th>签到状态</th>
              <th>签到码</th>
              <th>报名时间</th>
            </tr>
          </thead>
          <tbody>
            {registrations.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  暂无报名数据
                </td>
              </tr>
            ) : (
              registrations.map(reg => (
                <tr key={reg.id}>
                  <td style={{ fontWeight: 500 }}>{reg.name}</td>
                  <td>{reg.mobile}</td>
                  <td>{reg.company}</td>
                  <td>{reg.position}</td>
                  <td>{reg.industry}</td>
                  <td>
                    {reg.signed_in ? (
                      <span className="badge badge-active">已签到</span>
                    ) : (
                      <span className="badge badge-inactive">未签到</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="action-btn action-btn-primary"
                      onClick={() => {
                        setSelectedReg(reg)
                        setShowQRModal(true)
                      }}
                    >
                      查看签到码
                    </button>
                  </td>
                  <td>{formatDate(reg.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setPage(1)} disabled={page === 1}>
              首页
            </button>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              上一页
            </button>
            {renderPagination()}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              下一页
            </button>
            <button onClick={() => setPage(totalPages)} disabled={page === totalPages}>
              末页
            </button>
          </div>
        )}
      </div>

      {showQRModal && selectedReg && (
        <div className="modal" onClick={() => setShowQRModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>签到码</h2>
              <button className="close-btn" onClick={() => setShowQRModal(false)}>
                ×
              </button>
            </div>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ 
                display: 'inline-block', 
                padding: '20px', 
                background: 'white', 
                borderRadius: '12px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
              }}>
                <QRCodeCanvas
                  value={selectedReg.qrcode_token}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div style={{ marginTop: '20px' }}>
                <h3 style={{ color: '#1a1a2e', marginBottom: '8px' }}>{selectedReg.name}</h3>
                <p style={{ color: '#666', fontSize: '14px' }}>
                  {selectedReg.company} {selectedReg.position ? `· ${selectedReg.position}` : ''}
                </p>
                <p style={{ color: '#999', fontSize: '12px', marginTop: '8px' }}>
                  签到码: {selectedReg.qrcode_token}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                className="btn btn-secondary"
                style={{ width: 'auto', padding: '10px 24px' }}
                onClick={() => {
                  navigator.clipboard.writeText(selectedReg.qrcode_token)
                  alert('签到码已复制到剪贴板')
                }}
              >
                复制签到码
              </button>
              <button
                className="btn btn-primary"
                style={{ width: 'auto', padding: '10px 24px' }}
                onClick={() => window.open(`/ticket/${selectedReg.qrcode_token}`, '_blank')}
              >
                查看完整票券
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RegistrationsPage
