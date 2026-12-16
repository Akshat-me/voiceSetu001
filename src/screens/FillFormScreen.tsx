import React, { useEffect, useRef, useState } from 'react';
import schemesData from '../data/schemes.json';
import { translations } from '../i18n';
import { Lang } from '../components/AppShell';
import { SpeakerButton } from '../components/SpeakerButton';
import { SchemeDefinition } from '../utils/schemeMatcher';

const SCHEMES_LIST = schemesData as SchemeDefinition[];
const DEMO_OTP = '482910';

type OtpFlowStage = 'idle' | 'waiting_sms' | 'sms_arrived' | 'typing_otp' | 'auto_filled';

export interface FillFormVoiceAction {
  type: 'send_otp' | 'allow_otp' | 'submit';
  nonce: number;
}

interface FillFormScreenProps {
  lang: Lang;
  schemeId: string;
  fullName: string;
  mobile: string;
  otp: string;
  activeSpeakerId: string | null;
  voiceActionSignal?: FillFormVoiceAction | null;
  onSpeak: (text: string, id?: string) => void;
  onChangeName: (val: string) => void;
  onChangeMobile: (val: string) => void;
  onChangeOtp: (val: string) => void;
  onProceedToVerification: () => void;
  onOpenVoiceEdit: () => void;
}

