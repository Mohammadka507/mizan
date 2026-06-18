import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useFinanceStore } from '../store/financeStore';
import { t } from '../i18n/locales';

const ConfirmEmail = () => {
  const { language } = useFinanceStore();
  const [message, setMessage] = useState(t(language, 'verifying_email') || 'Verifierar din e-post...');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    const handleConfirmation = async () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const type = hashParams.get('type');

      if (type === 'signup' && accessToken) {
        try {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          });

          if (error) throw error;

          setStatus('success');
          setMessage(t(language, 'email_verified') || '✅ E-post verifierad! Du kan nu logga in.');
          
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        } catch (error) {
          setStatus('error');
          setMessage(t(language, 'email_verification_failed') || '❌ Kunde inte verifiera e-post. Länken kan vara ogiltig eller utgången.');
        }
      } else {
        setStatus('error');
        setMessage(t(language, 'invalid_verification_link') || '❌ Ogiltig verifieringslänk.');
      }
    };

    handleConfirmation();
  }, [language]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#131315] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131315] rounded-2xl p-8 max-w-md w-full text-center border border-gray-200 dark:border-[#353437]">
        <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center
          ${status === 'loading' ? 'bg-blue-100 dark:bg-blue-950/30' : 
            status === 'success' ? 'bg-green-100 dark:bg-green-950/30' : 
            'bg-red-100 dark:bg-red-950/30'}`}>
          {status === 'loading' && (
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          )}
          {status === 'success' && <span className="text-4xl">✅</span>}
          {status === 'error' && <span className="text-4xl">❌</span>}
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Mizan</h1>
        
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          {message}
        </p>
        
        {status !== 'loading' && (
          <a 
            href="/" 
            className="inline-block px-6 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            {t(language, 'go_to_login') || 'Gå till inloggning'}
          </a>
        )}
      </div>
    </div>
  );
};

export default ConfirmEmail;