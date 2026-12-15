import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuthStore, useErpCacheStore, useUIStore } from '@/stores';
import { animateThemeToggle } from '@/lib/theme-transition';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { ErpIcon } from '@/components/ErpIcon';
import naraCoreBlueLogo from '@/assets/logo/NaraCoreBlueLogo.png';
import naraCoreWhiteLogo from '@/assets/logo/NaraCoreWhiteLogo.png';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const devMode = useAuthStore((s) => s.devMode);
  const personas = useAuthStore((s) => s.personas);
  const signInSupabase = useAuthStore((s) => s.signInSupabase);
  const switchDevPersona = useAuthStore((s) => s.switchDevPersona);
  const invalidateCache = useErpCacheStore((s) => s.invalidate);

  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setFormError('Masukkan email korporat dan kata sandi Anda.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      invalidateCache();
      await signInSupabase(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Autentikasi gagal. Periksa kembali kredensial Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevLogin = async (role: string) => {
    setBusyRole(role);
    setFormError(null);
    try {
      invalidateCache();
      await switchDevPersona(role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal masuk dengan persona dev.');
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Brand & Animated Theme Toggle */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center p-1.5 shadow-xs">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={theme}
                src={theme === 'dark' ? naraCoreWhiteLogo : naraCoreBlueLogo}
                alt="Naracore ERP"
                width={28}
                height={28}
                initial={{ opacity: 0, scale: 0.84 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                transition={{ duration: 0.18 }}
                className="w-7 h-7 object-contain"
              />
            </AnimatePresence>
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-[-0.01em]">Naracore ERP</div>
            <div className="text-xs text-muted-foreground">Enterprise Resource Planning & Core Terminal</div>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => animateThemeToggle(toggleTheme, e)}
          aria-label={theme === 'dark' ? 'Aktifkan Light Mode' : 'Aktifkan Dark Mode'}
          className="h-9 px-3 rounded-xl border border-border bg-card text-foreground text-xs font-semibold flex items-center gap-2 hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <ErpIcon name={theme === 'dark' ? 'sun' : 'moon'} className="w-4 h-4" />
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </header>

      {/* Main Auth Grid */}
      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Primary Supabase Auth Form */}
        <Card className="lg:col-span-6 p-6 sm:p-7 rounded-2xl shadow-sm space-y-5">
          <div>
            <h1 className="text-[1.5rem] font-semibold tracking-[-0.02em] text-foreground m-0">
              Masuk ke Naracore ERP
            </h1>
            <p className="text-sm text-[var(--ink-secondary)] mt-1.5 mb-0">
              Gunakan akun korporat Supabase Auth Anda untuk mengakses modul operasional, Buku Besar (FI), dan Core Terminal sesuai otorisasi RBAC.
            </p>
          </div>

          {formError && (
            <Alert role="alert" variant="destructive">
              {formError}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="auth-email">Email Korporat</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@perusahaan.co.id"
                className="h-10 rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="auth-password">Kata Sandi</Label>
              <div className="relative flex items-center">
                <Input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="h-10 pr-11 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ErpIcon name={showPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" disabled={submitting} className="w-full h-11 rounded-xl">
              {submitting ? 'Memverifikasi Sesi...' : 'Masuk dengan Supabase Auth'}
            </Button>
          </form>
        </Card>

        {/* Right: Local Dev RBAC Quick Login (shown only when DEV_MODE=true) */}
        <section className="lg:col-span-6 space-y-4">
          {devMode && personas.length > 0 ? (
            <Card className="p-6 rounded-2xl shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-semibold text-foreground m-0">
                  Akses Cepat Persona RBAC (Mode Dev Lokal)
                </h2>
                <p className="text-xs text-[var(--ink-secondary)] mt-1 mb-0">
                  Backend berjalan dengan <span className="font-mono-num">DEV_MODE=true</span>. Pilih salah satu peran berikut untuk langsung menguji hak akses modul dan terminal.
                </p>
              </div>

              <div className="space-y-2">
                {personas.map((p) => {
                  const isBusy = busyRole === p.role;
                  const isAdmin = p.role === 'SYSADMIN';
                  return (
                    <button
                      key={p.role}
                      type="button"
                      disabled={busyRole !== null}
                      onClick={() => void handleDevLogin(p.role)}
                      className="w-full p-3.5 rounded-xl border border-border bg-muted/60 hover:bg-accent hover:border-[var(--accent-border)] text-left flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground">{p.full_name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-card border border-border font-mono-num text-xs font-semibold text-foreground">
                            {p.role}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 truncate">
                          {p.email} | {p.department} ({p.branch_code})
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-primary shrink-0">
                        {isBusy ? 'Masuk...' : isAdmin ? 'Full + CMD' : 'Masuk'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          ) : (
            <Card className="p-6 rounded-2xl shadow-sm space-y-3">
              <h2 className="text-base font-semibold text-foreground m-0">
                Informasi Akses Korporasi
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] m-0 leading-relaxed">
                Autentikasi terhubung langsung ke Supabase Auth. Hubungi tim IT Basis apabila akun Anda belum memiliki peran RBAC pada tabel <span className="font-mono-num">m_user_roles</span>.
              </p>
            </Card>
          )}
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2 pt-2">
        <span>Naracore Enterprise Resource Planning</span>
      </footer>
    </div>
  );
};

export default LoginPage;
