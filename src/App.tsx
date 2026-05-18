import React, { useState, useEffect } from 'react';
import { LayoutDashboard, FileEdit, TrendingUp, UserCircle, Moon, Sun, MessageSquare } from 'lucide-react';
import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import SavingsReport from './components/SavingsReport';
import Settings from './components/Settings';
import ProfileModal from './components/ProfileModal';
import Chatbot from './components/Chatbot';
import { useSolarViewModel } from './hooks/useSolarViewModel';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from './lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendEmailVerification } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, loading, error] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'log' | 'report' | 'settings' | 'assistant'>('dashboard');
  const [showProfile, setShowProfile] = useState(false);
  const vm = useSolarViewModel(user?.uid);
  
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const savedTheme = localStorage.getItem('suryashakti_theme');
    return (savedTheme as 'dark' | 'light') || 'dark';
  });

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        // Send a verification email right after account creation
        await sendEmailVerification(userCredential.user);
        alert("Account created successfully! A verification email has been sent to your inbox.");
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('theme-light');
      document.body.classList.remove('theme-dark', 'theme-standard');
    } else {
      document.body.classList.add('theme-dark');
      document.body.classList.remove('theme-light', 'theme-standard');
    }
    localStorage.setItem('suryashakti_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-theme-bg flex items-center justify-center text-theme-accent font-black uppercase tracking-widest relative overflow-hidden">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-32 h-32 bg-theme-accent rounded-full blur-[50px] opacity-20"
        />
        <span className="relative z-10 text-[20px] drop-shadow-[0_0_10px_var(--color-theme-accent)]">Initializing...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full max-w-[390px] h-full sm:h-[780px] bg-theme-bg flex items-center justify-center text-theme-text font-sans relative sm:rounded-[24px] overflow-hidden">
        {/* Animated Background Gradients */}
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[20%] -left-[20%] w-[140%] h-[140%] bg-[conic-gradient(from_90deg_at_50%_50%,rgba(255,215,0,0.05)_0%,var(--color-theme-bg)_50%,rgba(255,215,0,0.05)_100%)] pointer-events-none"
        ></motion.div>
        <motion.div 
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", bounce: 0.4, duration: 1 }}
          className="w-full p-6 bg-theme-surface/80 backdrop-blur-xl flex flex-col gap-6 border border-theme-border rounded-[24px] mx-4 relative z-10 shadow-2xl"
        >
          <div className="flex flex-col items-center">
            <motion.div 
              whileHover={{ rotate: 90, scale: 1.1 }}
              transition={{ duration: 0.5 }}
              className="w-16 h-16 bg-gradient-to-br from-[#FFF5B8] to-theme-accent flex items-center justify-center rounded-2xl mb-6 shadow-[0_0_30px_rgba(255,215,0,0.3)]"
            >
              <Sun className="text-[#593d00]" size={36} strokeWidth={2.5} />
            </motion.div>
            <h1 className="text-[32px] font-bold text-transparent bg-clip-text bg-gradient-to-r from-theme-accent to-[#FFF5B8] tracking-tight mb-1">
              {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-[11px] font-bold tracking-[0.3em] text-theme-text-muted mt-1 uppercase text-center">
              SuryaShakti Energy
            </p>
          </div>
          
          <form onSubmit={handleAuth} className="flex flex-col gap-4 mt-2">
            <div className="relative group">
              <label className="text-[10px] text-theme-accent font-bold mb-1.5 block tracking-wider uppercase transition-colors">Email Address</label>
              <input 
                type="email" 
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full bg-theme-bg/40 border border-theme-border rounded-[14px] px-5 py-3.5 text-theme-text text-[15px] focus:border-theme-accent focus:bg-theme-surface focus:outline-none transition-all duration-300 placeholder:text-theme-text-muted/50"
                placeholder="Enter credentials..."
                required
              />
            </div>
            <div className="relative group">
              <label className="text-[10px] text-theme-accent font-bold mb-1.5 block tracking-wider uppercase transition-colors">Password</label>
              <input 
                type="password" 
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full bg-theme-bg/40 border border-theme-border rounded-[14px] px-5 py-3.5 text-theme-text text-[15px] focus:border-theme-accent focus:bg-theme-surface focus:outline-none transition-all duration-300 placeholder:text-theme-text-muted/50"
                placeholder="Enter password..."
                required
              />
            </div>

            <AnimatePresence>
              {(error || authError) && (
                <motion.p 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-theme-red text-[11px] font-bold uppercase text-center bg-theme-red/10 border border-theme-red/20 py-2 rounded-lg"
                >
                  {authError || error?.message}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={authLoading}
              className="mt-4 w-full py-4 rounded-[14px] bg-gradient-to-r from-theme-accent to-[#FDE68A] text-[#2d1b00] text-[15px] font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(255,215,0,0.2)] hover:shadow-[0_0_30px_rgba(255,215,0,0.4)] disabled:opacity-50 disabled:pointer-events-none transition-all"
            >
              {authLoading ? 'Authenticating...' : (authMode === 'login' ? 'Sign In' : 'Create Account')}
            </motion.button>
          </form>

          <div className="text-center mt-1">
            <button 
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
              }}
              className="text-[13px] text-theme-text-muted hover:text-theme-accent transition-colors font-medium border-b border-transparent hover:border-theme-accent pb-0.5"
            >
              {authMode === 'login' ? 'New user? Create an account' : 'Already have an account? Sign In'}
            </button>
          </div>

          <div className="relative flex items-center py-4">
            <div className="flex-grow border-t border-theme-border/50"></div>
            <span className="flex-shrink-0 mx-4 text-theme-text-muted text-[10px] font-bold tracking-widest">OR</span>
            <div className="flex-grow border-t border-theme-border/50"></div>
          </div>

          <motion.button 
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.05)' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => signInWithRedirect(auth, new GoogleAuthProvider())}
            className="w-full flex items-center justify-center gap-3 bg-transparent border border-theme-border text-theme-text py-3.5 rounded-[14px] transition-colors text-[14px] font-bold"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col bg-theme-bg text-theme-text border border-theme-border relative overflow-hidden">
        {/* Subtle Background Glows */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-theme-accent/5 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-theme-accent/5 rounded-full blur-[120px] pointer-events-none"></div>

        {/* Header bar */}
        <div className="topbar flex justify-between items-start bg-transparent backdrop-blur-md border-b border-theme-border/50 z-20 px-5 pt-5 pb-3">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-[20px] font-black text-transparent bg-clip-text bg-gradient-to-r from-theme-accent to-[#FFF5B8] tracking-tighter flex items-center gap-2">
              <Sun className="text-theme-accent" size={24} strokeWidth={2.5} />
              SuryaShakti
            </h1>
            <div className="flex items-center gap-2 mt-1.5 ml-8">
              <div className="flex items-center gap-1.5 bg-theme-bg/40 px-2.5 py-1 rounded-full border border-theme-border">
                <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_5px_currentColor] ${vm.userProfile?.solarAppConnected ? 'bg-theme-success shadow-theme-success/50' : 'bg-theme-accent shadow-theme-accent/50'}`}></div>
                <span className="text-[9px] font-bold text-theme-text-muted uppercase tracking-widest">
                  {vm.userProfile?.solarAppConnected ? 'App Connected' : 'Manual Mode'}
                </span>
              </div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="flex gap-3 items-center text-theme-text-muted mt-1 shrink-0">
             <button onClick={toggleTheme} title="Toggle Theme" className="w-10 h-10 flex items-center justify-center rounded-full bg-theme-surface border border-theme-border hover:bg-theme-border hover:text-theme-text transition-all shadow-sm">
                 {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>
             <button onClick={() => setShowProfile(true)} title="Profile" className="w-10 h-10 flex items-center justify-center rounded-full bg-theme-surface border border-theme-border hover:bg-theme-border hover:text-theme-text transition-all shadow-sm overflow-hidden">
                 {vm.userProfile?.photoUrl ? (
                   <img src={vm.userProfile.photoUrl} alt="Profile" className="w-full h-full object-cover" />
                 ) : (
                   <UserCircle size={18} />
                 )}
             </button>
          </motion.div>
        </div>

        <AnimatePresence>
          {showProfile && <ProfileModal vm={vm} onClose={() => setShowProfile(false)} />}
        </AnimatePresence>

        {/* Content Area */}
        <div className="screen-content relative z-10">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="content-pad w-full">
                <Dashboard vm={vm} />
              </motion.div>
            )}
            {activeTab === 'log' && (
              <motion.div key="log" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="content-pad w-full">
                <InputForm vm={vm} />
              </motion.div>
            )}
            {activeTab === 'report' && (
              <motion.div key="report" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="content-pad w-full">
                <SavingsReport vm={vm} />
              </motion.div>
            )}
            {activeTab === 'settings' && (
              <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="content-pad w-full">
                <Settings vm={vm} />
              </motion.div>
            )}
            {activeTab === 'assistant' && (
              <motion.div key="assistant" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }} className="content-pad w-full h-full pb-[100px]">
                <Chatbot vm={vm} onNavigateToReport={() => setActiveTab('report')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Navigation */}
        <div className="absolute bottom-0 left-0 right-0 h-[80px] bg-theme-surface/90 backdrop-blur-xl border-t border-theme-border flex items-start pt-[10px] px-[8px] z-50">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'log', label: 'Log', icon: FileEdit },
            { id: 'report', label: 'Reports', icon: TrendingUp },
            { id: 'assistant', label: 'AI Chat', icon: MessageSquare },
            { 
              id: 'settings', 
              label: 'Settings', 
              icon: (props: any) => (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props}>
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              )
            }
          ].map((item) => (
            <motion.div 
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`flex-1 flex flex-col items-center gap-[4px] p-[4px_6px] rounded-[16px] transition-all cursor-pointer group relative`}
            >
              {activeTab === item.id && (
                <motion.div 
                  layoutId="navIndicator" 
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className="absolute inset-0 bg-theme-accent/10 rounded-[16px]" 
                />
              )}
              <div className={`p-[8px_16px] rounded-[12px] transition-colors relative z-10 ${activeTab === item.id ? 'bg-theme-accent text-theme-accent-text shadow-[0_0_15px_rgba(255,215,0,0.3)]' : 'text-theme-text-muted hover:text-theme-text'}`}>
                <item.icon size={20} strokeWidth={activeTab === item.id ? 3 : 2} />
              </div>
              <span className={`text-[10px] font-bold tracking-widest uppercase transition-colors relative z-10 ${activeTab === item.id ? 'text-theme-accent drop-shadow-[0_0_5px_currentColor]' : 'text-theme-text-muted hidden sm:block'}`}>{item.label}</span>
            </motion.div>
          ))}
        </div>
    </div>
  );
}
