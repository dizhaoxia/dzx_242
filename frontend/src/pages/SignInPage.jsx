import { useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { signInApi } from '../services/api.js'

function SignInPage() {
  const [searchParams] = useSearchParams()
  const [token, setToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const inputRef = useRef(null)
  const bufferRef = useRef('')
  const lastKeyTimeRef = useRef(0)
  const autoSubmittedRef = useRef(false)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const urlToken = searchParams.get('token')
    if (urlToken && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true
      setToken(urlToken)
      handleSignIn(urlToken)
    }
  }, [searchParams])

  useEffect(() => {
    const handleKeyPress = (e) => {
      const now = Date.now()
      if (now - lastKeyTimeRef.current > 100) {
        bufferRef.current = ''
      }
      lastKeyTimeRef.current = now

      if (e.key === 'Enter' && bufferRef.current.length > 0) {
        e.preventDefault()
        handleSignIn(bufferRef.current)
        bufferRef.current = ''
        return
      }

      if (e.key.length === 1) {
        bufferRef.current += e.key
      }
    }

    window.addEventListener('keypress', handleKeyPress)
    return () => window.removeEventListener('keypress', handleKeyPress)
  }, [])

  const handleSignIn = async (tokenValue) => {
    const trimmedToken = (tokenValue || token).trim()
    if (!trimmedToken) return

    setSubmitting(true)
    setError('')
    setResult(null)

    try {
      const res = await signInApi.submit(trimmedToken)
      setResult(res)
      setHistory(prev => [{
        name: res.name,
        company: res.company,
        position: res.position,
        sign_in_time: res.sign_in_time,
        success: true
      }, ...prev].slice(0, 20))
      setToken('')
    } catch (err) {
      const detail = err.detail || '签到失败'
      setError(detail)
      setResult(null)
      setHistory(prev => [{
        name: '',
        error: detail,
        success: false
      }, ...prev].slice(0, 20))
    } finally {
      setSubmitting(false)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    handleSignIn(token)
  }

  const clearResult = () => {
    setResult(null)
    setError('')
    setToken('')
    inputRef.current?.focus()
  }

  return (
    <div className="sign-in-page">
      <div className="sign-in-container">
        <div className="sign-in-header">
          <h1>🎫 签到系统</h1>
          <p>请扫描二维码或手动输入签到码</p>
        </div>

        <form className="sign-in-form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            className="sign-in-input"
            placeholder="扫描二维码或输入签到码..."
            value={token}
            onChange={e => setToken(e.target.value)}
            disabled={submitting}
            autoFocus
          />
          <button
            type="submit"
            className="btn btn-primary sign-in-btn"
            disabled={submitting || !token.trim()}
          >
            {submitting ? '签到中...' : '签到'}
          </button>
        </form>

        {result && (
          <div className="sign-in-result success" onClick={clearResult}>
            <div className="result-icon">✅</div>
            <div className="result-message">{result.message}</div>
            <div className="result-detail">
              <div className="result-name">{result.name}</div>
              {result.company && <div className="result-company">{result.company}</div>}
              {result.position && <div className="result-position">{result.position}</div>}
            </div>
            <div className="result-time">
              {new Date(result.sign_in_time).toLocaleString('zh-CN')}
            </div>
          </div>
        )}

        {error && (
          <div className="sign-in-result error" onClick={clearResult}>
            <div className="result-icon">❌</div>
            <div className="result-message">{error}</div>
            <div className="result-hint">点击关闭</div>
          </div>
        )}

        {history.length > 0 && (
          <div className="sign-in-history">
            <h3>最近签到记录</h3>
            <div className="history-list">
              {history.map((item, index) => (
                <div key={index} className={`history-item ${item.success ? 'success' : 'failed'}`}>
                  <div className="history-status">{item.success ? '✅' : '❌'}</div>
                  <div className="history-info">
                    {item.success ? (
                      <>
                        <span className="history-name">{item.name}</span>
                        <span className="history-detail">{item.company} {item.position}</span>
                      </>
                    ) : (
                      <span className="history-error">{item.error}</span>
                    )}
                  </div>
                  {item.sign_in_time && (
                    <div className="history-time">
                      {new Date(item.sign_in_time).toLocaleTimeString('zh-CN')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SignInPage
