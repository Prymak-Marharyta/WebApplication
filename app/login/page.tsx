'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Mail, ArrowLeft, Sparkles } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      setError('Введіть email')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) throw error

      setMessage(` Лист надіслано на ${email}\n\nПерейдіть за посиланням у листі`)
      setEmail('')
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Кнопка назад */}
        <button onClick={() => router.push('/')} style={styles.backButton}>
          <ArrowLeft size={20} />
          На головну
        </button>

        {/* Логотип */}
        <div style={styles.logoContainer}>
          <div style={styles.logo}>📝</div>
          <h1 style={styles.title}>Менеджер завдань</h1>
          <p style={styles.subtitle}>Увійдіть, щоб продовжити</p>
        </div>

        {/* Форма входу */}
        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email</label>
            <div style={styles.inputWrapper}>
              <Mail size={20} style={styles.inputIcon} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                style={styles.input}
                disabled={loading}
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div style={styles.errorBox}>
              {error}
            </div>
          )}

          {message && (
            <div style={styles.messageBox}>
              {message}
            </div>
          )}

          <button
            type="submit"
            style={styles.loginButton}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={20} style={styles.spinner} />
                Надсилання...
              </>
            ) : (
              <>
                <Mail size={20} />
                Увійти через Email
              </>
            )}
          </button>

          <p style={styles.hint}>
            <Sparkles size={14} />
            Ми надішлемо вам посилання для входу на пошту
          </p>
        </form>
      </div>
    </div>
  )
}

const styles: { [key: string]: React.CSSProperties } = {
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
    padding: '48px',
    maxWidth: '440px',
    width: '100%',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    position: 'relative',
  },
  backButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'none',
    border: 'none',
    color: '#94a3b8',
    fontSize: '14px',
    cursor: 'pointer',
    padding: '0',
    marginBottom: '24px',
    transition: 'color 0.2s',
  },
  logoContainer: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  logo: {
    fontSize: '48px',
    marginBottom: '8px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1a1a1a',
    margin: 0,
  },
  subtitle: {
    color: '#94a3b8',
    margin: '4px 0 0 0',
    fontSize: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#1a1a1a',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '14px',
    color: '#c9a0ad',
  },
  input: {
    width: '100%',
    padding: '14px 14px 14px 44px',
    border: '2px solid #f3d6e0',
    borderRadius: '12px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    color: '#1a1a1a',
    backgroundColor: 'white',
  },
  errorBox: {
    padding: '12px 16px',
    background: '#fdf2f6',
    border: '1px solid #f3d6e0',
    borderRadius: '10px',
    color: '#1a1a1a',
    fontSize: '14px',
    whiteSpace: 'pre-line',
  },
  messageBox: {
    padding: '12px 16px',
    background: '#fdf2f6',
    border: '1px solid #f9a8d4',
    borderRadius: '10px',
    color: '#1a1a1a',
    fontSize: '14px',
    whiteSpace: 'pre-line',
  },
  loginButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '14px',
    background: 'linear-gradient(135deg, #f9a8d4 0%, #1a1a1a 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.1s, box-shadow 0.2s',
    marginTop: '4px',
  },
  hint: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '13px',
    color: '#94a3b8',
    margin: 0,
    textAlign: 'center',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
}
