import { useState, useEffect } from "react";
import { paymentService } from "@/services/paymentService";
import { billingService } from "@/services/billingService";

declare function gtag(...args: unknown[]): void;

type Language = 'zh-CN' | 'en' | 'id' | 'fr' | 'ja' | 'es' | 'de' | 'pt' | 'ru' | 'ar';

const translations = {
  'zh-CN': {
    backText: '返回账户设置',
    title: '支付成功',
    message: '欢迎开始您的新旅程，有任何问题联系 support@razestar.com',
    button: '查看官网',
    flag: '🇨🇳',
    name: '简体中文'
  },
  'en': {
    backText: 'Back to Settings',
    title: 'Payment Successful',
    message: 'Welcome to your new journey, contact support@razestar.com for any questions',
    button: 'View Website',
    flag: '🇺🇸',
    name: 'English'
  },
  'id': {
    backText: 'Kembali ke Pengaturan',
    title: 'Pembayaran Berhasil',
    message: 'Selamat datang di perjalanan baru Anda, hubungi support@razestar.com untuk pertanyaan apapun',
    button: 'Lihat Situs Web',
    flag: '🇮🇩',
    name: 'Bahasa Indonesia'
  },
  'fr': {
    backText: 'Retour aux paramètres',
    title: 'Paiement réussi',
    message: 'Bienvenue dans votre nouveau parcours, contactez support@razestar.com pour toute question',
    button: 'Voir le site Web',
    flag: '🇫🇷',
    name: 'Français'
  },
  'ja': {
    backText: '設定に戻る',
    title: '支払い成功',
    message: '新しい旅へようこそ、ご質問がございましたら support@razestar.com までご連絡ください',
    button: 'ウェブサイトを見る',
    flag: '🇯🇵',
    name: '日本語'
  },
  'es': {
    backText: 'Volver a la configuración',
    title: 'Pago exitoso',
    message: 'Bienvenido a tu nuevo viaje, contacta support@razestar.com para cualquier pregunta',
    button: 'Ver sitio web',
    flag: '🇪🇸',
    name: 'Español'
  },
  'de': {
    backText: 'Zurück zu den Einstellungen',
    title: 'Zahlung erfolgreich',
    message: 'Willkommen auf Ihrer neuen Reise, kontaktieren Sie support@razestar.com bei Fragen',
    button: 'Website ansehen',
    flag: '🇩🇪',
    name: 'Deutsch'
  },
  'pt': {
    backText: 'Voltar às configurações',
    title: 'Pagamento bem-sucedido',
    message: 'Bem-vindo à sua nova jornada, entre em contato com support@razestar.com para qualquer dúvida',
    button: 'Ver site',
    flag: '🇧🇷',
    name: 'Português'
  },
  'ru': {
    backText: 'Вернуться к настройкам',
    title: 'Платеж успешен',
    message: 'Добро пожаловать в ваше новое путешествие, свяжитесь с support@razestar.com по любым вопросам',
    button: 'Посмотреть сайт',
    flag: '🇷🇺',
    name: 'Русский'
  },
  'ar': {
    backText: 'العودة إلى الإعدادات',
    title: 'تم الدفع بنجاح',
    message: 'مرحبًا بك في رحلتك الجديدة، اتصل بـ support@razestar.com لأي أسئلة',
    button: 'عرض الموقع',
    flag: '🇦🇪',
    name: 'العربية'
  }
};

