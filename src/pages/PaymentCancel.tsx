import { useState, useEffect } from "react";

type Language = 'zh-CN' | 'en' | 'id' | 'fr' | 'ja' | 'es' | 'de' | 'pt' | 'ru' | 'ar';

const translations = {
  'zh-CN': {
    backText: '返回账户设置',
    title: '支付失败',
    reasonTitle: '常见失败原因',
    reasonText: '支付失败可能是由于余额不足、卡片过期、银行限制或网络问题等原因造成的。',
    contactText: '如有疑问请联系：',
    retryButton: '重新支付',
    contactButton: '联系团队',
    flag: '🇨🇳',
    name: '简体中文'
  },
  'en': {
    backText: 'Back to Settings',
    title: 'Payment Failed',
    reasonTitle: 'Common Failure Reasons',
    reasonText: 'Payment failure may be caused by insufficient balance, expired card, bank restrictions, or network issues.',
    contactText: 'For any questions, please contact: ',
    retryButton: 'Retry Payment',
    contactButton: 'Contact Team',
    flag: '🇺🇸',
    name: 'English'
  },
  'id': {
    backText: 'Kembali ke Pengaturan',
    title: 'Pembayaran Gagal',
    reasonTitle: 'Alasan Kegagalan Umum',
    reasonText: 'Kegagalan pembayaran mungkin disebabkan oleh saldo tidak mencukupi, kartu kadaluarsa, pembatasan bank, atau masalah jaringan.',
    contactText: 'Untuk pertanyaan apa pun, silakan hubungi: ',
    retryButton: 'Coba Bayar Lagi',
    contactButton: 'Hubungi Tim',
    flag: '🇮🇩',
    name: 'Bahasa Indonesia'
  },
  'fr': {
    backText: 'Retour aux paramètres',
    title: 'Échec du paiement',
    reasonTitle: 'Raisons courantes d\'échec',
    reasonText: 'L\'échec du paiement peut être dû à un solde insuffisant, une carte expirée, des restrictions bancaires ou des problèmes de réseau.',
    contactText: 'Pour toute question, veuillez contacter : ',
    retryButton: 'Réessayer le paiement',
    contactButton: 'Contacter l\'équipe',
    flag: '🇫🇷',
    name: 'Français'
  },
  'ja': {
    backText: '設定に戻る',
    title: '支払い失敗',
    reasonTitle: '一般的な失敗の理由',
    reasonText: '支払いの失敗は、残高不足、カードの有効期限切れ、銀行の制限、またはネットワークの問題が原因である可能性があります。',
    contactText: 'ご質問がございましたら、お問い合わせください: ',
    retryButton: '再度支払う',
    contactButton: 'チームに連絡',
    flag: '🇯🇵',
    name: '日本語'
  },
  'es': {
    backText: 'Volver a la configuración',
    title: 'Pago fallido',
    reasonTitle: 'Razones comunes de falla',
    reasonText: 'El fallo en el pago puede deberse a saldo insuficiente, tarjeta vencida, restricciones bancarias o problemas de red.',
    contactText: 'Para cualquier pregunta, por favor contacte: ',
    retryButton: 'Reintentar pago',
    contactButton: 'Contactar equipo',
    flag: '🇪🇸',
    name: 'Español'
  },
  'de': {
    backText: 'Zurück zu den Einstellungen',
    title: 'Zahlung fehlgeschlagen',
    reasonTitle: 'Häufige Fehlerursachen',
    reasonText: 'Zahlungsfehler können durch unzureichendes Guthaben, abgelaufene Karte, Bankbeschränkungen oder Netzwerkprobleme verursacht werden.',
    contactText: 'Bei Fragen wenden Sie sich bitte an: ',
    retryButton: 'Zahlung wiederholen',
    contactButton: 'Team kontaktieren',
    flag: '🇩🇪',
    name: 'Deutsch'
  },
  'pt': {
    backText: 'Voltar às configurações',
    title: 'Pagamento falhou',
    reasonTitle: 'Razões comuns de falha',
    reasonText: 'A falha no pagamento pode ser causada por saldo insuficiente, cartão expirado, restrições bancárias ou problemas de rede.',
    contactText: 'Para qualquer dúvida, entre em contato: ',
    retryButton: 'Tentar novamente',
    contactButton: 'Contatar equipe',
    flag: '🇧🇷',
    name: 'Português'
  },
  'ru': {
    backText: 'Вернуться к настройкам',
    title: 'Платеж не удался',
    reasonTitle: 'Распространенные причины сбоя',
    reasonText: 'Сбой платежа может быть вызван недостаточным балансом, истекшим сроком действия карты, банковскими ограничениями или проблемами с сетью.',
    contactText: 'По любым вопросам обращайтесь: ',
    retryButton: 'Повторить платеж',
    contactButton: 'Связаться с командой',
    flag: '🇷🇺',
    name: 'Русский'
  },
  'ar': {
    backText: 'العودة إلى الإعدادات',
    title: 'فشل الدفع',
    reasonTitle: 'أسباب الفشل الشائعة',
    reasonText: 'قد يكون فشل الدفع ناتجًا عن رصيد غير كافٍ أو بطاقة منتهية الصلاحية أو قيود مصرفية أو مشاكل في الشبكة.',
    contactText: 'لأي استفسارات، يرجى الاتصال بـ: ',
    retryButton: 'إعادة المحاولة',
    contactButton: 'اتصل بالفريق',
    flag: '🇦🇪',
    name: 'العربية'
  }
};

