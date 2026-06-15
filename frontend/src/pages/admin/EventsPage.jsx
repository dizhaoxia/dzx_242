import { useState, useEffect } from 'react'
import { eventApi } from '../../services/api.js'
import { formatDate } from '../../utils/validators.js'

function EventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    start_time: '',
    end_time: '',
    location: ''
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchEvents = async () => {
    try {
      const result = await eventApi.list()
      setEvents(result.data || [])
    } catch (err) {
      setError('获取活动列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const handleOpenModal = (event = null) => {
    if (event) {
      setEditingEvent(event)
      setFormData({
        name: event.name,
        description: event.description || '',
        start_time: event.start_time ? event.start_time.slice(0, 16) : '',
        end_time: event.end_time ? event.end_time.slice(0, 16) : '',
        location: event.location || ''
      })
    } else {
      setEditingEvent(null)
      setFormData({
        name: '',
        description: '',
        start_time: '',
        end_time: '',
        location: ''
      })
    }
    setError('')
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingEvent(null)
    setFormData({
      name: '',
      description: '',
      start_time: '',
      end_time: '',
      location: ''
    })
    setError('')
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (editingEvent) {
        await eventApi.update(editingEvent.id, formData)
      } else {
        await eventApi.create(formData)
      }
      await fetchEvents()
      handleCloseModal()
    } catch (err) {
      setError(err.message || '保存失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('确定要删除这个活动吗？')) return
    try {
      await eventApi.delete(id)
      await fetchEvents()
    } catch (err) {
      setError('删除失败，请稍后重试')
    }
  }

  const handleSetCurrent = async (id) => {
    try {
      await eventApi.setCurrent(id)
      await fetchEvents()
    } catch (err) {
      setError('设置失败，请稍后重试')
    }
  }

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>
  }

  return (
    <div>
      <div className="admin-header">
        <h1>活动管理</h1>
        <button 
          className="btn btn-primary" 
          style={{ width: 'auto', padding: '10px 20px' }}
          onClick={() => handleOpenModal()}
        >
          + 创建活动
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="admin-card">
        <table className="table">
          <thead>
            <tr>
              <th>活动名称</th>
              <th>地点</th>
              <th>开始时间</th>
              <th>结束时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  暂无活动数据
                </td>
              </tr>
            ) : (
              events.map(event => (
                <tr key={event.id}>
                  <td style={{ fontWeight: 600 }}>{event.name}</td>
                  <td>{event.location || '-'}</td>
                  <td>{formatDate(event.start_time)}</td>
                  <td>{formatDate(event.end_time)}</td>
                  <td>
                    {event.status === 'active' ? (
                      <span className="badge badge-active">当前活动</span>
                    ) : (
                      <span className="badge badge-inactive">未启用</span>
                    )}
                  </td>
                  <td>
                    <button 
                      className="action-btn action-btn-edit"
                      onClick={() => handleOpenModal(event)}
                    >
                      编辑
                    </button>
                    {event.status !== 'active' && (
                      <button 
                        className="action-btn action-btn-primary"
                        onClick={() => handleSetCurrent(event.id)}
                      >
                        设为当前
                      </button>
                    )}
                    <button 
                      className="action-btn action-btn-delete"
                      onClick={() => handleDelete(event.id)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal" onClick={handleCloseModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingEvent ? '编辑活动' : '创建活动'}</h2>
              <button className="close-btn" onClick={handleCloseModal}>&times;</button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">活动名称 *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">活动描述</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="form-input"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label className="form-label">开始时间</label>
                <input
                  type="datetime-local"
                  name="start_time"
                  value={formData.start_time}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">结束时间</label>
                <input
                  type="datetime-local"
                  name="end_time"
                  value={formData.end_time}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">活动地点</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? '保存中...' : '保存'}
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={handleCloseModal}
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default EventsPage
