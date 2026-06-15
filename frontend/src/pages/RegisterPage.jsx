import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { registrationApi } from '../services/api.js'
import { validatePhone, validateEmail, validateRequired, INDUSTRIES } from '../utils/validators.js'

function RegisterPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [checkingPhone, setCheckingPhone] = useState(false)
  const [checkingEmail, setCheckingEmail] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    company: '',
    position: '',
    industry: ''
  })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  const validateField = async (name, value) => {
    if (name === 'name' && !validateRequired(value)) {
      return '请输入姓名'
    }
    if (name === 'mobile') {
      if (!validateRequired(value)) return '请输入手机号'
      if (!validatePhone(value)) return '手机号格式不正确'
      setCheckingPhone(true)
      try {
        const result = await registrationApi.checkUnique('mobile', value)
        if (result.exists) return '该手机号已报名'
      } catch (e) {
        console.error('Phone check error:', e)
      } finally {
        setCheckingPhone(false)
      }
    }
    if (name === 'email') {
      if (!validateRequired(value)) return '请输入邮箱'
      if (!validateEmail(value)) return '邮箱格式不正确'
      setCheckingEmail(true)
      try {
        const result = await registrationApi.checkUnique('email', value)
        if (result.exists) return '该邮箱已报名'
      } catch (e) {
        console.error('Email check error:', e)
      } finally {
        setCheckingEmail(false)
      }
    }
    if (name === 'company' && !validateRequired(value)) {
      return '请输入公司名称'
    }
    if (name === 'position' && !validateRequired(value)) {
      return '请输入职位'
    }
    if (name === 'industry' && !validateRequired(value)) {
      return '请选择行业'
    }
    return ''
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setError('')
  }

  const handleBlur = async (e) => {
    const { name, value } = e.target
    setTouched(prev => ({ ...prev, [name]: true }))
    const errorMsg = await validateField(name, value)
    setErrors(prev => ({ ...prev, [name]: errorMsg }))
  }

  const validateForm = async () => {
    const newErrors = {}
    let isValid = true
    
    for (const field of Object.keys(formData)) {
      const errorMsg = await validateField(field, formData[field])
      if (errorMsg) {
        newErrors[field] = errorMsg
        isValid = false
      }
    }
    
    setErrors(newErrors)
    setTouched(Object.keys(formData).reduce((acc, key) => ({ ...acc, [key]: true }), {}))
    return isValid
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const isFormValid = await validateForm()
    if (!isFormValid) return
    
    setLoading(true)
    try {
      const result = await registrationApi.create(formData)
      navigate('/success', { state: { registration: result.data } })
    } catch (err) {
      setError(err.message || '提交失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const getInputClass = (field) => {
    return `form-input ${touched[field] && errors[field] ? 'error' : ''}`
  }

  return (
    <div className="container" style={{ paddingTop: '40px' }}>
      <div className="card">
        <h1 className="title">会议报名注册</h1>
        <p className="subtitle">请填写以下信息完成报名</p>
        
        {error && <div className="alert alert-error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">姓名 *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('name')}
              placeholder="请输入您的姓名"
            />
            {touched.name && errors.name && (
              <div className="error-message">{errors.name}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">手机号 *</label>
            <input
              type="tel"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('mobile')}
              placeholder="请输入11位手机号"
            />
            {checkingPhone && <div className="error-message">正在校验...</div>}
            {!checkingPhone && touched.mobile && errors.mobile && (
              <div className="error-message">{errors.mobile}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">邮箱 *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('email')}
              placeholder="请输入您的邮箱地址"
            />
            {checkingEmail && <div className="error-message">正在校验...</div>}
            {!checkingEmail && touched.email && errors.email && (
              <div className="error-message">{errors.email}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">公司 *</label>
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('company')}
              placeholder="请输入您的公司名称"
            />
            {touched.company && errors.company && (
              <div className="error-message">{errors.company}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">职位 *</label>
            <input
              type="text"
              name="position"
              value={formData.position}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('position')}
              placeholder="请输入您的职位"
            />
            {touched.position && errors.position && (
              <div className="error-message">{errors.position}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">行业 *</label>
            <select
              name="industry"
              value={formData.industry}
              onChange={handleChange}
              onBlur={handleBlur}
              className={getInputClass('industry')}
            >
              <option value="">请选择您所在的行业</option>
              {INDUSTRIES.map(industry => (
                <option key={industry} value={industry}>{industry}</option>
              ))}
            </select>
            {touched.industry && errors.industry && (
              <div className="error-message">{errors.industry}</div>
            )}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading || checkingPhone || checkingEmail}
          >
            {loading ? '提交中...' : '提交报名'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default RegisterPage
