'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { 
  Plus, LogOut, CheckCircle, Circle, Trash2, Loader2, 
  Edit2, Calendar, Clock, X, Check, Sparkles, ArrowRight,
  Zap, Shield, Cloud, Users
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { uk } from 'date-fns/locale'

export default function Home() {
  const [todos, setTodos] = useState<any[]>([])
  const [newTask, setNewTask] = useState('')
  const [newDueDate, setNewDueDate] = useState('')
  const [newDueTime, setNewDueTime] = useState('')
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTask, setEditTask] = useState('')
  const [editDueDate, setEditDueDate] = useState('')
  const [editDueTime, setEditDueTime] = useState('')
  const [showTodos, setShowTodos] = useState(false)
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  async function checkUser() {
    const { data } = await supabase.auth.getUser()
    if (data?.user) {
      setUser(data.user)
      await loadTodos()
      setShowTodos(true)
    }
    setLoading(false)
  }

  async function loadTodos() {
    const { data } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setTodos(data)
  }

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setTodos([])
    setShowTodos(false)
  }

  async function addTodo() {
    if (!newTask.trim() || !user || adding) return
    
    setAdding(true)
    const taskText = newTask
    const dueDate = newDueDate || null
    const dueTime = newDueTime || null
    
    const tempId = Date.now()
    const newTodo = {
      id: tempId,
      task: taskText,
      user_id: user.id,
      is_complete: false,
      due_date: dueDate,
      due_time: dueTime,
      created_at: new Date().toISOString(),
      _temp: true
    }
    setTodos(prev => [newTodo, ...prev])
    setNewTask('')
    setNewDueDate('')
    setNewDueTime('')

    try {
      const { data, error } = await supabase
        .from('todos')
        .insert({
          task: taskText,
          user_id: user.id,
          due_date: dueDate,
          due_time: dueTime,
        })
        .select()
        .single()

      if (error) throw error
      
      setTodos(prev => prev.map(t => 
        t.id === tempId ? { ...data, _temp: false } : t
      ))
    } catch (error) {
      setTodos(prev => prev.filter(t => t.id !== tempId))
      alert('Помилка при додаванні')
    } finally {
      setAdding(false)
    }
  }

  async function deleteTodo(id: number) {
    if (!confirm('Видалити завдання?')) return
    
    setTodos(prev => prev.filter(t => t.id !== id))
    
    try {
      await supabase.from('todos').delete().eq('id', id)
    } catch (error) {
      await loadTodos()
      alert('Помилка при видаленні')
    }
  }

  async function toggleTodo(id: number, isComplete: boolean) {
    setTodos(prev => prev.map(t => 
      t.id === id ? { ...t, is_complete: !isComplete } : t
    ))

    try {
      await supabase
        .from('todos')
        .update({ is_complete: !isComplete })
        .eq('id', id)
    } catch (error) {
      await loadTodos()
      alert('Помилка при оновленні')
    }
  }

  async function saveEdit(id: number) {
    if (!editTask.trim()) return
    
    setTodos(prev => prev.map(t => 
      t.id === id ? { 
        ...t, 
        task: editTask, 
        due_date: editDueDate || null,
        due_time: editDueTime || null
      } : t
    ))
    cancelEdit()

    try {
      await supabase
        .from('todos')
        .update({
          task: editTask,
          due_date: editDueDate || null,
          due_time: editDueTime || null,
        })
        .eq('id', id)
    } catch (error) {
      await loadTodos()
      alert('Помилка при збереженні')
    }
  }

  function startEdit(todo: any) {
    setEditingId(todo.id)
    setEditTask(todo.task)
    setEditDueDate(todo.due_date || '')
    setEditDueTime(todo.due_time || '')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditTask('')
    setEditDueDate('')
    setEditDueTime('')
  }

  function formatCreatedAt(date: string) {
    if (!date) return ''
    try {
      const parsed = parseISO(date)
      const now = new Date()
      const diff = now.getTime() - parsed.getTime()
      const minutes = Math.floor(diff / 60000)
      const hours = Math.floor(diff / 3600000)
      const days = Math.floor(diff / 86400000)

      if (minutes < 1) return 'Щойно'
      if (minutes < 60) return `${minutes} хв тому`
      if (hours < 24) return `${hours} год тому`
      if (days < 7) return `${days} дн тому`
      return format(parsed, 'dd MMM yyyy', { locale: uk })
    } catch {
      return ''
    }
  }

  function formatDate(date: string) {
    if (!date) return 'Без дати'
    try {
      return format(parseISO(date), 'dd MMM yyyy', { locale: uk })
    } catch {
      return date
    }
  }

  function formatTime(time: string) {
    if (!time) return ''
    return time.slice(0, 5)
  }

  function isOverdue(todo: any) {
    if (todo.is_complete) return false
    if (!todo.due_date) return false
    const now = new Date()
    const dueDateTime = new Date(`${todo.due_date}T${todo.due_time || '23:59'}`)
    return dueDateTime < now
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader2 size={48} style={styles.spinner} />
        <p>Завантаження...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div style={styles.landingContainer}>
        <div style={styles.landingContent}>
          <div style={styles.landingHeader}>
            <div style={styles.landingLogo}>
              <span style={styles.logoEmoji}>📝</span>
              <span style={styles.logoText}>TaskManager</span>
            </div>
            <button onClick={() => router.push('/login')} style={styles.landingLoginButton}>
              Увійти
              <ArrowRight size={18} />
            </button>
          </div>

          <div style={styles.heroSection}>
            <h1 style={styles.heroTitle}>
              Керуйте своїми <br />
              <span style={styles.heroGradient}>завданнями</span> ефективно
            </h1>
            <p style={styles.heroSubtitle}>
              Простий та зручний менеджер завдань з підтримкою дат, 
              часу та миттєвим оновленням
            </p>
            <button onClick={() => router.push('/login')} style={styles.heroButton}>
              Почати безкоштовно
              <ArrowRight size={20} />
            </button>
          </div>

          <div style={styles.featuresGrid}>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}><Zap size={24} color="#1a1a1a" /></div>
              <h3 style={styles.featureTitle}>Миттєва робота</h3>
              <p style={styles.featureDesc}>{"Завдання з'являються одразу, без затримок"}</p>
            </div>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}><Shield size={24} color="#1a1a1a" /></div>
              <h3 style={styles.featureTitle}>Безпечний вхід</h3>
              <p style={styles.featureDesc}>Вхід через email з підтвердженням</p>
            </div>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}><Cloud size={24} color="#1a1a1a" /></div>
              <h3 style={styles.featureTitle}>Хмарне сховище</h3>
              <p style={styles.featureDesc}>Всі дані зберігаються в Supabase</p>
            </div>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}><Users size={24} color="#1a1a1a" /></div>
              <h3 style={styles.featureTitle}>Особисті завдання</h3>
              <p style={styles.featureDesc}>Кожен бачить лише свої завдання</p>
            </div>
          </div>

          <div style={styles.landingFooter}>
            <p>© 2026 TaskManager. Всі права захищено</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .todo-item {
          animation: slideIn 0.25s ease-out;
          background: #fdf2f6 !important;
        }
        .todo-item:hover {
          background: #fdf2f6 !important;
        }
        .add-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(249, 168, 212, 0.4);
        }
        .icon-btn:hover {
          opacity: 1 !important;
          transform: scale(1.1);
        }
        .logout-btn:hover {
          background: #f3d6e0 !important;
        }
      `}</style>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>📝 Мої завдання</h1>
            <p style={styles.userEmail}>{user.email}</p>
          </div>
          <button onClick={signOut} style={styles.logoutButton} className="logout-btn">
            <LogOut size={18} />
            Вийти
          </button>
        </div>

        <div style={styles.inputContainer}>
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Що потрібно зробити?"
            style={styles.input}
            onKeyPress={(e) => e.key === 'Enter' && addTodo()}
          />
          <input
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            style={styles.dateInput}
          />
          <input
            type="time"
            value={newDueTime}
            onChange={(e) => setNewDueTime(e.target.value)}
            style={styles.timeInput}
          />
          <button onClick={addTodo} style={styles.addButton} disabled={adding} className="add-btn">
            {adding ? <Loader2 size={20} style={styles.spinnerSmall} /> : <Plus size={20} />}
            Додати
          </button>
        </div>

        {todos.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
            {[
              { key: 'all', label: 'Усі' },
              { key: 'active', label: 'Активні' },
              { key: 'completed', label: 'Виконані' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as 'all' | 'active' | 'completed')}
                style={{
                  padding: '6px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: filter === tab.key ? '#1a1a1a' : '#fdf2f6',
                  color: filter === tab.key ? 'white' : '#8a7178',
                  transition: 'all 0.2s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {(() => {
          const filteredTodos = todos.filter((t) => {
            if (filter === 'active') return !t.is_complete
            if (filter === 'completed') return t.is_complete
            return true
          })

          if (todos.length === 0) {
            return (
              <div style={styles.emptyState}>
                <p>🎉 Немає завдань</p>
                <p style={styles.emptySub}>Додайте перше завдання вище!</p>
              </div>
            )
          }

          if (filteredTodos.length === 0) {
            return (
              <div style={styles.emptyState}>
                <p>Немає завдань у цій категорії</p>
              </div>
            )
          }

          return (
          <ul style={styles.list}>
            {filteredTodos.map((todo) => (
              <li key={todo.id} className="todo-item" style={{
                ...styles.listItem,
                borderLeft: isOverdue(todo) ? '4px solid #1a1a1a' : '4px solid transparent',
                opacity: todo._temp ? 0.6 : 1,
              }}>
                {editingId === todo.id ? (
                  <div style={styles.editContainer}>
                    <input
                      type="text"
                      value={editTask}
                      onChange={(e) => setEditTask(e.target.value)}
                      style={styles.editInput}
                      autoFocus
                    />
                    <input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      style={styles.dateInput}
                    />
                    <input
                      type="time"
                      value={editDueTime}
                      onChange={(e) => setEditDueTime(e.target.value)}
                      style={styles.timeInput}
                    />
                    <button onClick={() => saveEdit(todo.id)} style={styles.saveButton}>
                      <Check size={18} />
                    </button>
                    <button onClick={cancelEdit} style={styles.cancelButton}>
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={styles.todoContent} onClick={() => toggleTodo(todo.id, todo.is_complete)}>
                      {todo.is_complete ? (
                        <CheckCircle size={22} color="#1a1a1a" />
                      ) : (
                        <Circle size={22} color="#c9a0ad" />
                      )}
                      <div style={styles.todoTextContainer}>
                        <div style={styles.todoHeader}>
                          <span style={{
                            ...styles.todoText,
                            textDecoration: todo.is_complete ? 'line-through' : 'none',
                            color: '#1a1a1a'
                          }}>
                            {todo.task}
                          </span>
                          <span style={styles.createdAt}>
                            <Sparkles size={12} />
                            {formatCreatedAt(todo.created_at)}
                          </span>
                        </div>
                        {(todo.due_date || todo.due_time) && (
                          <div style={styles.metaContainer}>
                            {todo.due_date && (
                              <span style={{
                                ...styles.metaText,
                                color: isOverdue(todo) ? '#1a1a1a' : '#8a7178'
                              }}>
                                <Calendar size={14} />
                                {formatDate(todo.due_date)}
                              </span>
                            )}
                            {todo.due_time && (
                              <span style={styles.metaText}>
                                <Clock size={14} />
                                {formatTime(todo.due_time)}
                              </span>
                            )}
                            {isOverdue(todo) && (
                              <span style={styles.overdueBadge}>Прострочено!</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={styles.actions}>
                      <button onClick={() => startEdit(todo)} style={styles.editButton} className="icon-btn">
                        <Edit2 size={18} color="#1a1a1a" />
                      </button>
                      <button onClick={() => deleteTodo(todo.id)} style={styles.deleteButton} className="icon-btn">
                        <Trash2 size={18} color="#1a1a1a" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
          )
        })()}

        {todos.length > 0 && (
          <div style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid #f3d6e0',
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              fontSize: '13px',
              color: '#5c4750',
              marginBottom: '8px',
            }}>
              <span style={{ fontWeight: 600 }}>Прогрес виконання</span>
              <span>
                <span style={{ fontWeight: 700, color: '#1a1a1a', fontSize: '14px' }}>
                  {todos.filter(t => t.is_complete).length} з {todos.length}
                </span>
                {' '}
                <span style={{ color: '#8a7178' }}>
                  ({Math.round((todos.filter(t => t.is_complete).length / todos.length) * 100)}%)
                </span>
              </span>
            </div>
            <div style={{
              width: '100%',
              height: '10px',
              background: '#fdf2f6',
              borderRadius: '6px',
              overflow: 'hidden',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)',
            }}>
              <div style={{
                width: `${(todos.filter(t => t.is_complete).length / todos.length) * 100}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #f9a8d4 0%, #1a1a1a 100%)',
                borderRadius: '6px',
                transition: 'width 0.4s ease',
              }} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const styles: { [key: string]: React.CSSProperties } = {
  landingContainer: {
    minHeight: '100vh',
    background: 'white',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  landingContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '20px 40px',
  },
  landingHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 0',
    borderBottom: '1px solid #f1f5f9',
  },
  landingLogo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '24px',
    fontWeight: '700',
  },
  logoEmoji: {
    fontSize: '28px',
  },
  logoText: {
    color: '#1a1a1a',
  },
  landingLoginButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 24px',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.1s, box-shadow 0.2s',
  },
  heroSection: {
    textAlign: 'center',
    padding: '60px 0 40px 0',
  },
  heroTitle: {
    fontSize: '48px',
    fontWeight: '800',
    color: '#1a1a1a',
    lineHeight: '1.2',
    marginBottom: '16px',
  },
  heroGradient: {
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  heroSubtitle: {
    fontSize: '18px',
    color: '#64748b',
    maxWidth: '600px',
    margin: '0 auto 32px auto',
    lineHeight: '1.6',
  },
  heroButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    padding: '16px 40px',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '14px',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.1s, box-shadow 0.2s',
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '24px',
    padding: '40px 0',
  },
  featureCard: {
    background: '#fdf2f6',
    borderRadius: '16px',
    padding: '24px',
    textAlign: 'center',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  featureIcon: {
    width: '52px',
    height: '52px',
    background: 'white',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px auto',
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
  },
  featureTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: '6px',
  },
  featureDesc: {
    fontSize: '14px',
    color: '#94a3b8',
    margin: 0,
  },
  landingFooter: {
    textAlign: 'center',
    padding: '32px 0',
    color: '#94a3b8',
    fontSize: '14px',
    borderTop: '1px solid #f1f5f9',
    marginTop: '20px',
  },
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  card: {
    background: 'white',
    borderRadius: '24px',
    padding: '40px',
    maxWidth: '800px',
    width: '100%',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '30px',
  },
  title: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1a1a1a',
    margin: 0,
  },
  userEmail: {
    fontSize: '14px',
    color: '#94a3b8',
    margin: '4px 0 0 0',
  },
  logoutButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    background: '#fdf2f6',
    border: 'none',
    borderRadius: '10px',
    color: '#64748b',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  inputContainer: {
    display: 'flex',
    gap: '10px',
    marginBottom: '30px',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  input: {
    flex: '2',
    minWidth: '200px',
    padding: '12px 16px',
    border: '2px solid #f3d6e0',
    borderRadius: '12px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.2s',
    color: '#1a1a1a',
    backgroundColor: 'white',
  },
  dateInput: {
    flex: '0.8',
    minWidth: '140px',
    padding: '12px 16px',
    border: '2px solid #f3d6e0',
    borderRadius: '12px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.2s',
    color: '#1a1a1a',
    backgroundColor: 'white',
    cursor: 'pointer',
  },
  timeInput: {
    flex: '0.6',
    minWidth: '120px',
    padding: '12px 16px',
    border: '2px solid #f3d6e0',
    borderRadius: '12px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.2s',
    color: '#1a1a1a',
    backgroundColor: 'white',
    cursor: 'pointer',
  },
  addButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.1s, box-shadow 0.2s',
    whiteSpace: 'nowrap',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    marginBottom: '8px',
    background: '#fdf2f6',
    borderRadius: '12px',
    transition: 'background 0.2s',
    gap: '12px',
  },
  todoContent: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    flex: 1,
    cursor: 'pointer',
    minWidth: 0,
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  todoTextContainer: {
    flex: 1,
    minWidth: 0,
  },
  todoHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  todoText: {
    fontSize: '16px',
    transition: 'color 0.2s',
    wordBreak: 'break-word',
    flex: 1,
  },
  createdAt: {
    fontSize: '11px',
    color: '#94a3b8',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    whiteSpace: 'nowrap',
  },
  metaContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '4px',
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: '12px',
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  overdueBadge: {
    fontSize: '11px',
    background: '#1a1a1a',
    color: 'white',
    padding: '2px 8px',
    borderRadius: '6px',
    fontWeight: '600',
  },
  actions: {
    display: 'flex',
    gap: '6px',
    flexShrink: 0,
  },
  editButton: {
    background: 'none',
    border: 'none',
    padding: '4px',
    cursor: 'pointer',
    opacity: 0.5,
    transition: 'opacity 0.2s',
  },
  deleteButton: {
    background: 'none',
    border: 'none',
    padding: '4px',
    cursor: 'pointer',
    opacity: 0.5,
    transition: 'opacity 0.2s',
  },
  editContainer: {
    display: 'flex',
    gap: '8px',
    flex: 1,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  editInput: {
    flex: 2,
    minWidth: '120px',
    padding: '8px 12px',
    border: '2px solid #1a1a1a',
    borderRadius: '8px',
    fontSize: '16px',
    outline: 'none',
    color: '#1a1a1a',
    backgroundColor: 'white',
  },
  saveButton: {
    background: '#1a1a1a',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    transition: 'background 0.2s',
  },
  cancelButton: {
    background: '#c9a0ad',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    transition: 'background 0.2s',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 0',
    color: '#94a3b8',
  },
  emptySub: {
    fontSize: '14px',
    marginTop: '4px',
  },
  footer: {
    marginTop: '20px',
    paddingTop: '20px',
    borderTop: '2px solid #f1f5f9',
    fontSize: '14px',
    color: '#94a3b8',
    textAlign: 'center',
  },
  loadingContainer: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    color: 'white',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
  spinnerSmall: {
    animation: 'spin 1s linear infinite',
  },
}
