import { useState } from 'react';
import { supabase } from '../lib/supabase';

export const Login = ({ onLogin }: { onLogin: () => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (isLogin) {
      // ⭐ LOGGA IN
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          setMessageType('error');
          setMessage('❌ Fel e-post eller lösenord. Försök igen!');
        } else if (error.message.includes('Email not confirmed')) {
          setMessageType('error');
          setMessage('📧 Du måste verifiera din e-post först. Kolla din inkorg (och skräppost)!');
          
          const { error: resendError } = await supabase.auth.resend({
            type: 'signup',
            email: email,
          });
          if (!resendError) {
            setMessage('📧 Ett nytt verifieringsmail har skickats! Kolla din inkorg.');
          }
        } else {
          setMessageType('error');
          setMessage(`❌ ${error.message}`);
        }
      } else {
        if (!data.user?.email_confirmed_at) {
          setMessageType('error');
          setMessage('📧 Du måste verifiera din e-post först. Kolla din inkorg!');
          setLoading(false);
          return;
        }
        onLogin();
      }
    } else {
      // ⭐ REGISTRERA NY ANVÄNDARE - VALIDERA FÄLT
      
      // Validera förnamn
      if (!firstName.trim()) {
        setMessageType('error');
        setMessage('❌ Ange ditt förnamn');
        setLoading(false);
        return;
      }
      
      // Validera efternamn
      if (!lastName.trim()) {
        setMessageType('error');
        setMessage('❌ Ange ditt efternamn');
        setLoading(false);
        return;
      }
      
      // Validera att lösenorden matchar
      if (password !== confirmPassword) {
        setMessageType('error');
        setMessage('❌ Lösenorden matchar inte!');
        setLoading(false);
        return;
      }
      
      // Validera lösenordslängd
      if (password.length < 6) {
        setMessageType('error');
        setMessage('❌ Lösenordet måste vara minst 6 tecken långt.');
        setLoading(false);
        return;
      }

      try {
        // ⭐ REGISTRERA ANVÄNDARE
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
           emailRedirectTo: window.location.origin + '/dashboard',
            data: {
              full_name: `${firstName.trim()} ${lastName.trim()}`,
            }
          }
        });

        if (error) {
          console.error('Signup error:', error);
          
          if (error.message.includes('already registered')) {
            setMessageType('error');
            setMessage('❌ Denna e-post är redan registrerad. Logga in istället!');
          } else if (error.message.includes('Database error')) {
            setMessageType('error');
            setMessage('❌ Ett databasfel uppstod. Försök igen om en stund.');
          } else {
            setMessageType('error');
            setMessage(`❌ ${error.message}`);
          }
        } else {
          if (data.user?.identities?.length === 0) {
            setMessageType('error');
            setMessage('❌ Denna e-post är redan registrerad. Logga in istället!');
          } else {
            setMessageType('success');
            setMessage('✅ Registrering lyckades! Ett verifieringsmail har skickats.');
            setShowConfirmModal(true);
            
            // Rensa formuläret
            setFirstName('');
            setLastName('');
            setEmail('');
            setPassword('');
            setConfirmPassword('');
          }
        }
      } catch (error: any) {
        console.error('Unexpected error:', error);
        setMessageType('error');
        setMessage(`❌ Ett oväntat fel uppstod: ${error.message || 'Försök igen'}`);
      }
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#131315] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131315] rounded-2xl p-6 w-full max-w-md border border-gray-200 dark:border-[#353437]">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-emerald-600 dark:bg-[#4edea3] flex items-center justify-center mx-auto mb-3">
            <span className="text-white dark:text-[#003824] text-2xl font-bold">M</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mizan</h1>
          <p className="text-sm text-gray-500 dark:text-[#bbcabf] mt-1">
            {isLogin ? 'Logga in på ditt konto' : 'Skapa ett nytt konto'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ⭐ FÖRNAMN OCH EFTERNAMN (VID REGISTRERING) */}
          {!isLogin && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Förnamn *
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                  disabled={loading}
                  placeholder="Anna"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Efternamn *
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                  disabled={loading}
                  placeholder="Svensson"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              E-post *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
              autoFocus={isLogin}
              disabled={loading}
              placeholder="din@email.se"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Lösenord *
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
              disabled={loading}
              placeholder="••••••••"
              minLength={6}
            />
            {!isLogin && (
              <p className="text-xs text-gray-400 mt-1">Minst 6 tecken</p>
            )}
          </div>

          {/* ⭐ BEKRÄFTA LÖSENORD (VID REGISTRERING) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Bekräfta lösenord *
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
                disabled={loading}
                placeholder="••••••••"
                minLength={6}
              />
            </div>
          )}

          {message && (
            <div className={`p-3 rounded-xl text-sm ${
              messageType === 'success'
                ? 'bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400 border border-green-200 dark:border-green-800/30'
                : 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 border border-red-200 dark:border-red-800/30'
            }`}>
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824] hover:opacity-90 transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Bearbetar...' : (isLogin ? 'Logga in' : 'Registrera')}
          </button>
        </form>

        <div className="text-center mt-4">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage('');
              setFirstName('');
              setLastName('');
              setPassword('');
              setConfirmPassword('');
            }}
            className="text-sm text-emerald-600 dark:text-[#4edea3] hover:underline"
            disabled={loading}
          >
            {isLogin ? 'Inget konto? Registrera dig' : 'Har du redan ett konto? Logga in'}
          </button>
        </div>

        {/* ⭐ CONFIRMATION MODAL */}
        {showConfirmModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-[#353437]">
              <div className="text-center">
                <div className="text-5xl mb-4">📧</div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Verifiera din e-post
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Vi har skickat ett verifieringsmail till <strong>{email}</strong>. 
                  Klicka på länken i mailet för att aktivera ditt konto.
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
                  Glöm inte att kolla skräpposten!
                </p>
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    setIsLogin(true);
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-600 text-white font-medium hover:opacity-90 transition-all"
                >
                  Okej, jag förstår
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};