export const FillFormScreen: React.FC<FillFormScreenProps> = ({
  lang,
  schemeId,
  fullName,
  mobile,
  otp,
  activeSpeakerId,
  voiceActionSignal,
  onSpeak,
  onChangeName,
  onChangeMobile,
  onChangeOtp,
  onProceedToVerification,
  onOpenVoiceEdit,
}) => {
  const [otpStage, setOtpStage] = useState<OtpFlowStage>('idle');
  const [smsSlideIn, setSmsSlideIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wrongOtpPopupOpen, setWrongOtpPopupOpen] = useState(false);

  const waitTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof globalThis.setInterval> | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);

  const t = translations[lang];
  const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
  const schemeCopy = scheme[lang] || scheme.en;

  const clearTimers = () => {
    if (waitTimerRef.current !== null) {
      globalThis.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    if (typingTimerRef.current !== null) {
      globalThis.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  useEffect(() => {
    if (otpStage === 'sms_arrived') {
      const id = globalThis.setTimeout(() => setSmsSlideIn(true), 20);
      return () => globalThis.clearTimeout(id);
    }
    setSmsSlideIn(false);
  }, [otpStage]);

  const handleSendOtp = () => {
    if (!fullName.trim()) {
      setErrorMsg(t.fillForm.errName);
      return;
    }
    if (mobile.replace(/\D/g, '').length < 10) {
      setErrorMsg(t.fillForm.errMobile);
      return;
    }
    setErrorMsg(null);
    setWrongOtpPopupOpen(false);
    clearTimers();
    onChangeOtp('');
    setOtpStage('waiting_sms');

    waitTimerRef.current = globalThis.setTimeout(() => {
      waitTimerRef.current = null;
      setOtpStage('sms_arrived');
      onSpeak(t.fillForm.smsBody, 'demo-sms');
    }, 2000);
  };

  const handleAllowOtp = () => {
    clearTimers();
    setErrorMsg(null);
    setWrongOtpPopupOpen(false);
    setOtpStage('typing_otp');
    onChangeOtp('');

    let idx = 0;
    typingTimerRef.current = globalThis.setInterval(() => {
      idx += 1;
      onChangeOtp(DEMO_OTP.slice(0, idx));
      if (idx >= DEMO_OTP.length) {
        if (typingTimerRef.current !== null) {
          globalThis.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setOtpStage('auto_filled');
        onSpeak(t.fillForm.otpBanner, 'otp-filled');
      }
    }, 130);
  };

  const cleanOtpDigits = otp.replace(/\D/g, '');
  const isOtpMatched = cleanOtpDigits === DEMO_OTP;
  const isSubmitActive = otpStage !== 'typing_otp' && cleanOtpDigits.length > 0;

  const submitForm = () => {
    if (!fullName.trim()) {
      setErrorMsg(t.fillForm.errName);
      return;
    }
    if (mobile.replace(/\D/g, '').length < 10) {
      setErrorMsg(t.fillForm.errMobile);
      return;
    }
    if (cleanOtpDigits.length === 0) {
      setErrorMsg(t.fillForm.errOtp);
      return;
    }
    if (cleanOtpDigits !== DEMO_OTP) {
      setErrorMsg(t.fillForm.wrongOtpPopup);
      setWrongOtpPopupOpen(true);
      onSpeak(t.fillForm.wrongOtpPopup, 'wrong-otp');
      return;
    }
    setErrorMsg(null);
    setWrongOtpPopupOpen(false);
    onProceedToVerification();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitForm();
  };

  useEffect(() => {
    if (!voiceActionSignal) return;
    if (voiceActionSignal.type === 'send_otp') {
      if (otpStage !== 'waiting_sms' && otpStage !== 'typing_otp') {
        handleSendOtp();
      }
    } else if (voiceActionSignal.type === 'allow_otp') {
      if (otpStage === 'sms_arrived') {
        handleAllowOtp();
      }
    } else if (voiceActionSignal.type === 'submit') {
      submitForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceActionSignal]);

  const footerNote = (
    <footer className="rounded-xl bg-light-surface-container-low border border-light-outline-variant px-4 py-3 flex items-start gap-2.5">
      <span className="material-symbols-outlined text-[22px] text-light-on-surface-variant shrink-0 mt-0.5" aria-hidden="true">
        info
      </span>
      <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant">
        {t.fillForm.footerNote}
      </p>
    </footer>
  );

  return (
    <main className="flex-1 px-4 md:px-8 pt-5 pb-8 max-w-2xl w-full mx-auto flex flex-col gap-5">
      {/* Incorrect OTP Error Popup */}
      {wrongOtpPopupOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="wrong-otp-title"
          className="fixed inset-0 z-50 bg-light-on-surface/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-light-surface border-2 border-light-error shadow-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    error
                  </span>
                </div>
                <h2
                  id="wrong-otp-title"
                  className="font-headline text-[22px] leading-[28px] font-bold text-light-error"
                >
                  {t.fillForm.wrongOtpTitle}
                </h2>
              </div>
              <SpeakerButton
                text={`${t.fillForm.wrongOtpTitle}. ${t.fillForm.wrongOtpPopup}`}
                ariaLabel={t.fillForm.wrongOtpTitle}
                speakerId="wrong-otp-popup-speaker"
                isActive={activeSpeakerId === 'wrong-otp-popup-speaker'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[56px] min-w-[56px]"
              />
            </div>

            <p className="font-body text-[18px] leading-[26px] font-medium text-light-on-surface">
              {t.fillForm.wrongOtpPopup}
            </p>

            <button
              type="button"
              onClick={() => {
                setWrongOtpPopupOpen(false);
                otpInputRef.current?.focus();
              }}
              className="min-h-[56px] w-full px-5 py-3 rounded-xl bg-light-primary text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                refresh
              </span>
              <span>{t.fillForm.tryAgainBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* Fake Sliding Top SMS Notification */}
      {otpStage === 'sms_arrived' && (
        <div
          role="dialog"
          aria-live="assertive"
          className={`fixed top-3 inset-x-0 z-50 px-3 flex justify-center transition-all duration-300 ${
            smsSlideIn ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
          }`}
        >
          <div className="w-full max-w-lg rounded-2xl bg-light-on-surface text-light-surface border-2 border-light-primary shadow-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    sms
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-label text-[18px] font-bold text-light-secondary-container">
                    {t.fillForm.smsSender}
                  </p>
                  <p className="font-body text-[18px] leading-[24px] font-medium text-light-surface">
                    {t.fillForm.smsBody}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOtpStage('idle')}
                aria-label={t.controls.close}
                className="min-h-[48px] min-w-[48px] rounded-full text-light-surface/80 hover:bg-light-surface/10 inline-flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAllowOtp}
              className="min-h-[56px] w-full px-4 py-3 rounded-xl bg-status-match text-light-on-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                verified_user
              </span>
              <span>{t.fillForm.allowOtpBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mock Government Portal Header Container */}
      <section className="rounded-2xl bg-light-surface border-2 border-light-outline-variant overflow-hidden flex flex-col">
        <header className="bg-light-surface-container-low border-b-2 border-light-outline-variant px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[24px] text-light-primary shrink-0" aria-hidden="true">
              account_balance
            </span>
            <span className="font-title text-[20px] leading-[26px] font-bold text-light-on-surface">
              {t.fillForm.portalHeader}
            </span>
          </div>
          <span className="px-3 py-1 rounded-xl bg-status-partial-container border border-status-partial text-on-status-partial-container font-label text-[18px] leading-[22px] font-bold shrink-0">
            {t.fillForm.demoBadge}
          </span>
        </header>

        <form className="p-4 md:p-5 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-headline text-[24px] leading-[30px] font-bold text-light-on-surface">
              {schemeCopy.formTitle || schemeCopy.name}
            </h1>
            <SpeakerButton
              text={`${t.fillForm.portalHeader}. ${schemeCopy.formTitle || schemeCopy.name}`}
              ariaLabel={t.fillForm.portalHeader}
              speakerId="form-portal-title"
              isActive={activeSpeakerId === 'form-portal-title'}
              onSpeak={onSpeak}
              variant="ghost"
              className="min-h-[56px] min-w-[56px]"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-light-error-container border-2 border-light-error px-4 py-3 font-label text-[18px] font-bold text-light-on-error-container"
            >
              {errorMsg}
            </div>
          )}

          {/* Pre-filled Full Name Field */}
          <label className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-[18px] font-bold text-light-on-surface">
                {t.fillForm.fullNameLabel}
              </span>
              <SpeakerButton
                text={`${t.fillForm.fullNameLabel}: ${fullName}`}
                ariaLabel={t.fillForm.fullNameLabel}
                speakerId="form-name"
                isActive={activeSpeakerId === 'form-name'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[56px] min-w-[56px]"
              />
            </div>
            <input
              type="text"
              value={fullName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder={t.fillForm.fullNamePlaceholder}
              className="min-h-[56px] w-full rounded-xl border-2 border-light-outline bg-light-surface px-4 py-3 font-body text-[18px] font-medium text-light-on-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            />
          </label>

          {/* Pre-filled Mobile Number Field */}
          <label className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-[18px] font-bold text-light-on-surface">
                {t.fillForm.mobileLabel}
              </span>
              <SpeakerButton
                text={`${t.fillForm.mobileLabel}: ${mobile}`}
                ariaLabel={t.fillForm.mobileLabel}
                speakerId="form-mobile"
                isActive={activeSpeakerId === 'form-mobile'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[56px] min-w-[56px]"
              />
            </div>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-4 text-[22px] text-light-primary"
              >
                call
              </span>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => onChangeMobile(e.target.value)}
                inputMode="numeric"
                className="min-h-[56px] w-full rounded-xl border-2 border-light-outline bg-light-surface pl-12 pr-4 py-3 font-mono text-[22px] tracking-[2px] font-bold text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
            </div>
          </label>

          {/* Send OTP Button */}
          <button
            type="button"
            onClick={handleSendOtp}
            disabled={otpStage === 'waiting_sms' || otpStage === 'typing_otp'}
            className={`min-h-[56px] w-full px-5 py-3 rounded-2xl border-2 font-label text-[18px] font-bold inline-flex items-center justify-center gap-2.5 transition-all duration-100 active:scale-[0.98] ${
              otpStage === 'waiting_sms' || otpStage === 'typing_otp'
                ? 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant cursor-wait'
                : 'border-light-primary bg-light-secondary-container text-light-on-secondary-container hover:bg-light-secondary-container/80'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {otpStage === 'waiting_sms' ? 'hourglass_top' : 'sms'}
            </span>
            <span>
              {otpStage === 'waiting_sms'
                ? t.fillForm.waitingOtpBtn
                : otpStage === 'auto_filled'
                ? t.fillForm.resendOtpBtn
                : t.fillForm.sendOtpBtn}
            </span>
          </button>

          {/* Green Auto-filled Banner */}
          {otpStage === 'auto_filled' && (
            <div
              role="status"
              className="rounded-2xl bg-status-match-container border-2 border-status-match p-4 flex items-center gap-3"
            >
              <span
                className="material-symbols-outlined material-symbols-filled text-[26px] text-status-match shrink-0"
                aria-hidden="true"
              >
                check_circle
              </span>
              <p className="font-label text-[18px] leading-[24px] font-bold text-on-status-match-container">
                {t.fillForm.otpBanner}
              </p>
            </div>
          )}

          {/* OTP Input Box */}
          <label className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-[18px] font-bold text-light-on-surface">
                {t.fillForm.otpLabel}
              </span>
              <SpeakerButton
                text={`${t.fillForm.otpLabel}: ${otp || t.fillForm.otpPlaceholder}`}
                ariaLabel={t.fillForm.otpLabel}
                speakerId="form-otp"
                isActive={activeSpeakerId === 'form-otp'}
                onSpeak={onSpeak}
                variant="ghost"
                className="min-h-[56px] min-w-[56px]"
              />
            </div>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className={`material-symbols-outlined absolute left-4 text-[22px] ${
                  isOtpMatched
                    ? 'material-symbols-filled text-status-match'
                    : errorMsg === t.fillForm.wrongOtpPopup
                    ? 'text-light-error'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {errorMsg === t.fillForm.wrongOtpPopup ? 'error' : 'verified_user'}
              </span>
              <input
                ref={otpInputRef}
                type="text"
                value={otp}
                onChange={(e) => {
                  if (otpStage === 'auto_filled') {
                    setOtpStage('idle');
                  }
                  if (errorMsg) {
                    setErrorMsg(null);
                  }
                  onChangeOtp(e.target.value);
                }}
                placeholder={t.fillForm.otpPlaceholder}
                inputMode="numeric"
                className={`min-h-[56px] w-full rounded-xl border-2 pl-12 pr-4 py-3 font-mono text-[22px] tracking-[3px] font-bold tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isOtpMatched
                    ? 'border-status-match bg-status-match-container text-on-status-match-container'
                    : errorMsg === t.fillForm.wrongOtpPopup
                    ? 'border-light-error bg-light-error-container/30 text-light-on-surface'
                    : 'border-light-outline bg-light-surface text-light-on-surface'
                }`}
              />
            </div>
          </label>

          {/* Submit & Voice Edit Buttons */}
          <div className="pt-1 flex flex-col gap-3">
            <button
              type="submit"
              disabled={!isSubmitActive}
              className={`min-h-[56px] w-full px-6 py-4 rounded-2xl font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 transition-all duration-100 ${
                isSubmitActive
                  ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-[0.98]'
                  : 'bg-light-surface-container text-light-on-surface-variant border-2 border-light-outline-variant cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                send
              </span>
              <span>{t.fillForm.sendCta}</span>
            </button>

            <button
              type="button"
              onClick={onOpenVoiceEdit}
              className="min-h-[56px] w-full px-5 py-3 rounded-xl bg-light-surface-container-low text-light-primary border-2 border-light-primary font-label text-[18px] font-bold inline-flex items-center justify-center gap-3 hover:bg-light-secondary-container/40 active:scale-[0.98] transition-transform duration-100"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                mic
              </span>
              <span>{t.fillForm.voiceEditCta}</span>
            </button>
            <p className="font-body text-[18px] leading-[24px] text-light-on-surface-variant text-center">
              {t.fillForm.voiceHint}
            </p>
          </div>
        </form>
      </section>

      {footerNote}
    </main>
  );
};