const PaymentSuccess = () => {
  const [currentLang, setCurrentLang] = useState<Language>(() => {
    const saved = localStorage.getItem('language');
    if (saved && translations[saved as Language]) {
      return saved as Language;
    }
    const browserLang = navigator.language.toLowerCase();
    if (browserLang.startsWith('zh')) return 'zh-CN';
    if (browserLang.startsWith('en')) return 'en';
    if (browserLang.startsWith('id')) return 'id';
    if (browserLang.startsWith('fr')) return 'fr';
    if (browserLang.startsWith('ja')) return 'ja';
    if (browserLang.startsWith('es')) return 'es';
    if (browserLang.startsWith('de')) return 'de';
    if (browserLang.startsWith('pt')) return 'pt';
    if (browserLang.startsWith('ru')) return 'ru';
    if (browserLang.startsWith('ar')) return 'ar';
    return 'zh-CN';
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [verifying, setVerifying] = useState(true);

  // Poll payment status and refresh balance on mount
  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const orderId = params.get('orderId') || params.get('order_id') || params.get('session_id');

        if (orderId) {
          const result = await paymentService.pollPaymentStatus(orderId, 3000, 60000);
          setPaymentVerified(result.status === 'completed');

          // Fire GA4 purchase event for conversion tracking
          if (result.status === 'completed' && typeof gtag === 'function') {
            gtag('event', 'purchase', {
              transaction_id: orderId,
              currency: 'USD',
            });
          }
        } else {
          // No orderId — assume success (legacy flow)
          setPaymentVerified(true);

          // Fire GA4 purchase event even without orderId
          if (typeof gtag === 'function') {
            gtag('event', 'purchase', {
              currency: 'USD',
            });
          }
        }

        // Refresh balance regardless
        await billingService.getCurrentBalance(true);
      } catch (error) {
        console.warn('[PaymentSuccess] Verification error:', error);
        setPaymentVerified(true); // Show success UI even if verification fails
      } finally {
        setVerifying(false);
      }
    };

    verifyPayment();
  }, []);

  useEffect(() => {
    localStorage.setItem('language', currentLang);
  }, [currentLang]);

  useEffect(() => {
    // Create confetti animation
    const colors = ['#f87171', '#60a5fa', '#34d399', '#fbbf24', '#ec4899', '#a78bfa', '#fb923c', '#22d3ee'];
    const container = document.getElementById('confetti');
    if (!container) return;

    for (let i = 0; i < 50; i++) {
      const confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.style.left = Math.random() * 100 + '%';
      confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      confetti.style.animationDelay = Math.random() * 3 + 's';
      confetti.style.animationDuration = (3 + Math.random() * 2) + 's';
      confetti.style.width = (8 + Math.random() * 8) + 'px';
      confetti.style.height = (8 + Math.random() * 8) + 'px';
      confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
      container.appendChild(confetti);
    }

    return () => {
      if (container) container.innerHTML = '';
    };
  }, []);

  const t = translations[currentLang];

  return (
    <>
      <style>{`
        .payment-success-container {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
          background: hsl(0 0% 100%);
          color: hsl(0 0% 3.9%);
          min-height: 100vh;
          overflow-x: hidden;
          display: flex;
          flex-direction: column;
          position: relative;
        }

        .confetti-container {
          position: fixed;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .confetti {
          position: absolute;
          width: 8px;
          height: 8px;
          opacity: 0.8;
          animation: confettiFall 5s linear forwards;
        }

        @keyframes confettiFall {
          to {
            transform: translateY(110vh) rotate(720deg);
            opacity: 0;
          }
        }

        .payment-header {
          border-bottom: 1px solid hsl(0 0% 89.8%);
          background: hsl(0 0% 98%);
        }

        .payment-header-content {
          max-width: 80rem;
          margin: 0 auto;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .payment-back-button {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: hsl(0 0% 45.1%);
          text-decoration: none;
          font-size: 0.875rem;
          transition: color 0.2s;
          background: none;
          border: none;
          cursor: pointer;
        }

        .payment-back-button:hover {
          color: hsl(0 0% 3.9%);
        }

        .payment-language-switcher {
          position: relative;
        }

        .payment-language-button {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          border: 1px solid hsl(0 0% 89.8%);
          border-radius: 0.5rem;
          background: hsl(0 0% 100%);
          cursor: pointer;
          font-size: 0.875rem;
          transition: all 0.2s;
        }

        .payment-language-button:hover {
          background: hsl(0 0% 96.1%);
        }

        .payment-language-dropdown {
          position: absolute;
          top: calc(100% + 0.5rem);
          right: 0;
          background: hsl(0 0% 100%);
          border: 1px solid hsl(0 0% 89.8%);
          border-radius: 0.5rem;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          padding: 0.5rem;
          min-width: 200px;
          z-index: 50;
        }

        .payment-language-option {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem 0.75rem;
          border-radius: 0.375rem;
          cursor: pointer;
          transition: background 0.2s;
          font-size: 0.875rem;
        }

        .payment-language-option:hover {
          background: hsl(0 0% 96.1%);
        }

        .payment-main-content {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem;
        }

        .payment-content-wrapper {
          width: 100%;
          max-width: 48rem;
          animation: fadeIn 0.5s ease-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .payment-icon-wrapper {
          display: flex;
          justify-content: center;
          margin-bottom: 2rem;
        }

        .payment-icon-glow {
          position: relative;
        }

        .payment-icon-glow::before {
          content: '';
          position: absolute;
          inset: 0;
          background: rgba(34, 197, 94, 0.2);
          border-radius: 50%;
          filter: blur(3rem);
          transform: scale(1.5);
        }

        .payment-icon-circle {
          position: relative;
          width: 8rem;
          height: 8rem;
          border-radius: 50%;
          background: linear-gradient(135deg, hsl(142 76% 56%), hsl(142 71% 45%));
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          animation: scaleIn 0.5s ease-out;
        }

        @keyframes scaleIn {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }

        .payment-check-icon {
          width: 4rem;
          height: 4rem;
          color: white;
          stroke-width: 3;
        }

        .payment-text-content {
          text-align: center;
          margin-bottom: 2rem;
        }

        .payment-title {
          font-size: 2.25rem;
          font-weight: bold;
          color: hsl(0 0% 3.9%);
          margin-bottom: 0.5rem;
        }

        .payment-message {
          font-size: 1.125rem;
          color: hsl(0 0% 45.1%);
        }

        .payment-button-wrapper {
          display: flex;
          justify-content: center;
        }

        .payment-action-button {
          padding: 0.75rem 3rem;
          font-size: 1rem;
          font-weight: 600;
          color: white;
          background: linear-gradient(to right, hsl(221.2 83.2% 53.3%), hsla(221.2, 83.2%, 53.3%, 0.8));
          border: none;
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .payment-action-button:hover {
          opacity: 0.9;
          transform: scale(1.05);
        }
      `}</style>

      <div className="payment-success-container">
        <div className="confetti-container" id="confetti"></div>

        <div className="payment-header">
          <div className="payment-header-content">
            <button 
              className="payment-back-button" 
              onClick={() => window.location.href = '/?view=settings'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              <span>{t.backText}</span>
            </button>
            <div className="payment-language-switcher">
              <button 
                className="payment-language-button" 
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <span>{t.flag}</span>
                <span>{t.name}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </button>
              {dropdownOpen && (
                <div className="payment-language-dropdown">
                  {Object.entries(translations).map(([lang, data]) => (
                    <div 
                      key={lang}
                      className="payment-language-option"
                      onClick={() => {
                        setCurrentLang(lang as Language);
                        setDropdownOpen(false);
                      }}
                    >
                      <span>{data.flag}</span>
                      <span>{data.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="payment-main-content">
          <div className="payment-content-wrapper">
            <div className="payment-icon-wrapper">
              <div className="payment-icon-glow">
                <div className="payment-icon-circle">
                  <svg className="payment-check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              </div>
            </div>

            <div className="payment-text-content">
              <h1 className="payment-title">{t.title}</h1>
              <p className="payment-message">{t.message}</p>
            </div>

            <div className="payment-button-wrapper">
              <button 
                className="payment-action-button" 
                onClick={() => window.open('https://creatop.ai', '_blank')}
              >
                {t.button}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PaymentSuccess;
