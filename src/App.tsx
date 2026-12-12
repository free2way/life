import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Compass, KeyRound, UserRound } from 'lucide-react';
import type { BirthInput } from './engine/types';
import { CelestialDial } from './components/CelestialDial';

const Workspace = lazy(() => import('./Workspace'));
const sessionEvent = 'xuanshu_session_change';
interface Session {
  user: { id: string; username: string };
  expires: number;
  demo: BirthInput;
}
type Action = 'login' | 'register' | 'logout';

function notifyTabs() {
  try { localStorage.setItem(sessionEvent, crypto.randomUUID()); } catch { /* Focus also checks the session. */ }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const requestId = useRef(0);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    const id = ++requestId.current;
    try {
      const response = await fetch('/api/session', { cache: 'no-store' });
      if (!response.ok && response.status !== 401) throw new Error();
      const next = response.ok ? await response.json() as Session : null;
      if (id === requestId.current) setSession(next);
    } catch {
      if (id === requestId.current) {
        setSession(null);
        setMessage('暂时无法连接账户服务，请稍后重试。');
      }
    } finally {
      if (id === requestId.current) setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === sessionEvent) {
        setSession(null);
        setChecking(true);
        void refresh();
      }
    };
    const onVisible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      requestId.current++;
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => { setSession(null); void refresh(); }, Math.max(0, session.expires - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session, refresh]);

  const submit = async (action: Action, fields = {}) => {
    if (busy.current) return;
    busy.current = true;
    ++requestId.current;
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(fields), cache: 'no-store',
      });
      if (action === 'logout' && response.status === 204) {
        setSession(null);
      } else {
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.user?.id || !data?.demo || !Number.isFinite(data?.expires)) {
          throw new Error(typeof data?.message === 'string' ? data.message : '账户服务暂时不可用，请稍后重试。');
        }
        setSession(data);
      }
      setMode('login');
      if (action === 'logout') window.scrollTo(0, 0);
      notifyTabs();
    } catch (error) {
      setMessage(error instanceof Error && !(error instanceof TypeError) ? error.message : '暂时无法连接账户服务，请重试。');
    } finally {
      busy.current = false;
      setChecking(false);
      setPending(false);
    }
  };
  const authenticate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (mode === 'register' && fields.get('password') !== fields.get('confirm')) {
      setMessage('两次输入的密码不同。');
      return;
    }
    void submit(mode, { username: fields.get('username'), password: fields.get('password') });
  };

  if (session) return <Suspense fallback={<div className="session-loading" role="status">正在打开工作台…</div>}>
    {message && <div className="auth-alert" role="alert">{message}</div>}
    <Workspace key={session.user.id} userId={session.user.id} username={session.user.username}
      demo={session.demo} onLogout={() => void submit('logout')} signingOut={pending}/>
  </Suspense>;

  return <main className="observatory entry-page">
    <div className="entry-brand observatory-brand"><span className="brand-device"><Compass size={32} strokeWidth={1}/></span>
      <span><strong>玄枢命理</strong><small>XUANSHU STUDIO</small></span></div>
    <div className="entry-layout">
      <section className="entry-intro"><div className="hero-kicker"><span/>BAZI ASTROLOGY</div>
        <h1>四柱八字<span>推演</span></h1>
        <p>以生辰定四柱，循干支察五行。</p>
        <CelestialDial/>
      </section>
      <section className="studio-panel entry-panel">
        {checking ? <p role="status">正在确认登录状态…</p> : <>
          <div className="panel-heading"><span className="panel-icon"><KeyRound/></span>
            <div><h2>{mode === 'login' ? '登录工作台' : '创建账户'}</h2><small>XUANSHU ACCOUNT</small></div></div>
          <div className="auth-tabs" aria-label="账户操作">{(['login','register'] as const).map(item =>
            <button type="button" key={item} aria-pressed={mode===item} disabled={pending}
              onClick={()=>{setMode(item);setMessage('');}}>{item==='login'?'登录':'注册'}</button>)}</div>
          <form key={mode} onSubmit={authenticate} className="account-form">
            <label>用户名<span><UserRound size={15}/><input name="username" required autoComplete="username" minLength={2} maxLength={32}
              placeholder={mode==='register'?'2–32 位中文、字母、数字、_ 或 -':'请输入用户名'}/></span></label>
            <label>密码<span><KeyRound size={15}/><input name="password" type="password" required minLength={mode==='register'?10:1} maxLength={128}
              autoComplete={mode==='register'?'new-password':'current-password'} placeholder={mode==='register'?'设置 10–128 位密码':'请输入密码'}/></span></label>
            {mode==='register' && <label>确认密码<span><KeyRound size={15}/><input name="confirm" type="password" required autoComplete="new-password" placeholder="请再次输入密码"/></span></label>}
            {message && <p className="form-error" role="alert">{message}</p>}
            <button className="calculate" disabled={pending}>{pending?'正在提交…':mode==='login'?'登录工作台':'注册并进入工作台'}<ArrowRight size={16}/></button>
          </form>
        </>}
      </section>
    </div>
  </main>;
}
