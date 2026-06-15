import { useState, useEffect } from 'react'
import { signInApi } from '../../services/api.js'
import { formatDate, downloadCSV } from '../../utils/validators.js'

function SignInLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [exporting, setExporting] = useState(false)

  const fetchLogs = async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        page,
        page_size: pageSize,
        search: search.trim() || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }
      const result = await signInApi.getLogs(params)
      setLogs(result.items || [])
      setTotal(result.total || 0)
    } catch (err) {
      setError('获取签到记录失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [page])

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchLogs()
  }

  const handleReset = () => {
    setSearch('')
    setStartDate('')
    setEndDate('')
    setPage(1)
  }

  const handleExport = async () => {
    setExporting(true)
    setError('')
    try {
      const params = {
        search: search.trim() || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      }
      const blob = await signInApi.exportCSV(params)
      downloadCSV(blob, `签到记录-${new Date().toLocaleDateString('zh-CN')}.csv`)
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

  if (loading && logs.length === 0) {
    return <div className="loading"><div className="spinner"></div></div>
  }

  return (
    <div>
      <div className="admin-header">
        <h1>签到记录</h1>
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
            placeholder="搜索姓名或手机号..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            placeholder="开始日期"
          />
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            placeholder="结束日期"
          />
          <button type="submit" className="btn btn-primary" style={{ width: 'auto', padding: '10px 24px' }}>
            搜索
          </button>
          <button type="button" className="btn btn-secondary" style={{ width: 'auto', padding: '10px 24px' }} onClick={handleReset}>
            重置
          </button>
        </form>

        <div style={{ marginBottom: '16px', color: '#666' }}>
          共 {total} 条签到记录
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>姓名</th>
              <th>手机号</th>
              <th>公司</th>
              <th>职位</th>
              <th>活动</th>
              <th>签到时间</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  暂无签到记录
                </td>
              </tr>
            ) : (
              logs.map(log => (
                <tr key={log.id}>
                  <td style={{ fontWeight: 500 }}>{log.name}</td>
                  <td>{log.mobile}</td>
                  <td>{log.company || '-'}</td>
                  <td>{log.position || '-'}</td>
                  <td>{log.event_name}</td>
                  <td>{formatDate(log.sign_in_time)}</td>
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
    </div>
  )
}

export default SignInLogsPage