const PaymentCancel = () => {
  const [currentLang, setCurrentLang] = useState<Language>(() => {
    const saved = localStorage.getItem('language');
    if (saved && translations[saved as Language]) {
      return saved as Language;
    }
    const browserLang = navigator.language.split('-')[0];
    return translations[browserLang as Language] ? browserLang as Language : 'zh-CN';
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('language', currentLang);
  }, [currentLang]);

  useEffect(() => {
    // Create particles animation
    const container = document.getElementById('particles');
    if (!container) return;

    for (let i = 0; i < 30; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.top = '-10%';
      particle.style.width = (4 + Math.random() * 8) + 'px';
      particle.style.height = (4 + Math.random() * 8) + 'px';
      particle.style.animationDelay = Math.random() * 5 + 's';
      particle.style.animationDuration = (8 + Math.random() * 4) + 's';
      container.appendChild(particle);
    }

    return () => {
      if (container) container.innerHTML = '';
    };
  }, []);

  const t = translations[currentLang];

  return (
    <>
      <style>{`
        .payment-cancel-container {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
          background: hsl(0 0% 100%);
          color: hsl(0 0% 3.9%);
          min-height: 100vh;
          overflow-x: hidden;
          display: flex;
          flex-direction: column;
          position: relative;
        }

        .particles-container {
          position: fixed;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
          opacity: 0.4;
        }

        .particle {
          position: absolute;
          background: hsla(0, 84%, 60%, 0.3);
          border-radius: 50%;
          animation: floatUp 10s ease-in-out infinite;
        }

        @keyframes floatUp {
          to {
            transform: translateY(110vh);
            opacity: 0;
          }
        }

        .cancel-header {
          border-bottom: 1px solid hsl(0 0% 89.8%);
          background: hsl(0 0% 98%);
        }

        .cancel-header-content {
          max-width: 80rem;
          margin: 0 auto;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .cancel-back-button {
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

        .cancel-back-button:hover {
          color: hsl(0 0% 3.9%);
        }

        .cancel-language-switcher {
          position: relative;
        }

        .cancel-language-button {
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

        .cancel-language-button:hover {
          background: hsl(0 0% 96.1%);
        }

        .cancel-language-dropdown {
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

        .cancel-language-option {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem 0.75rem;
          border-radius: 0.375rem;
          cursor: pointer;
          transition: background 0.2s;
          font-size: 0.875rem;
        }

        .cancel-language-option:hover {
          background: hsl(0 0% 96.1%);
        }

        .cancel-main-content {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem;
        }

        .cancel-content-wrapper {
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

        .cancel-icon-wrapper {
          display: flex;
          justify-content: center;
          margin-bottom: 0.5rem;
        }

        .cancel-icon-glow {
          position: relative;
        }

        .cancel-icon-glow::before {
          content: '';
          position: absolute;
          inset: 0;
          background: rgba(239, 68, 68, 0.2);
          border-radius: 50%;
          filter: blur(3rem);
        }

        .cancel-icon-circle {
          position: relative;
          width: 6rem;
          height: 6rem;
          border-radius: 50%;
          background: linear-gradient(135deg, hsla(0, 91%, 71%, 0.9), hsla(25, 95%, 63%, 0.9), hsla(0, 84%, 60%, 0.9));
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

        .cancel-error-icon {
          width: 3rem;
          height: 3rem;
          color: white;
          stroke-width: 2;
          filter: drop-shadow(0 10px 8px rgb(0 0 0 / 0.04));
        }

        .cancel-text-content {
          text-align: center;
          margin-bottom: 1.5rem;
        }

        .cancel-title {
          font-size: 2.25rem;
          font-weight: bold;
          color: hsl(0 0% 3.9%);
          letter-spacing: -0.025em;
        }

        .cancel-error-card {
          background: linear-gradient(135deg, hsla(0, 0%, 98%, 0.9), hsla(0, 0%, 98%, 0.7));
          backdrop-filter: blur(12px);
          border: 1px solid hsla(0, 0%, 89.8%, 0.5);
          border-radius: 0.5rem;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          padding: 2rem;
          margin-bottom: 1.5rem;
          overflow: hidden;
        }

        .cancel-error-content {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .cancel-reason-section {
          display: flex;
          align-items: start;
          gap: 1rem;
        }

        .cancel-icon-container {
          width: 3rem;
          height: 3rem;
          border-radius: 0.75rem;
          background: linear-gradient(135deg, hsla(25, 95%, 53%, 0.2), hsla(25, 95%, 53%, 0.1));
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }

        .cancel-warning-icon {
          width: 1.5rem;
          height: 1.5rem;
          color: hsl(25 95% 53%);
          stroke-width: 2.5;
        }

        .cancel-reason-content {
          flex: 1;
        }

        .cancel-reason-title {
          font-size: 1.25rem;
          font-weight: bold;
          color: hsl(0 0% 3.9%);
          margin-bottom: 0.5rem;
        }

        .cancel-reason-text {
          font-size: 1rem;
          color: hsla(0, 0%, 3.9%, 0.7);
          line-height: 1.625;
        }

        .cancel-support-section {
          padding-top: 1rem;
          border-top: 1px solid hsla(0, 0%, 89.8%, 0.3);
        }

        .cancel-support-box {
          background: hsla(221.2, 83.2%, 53.3%, 0.05);
          border: 1px solid hsla(221.2, 83.2%, 53.3%, 0.1);
          border-radius: 0.75rem;
          padding: 1.25rem;
        }

        .cancel-support-text {
          font-size: 1rem;
          color: hsla(0, 0%, 3.9%, 0.8);
          line-height: 1.625;
        }

        .cancel-support-email {
          color: hsl(221.2 83.2% 53.3%);
          font-weight: 600;
          text-decoration: none;
          transition: text-decoration 0.2s;
        }

        .cancel-support-email:hover {
          text-decoration: underline;
        }

        .cancel-button-wrapper {
          display: flex;
          gap: 1.25rem;
          justify-content: center;
          padding-top: 0.5rem;
        }

        .cancel-primary-button {
          padding: 1.5rem 2.5rem;
          font-size: 1rem;
          font-weight: 600;
          color: white;
          background: linear-gradient(to right, hsl(221.2 83.2% 53.3%), hsl(221.2 83.2% 53.3%), hsla(221.2, 83.2%, 53.3%, 0.9));
          border: none;
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }

        .cancel-primary-button:hover {
          opacity: 0.9;
          transform: scale(1.05);
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }

        .cancel-secondary-button {
          padding: 1.5rem 2.5rem;
          font-size: 1rem;
          font-weight: 600;
          color: hsl(0 0% 3.9%);
          background: hsl(0 0% 100%);
          border: 2px solid hsl(0 0% 89.8%);
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .cancel-secondary-button:hover {
          background: hsla(0, 0%, 96.1%, 0.5);
          transform: scale(1.05);
        }
      `}</style>

      <div className="payment-cancel-container">
        <div className="particles-container" id="particles"></div>

        <div className="cancel-header">
          <div className="cancel-header-content">
            <button 
              className="cancel-back-button" 
              onClick={() => window.location.href = '/?view=settings'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              <span>{t.backText}</span>
            </button>
            <div className="cancel-language-switcher">
              <button 
                className="cancel-language-button" 
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <span>{t.flag}</span>
                <span>{t.name}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6"/>
                </svg>
              </button>
              {dropdownOpen && (
                <div className="cancel-language-dropdown">
                  {Object.entries(translations).map(([lang, data]) => (
                    <div 
                      key={lang}
                      className="cancel-language-option"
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

        <div className="cancel-main-content">
          <div className="cancel-content-wrapper">
            <div className="cancel-icon-wrapper">
              <div className="cancel-icon-glow">
                <div className="cancel-icon-circle">
                  <svg className="cancel-error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                </div>
              </div>
            </div>

            <div className="cancel-text-content">
              <h1 className="cancel-title">{t.title}</h1>
            </div>

            <div className="cancel-error-card">
              <div className="cancel-error-content">
                <div className="cancel-reason-section">
                  <div className="cancel-icon-container">
                    <svg className="cancel-warning-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                      <line x1="12" y1="9" x2="12" y2="13"></line>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                  </div>
                  <div className="cancel-reason-content">
                    <h4 className="cancel-reason-title">{t.reasonTitle}</h4>
                    <p className="cancel-reason-text">{t.reasonText}</p>
                  </div>
                </div>

                <div className="cancel-support-section">
                  <div className="cancel-support-box">
                    <p className="cancel-support-text">
                      <span>{t.contactText}</span>
                      <a href="mailto:support@razestar.com" className="cancel-support-email">support@razestar.com</a>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="cancel-button-wrapper">
              <button 
                className="cancel-primary-button" 
                onClick={() => window.open('https://creatop.ai', '_blank')}
              >
                {t.retryButton}
              </button>
              <button 
                className="cancel-secondary-button" 
                onClick={() => window.location.href = 'mailto:support@razestar.com'}
              >
                {t.contactButton}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PaymentCancel;
