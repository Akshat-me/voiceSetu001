import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import questionsData from './data/questions.json';
import schemesData from './data/schemes.json';
import { AppShell, Lang, ScreenId, TabId } from './components/AppShell';
import {
  getDateOffsetISO,
  INITIAL_DOCUMENTS,
  INITIAL_TASKS,
  translations,
} from './i18n';
import { DetailScreen, DocRecord } from './screens/DetailScreen';
import { DocUploadScreen, DocUploadVoiceAction } from './screens/DocUploadScreen';
import { DocVerifyScreen, DocVerifyVoiceAction } from './screens/DocVerifyScreen';
import { DocumentsScreen } from './screens/DocumentsScreen';
import { FillFormScreen, FillFormVoiceAction } from './screens/FillFormScreen';
import { FinalSubmitScreen, FinalSubmitVoiceAction } from './screens/FinalSubmitScreen';
import { HelpScreen } from './screens/HelpScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MyTasksScreen, TaskRecord, TaskWorkflowStatus } from './screens/MyTasksScreen';
import { QuestionItem, QuestionScreen } from './screens/QuestionScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { getRequiredDocsForApplication, UploadedDocEntry } from './utils/schemeDocs';
import {
  buildResultsNarration,
  evaluateScheme,
  getSchemeCategoryId,
  SchemeDefinition,
  sortEvaluatedSchemes,
} from './utils/schemeMatcher';
import { interpretVoiceAlternatives, isLikelyTtsEcho } from './utils/voiceCommandParser';
import { parseVoiceFormDetails, parseVoiceIdentityDetails } from './utils/voiceFormParser';
import {
  isSpeechRecognitionSupported,
  speakText,
  startContinuousSpeechRecognition,
  stopSpeaking,
} from './utils/voice';

const QUESTIONS_MAP = questionsData as Record<string, QuestionItem[]>;
const SCHEMES_LIST = schemesData as SchemeDefinition[];

const STORAGE_KEY = 'voicesetu_local_v3';

interface PersistedState {
  lang: Lang;
  documents: DocRecord[];
  tasks: TaskRecord[];
  fullName: string;
  mobile: string;
}

function loadState(): PersistedState {
  const defaults: PersistedState = {
    lang: 'en',
    documents: INITIAL_DOCUMENTS as DocRecord[],
    tasks: INITIAL_TASKS as TaskRecord[],
    fullName: 'Ramesh Kumar',
    mobile: '98765 43210',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const loadedDocs =
      Array.isArray(parsed.documents) && parsed.documents.length > 0
        ? parsed.documents
        : defaults.documents;
    const hasPan = loadedDocs.some((d) => d.id === 'pan');
    const mergedDocs = hasPan
      ? loadedDocs
      : [
          ...loadedDocs.slice(0, 1),
          ...(defaults.documents.filter((d) => d.id === 'pan')),
          ...loadedDocs.slice(1),
        ];
    return {
      lang: parsed.lang === 'hi' ? 'hi' : 'en',
      documents: mergedDocs,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : defaults.fullName,
      mobile: typeof parsed.mobile === 'string' ? parsed.mobile : defaults.mobile,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const initial = loadState();
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [screen, setScreen] = useState<ScreenId>('home');
  const [categoryId, setCategoryId] = useState<string>('farming');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('pm-kisan');
  const [documents, setDocuments] = useState<DocRecord[]>(initial.documents);
  const [tasks, setTasks] = useState<TaskRecord[]>(initial.tasks);
  const [fullName, setFullName] = useState<string>(initial.fullName);
  const [mobile, setMobile] = useState<string>(initial.mobile);
  // OTP, Aadhaar, PAN, and uploaded document photos stay ephemeral and are never saved to localStorage
  const [otp, setOtp] = useState<string>('');
  const [aadhaarNumber, setAadhaarNumber] = useState<string>('');
  const [panNumber, setPanNumber] = useState<string>('');
  const [verificationMethod, setVerificationMethod] = useState<'digilocker' | 'upload'>('digilocker');
  const [docUploadIndex, setDocUploadIndex] = useState<number>(0);
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, UploadedDocEntry>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [docReturnScreen, setDocReturnScreen] = useState<ScreenId>('tasks');
  const [showNotForYou, setShowNotForYou] = useState<boolean>(false);
  const [formVoiceAction, setFormVoiceAction] = useState<FillFormVoiceAction | null>(null);
  const [docVerifyVoiceAction, setDocVerifyVoiceAction] = useState<DocVerifyVoiceAction | null>(null);
  const [docUploadVoiceAction, setDocUploadVoiceAction] = useState<DocUploadVoiceAction | null>(null);
  const [finalSubmitVoiceAction, setFinalSubmitVoiceAction] = useState<FinalSubmitVoiceAction | null>(null);

  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);
  const [speakingCaption, setSpeakingCaption] = useState<string | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micDesired, setMicDesired] = useState<boolean>(true);
  const [recognizedText, setRecognizedText] = useState<string | null>(null);
  const [interimText, setInterimText] = useState<string | null>(null);
  const [voiceUnsupported] = useState<boolean>(() => !isSpeechRecognitionSupported());
  const [micErrorNotice, setMicErrorNotice] = useState<string | null>(null);

  const stopRecRef = useRef<(() => void) | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const currentSpokenTextRef = useRef<string>('');
  const micDesiredRef = useRef<boolean>(true);
  const bubbleTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);
  const speechSeqRef = useRef<number>(0);

  const t = translations[lang];
  const currentQuestions = QUESTIONS_MAP[categoryId] || QUESTIONS_MAP.farming || [];

  const evaluatedCategorySchemes = useMemo(
    () =>
      sortEvaluatedSchemes(
        SCHEMES_LIST.filter((s) => getSchemeCategoryId(s) === categoryId).map((s) =>
          evaluateScheme(s, answers, documents)
        )
      ),
    [categoryId, answers, documents]
  );

  const visibleCategorySchemes = useMemo(
    () =>
      evaluatedCategorySchemes
        .filter((item) => item.state !== 'not_for_you')
        .map((item) => item.scheme),
    [evaluatedCategorySchemes]
  );

  const categorySchemes = useMemo(
    () => evaluatedCategorySchemes.map((item) => item.scheme),
    [evaluatedCategorySchemes]
  );

  const requiredAppDocs = useMemo(
    () => getRequiredDocsForApplication(selectedSchemeId, documents),
    [selectedSchemeId, documents]
  );

  useEffect(() => {
    micDesiredRef.current = micDesired;
  }, [micDesired]);

  useEffect(() => {
    try {
      const payload: PersistedState = { lang, documents, tasks, fullName, mobile };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [lang, documents, tasks, fullName, mobile]);

  const stopContinuousMicNow = useCallback(() => {
    if (stopRecRef.current) {
      stopRecRef.current();
      stopRecRef.current = null;
    }
    setIsListening(false);
    setInterimText(null);
  }, []);

  const flashRecognizedBubble = useCallback((text: string) => {
    if (bubbleTimerRef.current !== null) {
      globalThis.clearTimeout(bubbleTimerRef.current);
    }
    setRecognizedText(text);
    bubbleTimerRef.current = globalThis.setTimeout(() => {
      bubbleTimerRef.current = null;
      setRecognizedText(null);
    }, 3500);
  }, []);

  const handleSelectCategory = useCallback((catId: string) => {
    setCategoryId(catId);
    setQuestionIndex(0);
    setAnswers({});
    setShowNotForYou(false);
    setScreen('question');
  }, []);

  const handleSelectAnswer = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
      if (questionIndex + 1 < currentQuestions.length) {
        setQuestionIndex((i) => i + 1);
      } else {
        const firstScheme =
          SCHEMES_LIST.find((s) => getSchemeCategoryId(s) === categoryId) || SCHEMES_LIST[0];
        setSelectedSchemeId(firstScheme.id);
        setShowNotForYou(false);
        setScreen('results');
      }
    },
    [questionIndex, currentQuestions.length, categoryId]
  );

  // Refs to latest callbacks so the always-on recognition handler never captures stale state
  const speechStateRef = useRef({
    screen,
    lang,
    currentQuestions,
    questionIndex,
    evaluatedCategorySchemes,
    visibleCategorySchemes,
    categorySchemes,
    selectedSchemeId,
    requiredAppDocs,
    docUploadIndex,
    t,
  });
  speechStateRef.current = {
    screen,
    lang,
    currentQuestions,
    questionIndex,
    evaluatedCategorySchemes,
    visibleCategorySchemes,
    categorySchemes,
    selectedSchemeId,
    requiredAppDocs,
    docUploadIndex,
    t,
  };

  const getScreenNarration = useCallback(
    (targetScreen: ScreenId): string => {
      const state = speechStateRef.current;
      const copyT = translations[state.lang];
      if (targetScreen === 'home') {
        return copyT.home.screenSpeech;
      }
      if (targetScreen === 'question') {
        const q = state.currentQuestions[state.questionIndex] || state.currentQuestions[0];
        if (!q) return '';
        const progressLabel = `${copyT.question.counterPrefix} ${state.questionIndex + 1} ${copyT.question.counterOf} ${state.currentQuestions.length}`;
        const optsText = q.options.map((o) => o.label[state.lang]).join(', ');
        return `${progressLabel}. ${q.prompt[state.lang]}. ${optsText}`;
      }
      if (targetScreen === 'results') {
        return buildResultsNarration(
          state.evaluatedCategorySchemes,
          state.lang,
          copyT.results
        );
      }
      if (targetScreen === 'detail') {
        const scheme =
          SCHEMES_LIST.find((s) => s.id === state.selectedSchemeId) || SCHEMES_LIST[0];
        const copy = scheme[state.lang] || scheme.en;
        return `${copy.name}. ${copy.benefit}. ${copy.whyMatch}`;
      }
      if (targetScreen === 'fill-form') {
        const scheme =
          SCHEMES_LIST.find((s) => s.id === state.selectedSchemeId) || SCHEMES_LIST[0];
        const copy = scheme[state.lang] || scheme.en;
        return `${copyT.fillForm.portalHeader}. ${copy.formTitle || copy.name}. ${copyT.fillForm.footerNote}`;
      }
      if (targetScreen === 'doc-verify') {
        return copyT.docVerify.screenSpeech;
      }
      if (targetScreen === 'doc-upload') {
        const doc = state.requiredAppDocs[state.docUploadIndex] || state.requiredAppDocs[0];
        const docCopy = doc ? doc[state.lang] || doc.en : { name: '' };
        return `${copyT.docUpload.stepPrefix} ${state.docUploadIndex + 1} ${copyT.docUpload.stepOf} ${state.requiredAppDocs.length}. ${docCopy.name}. ${copyT.docUpload.askPrompt}`;
      }
      if (targetScreen === 'final-review') {
        return copyT.finalReview.screenSpeech;
      }
      if (targetScreen === 'documents') {
        const readyCount = documents.filter((d) => d.ready).length;
        return `${copyT.documents.heading}. ${readyCount} ${copyT.documents.readyCountWord}`;
      }
      if (targetScreen === 'tasks') {
        return copyT.tasks.screenSpeech;
      }
      return copyT.help.screenSpeech;
    },
    [answers, documents]
  );

  // Forward ref for ensuring always-on mic stays running
  const launchAlwaysOnMicRef = useRef<() => void>(() => {});

  const handleStopSpeaking = useCallback(() => {
    speechSeqRef.current += 1;
    isSpeakingRef.current = false;
    currentSpokenTextRef.current = '';
    stopSpeaking();
    setActiveSpeakerId(null);
    setSpeakingCaption(null);
  }, []);

  const handleSpeak = useCallback((text: string, id?: string) => {
    if (!text) return;
    const mySeq = ++speechSeqRef.current;
    isSpeakingRef.current = true;
    currentSpokenTextRef.current = text;

    // Keep always-on mic running concurrently so the user can interrupt mid-dictation
    if (micDesiredRef.current && stopRecRef.current === null) {
      launchAlwaysOnMicRef.current();
    }

    speakText(
      text,
      speechStateRef.current.lang,
      () => {
        setActiveSpeakerId(id || null);
        setSpeakingCaption(text);
      },
      () => {
        if (speechSeqRef.current !== mySeq) return;
        isSpeakingRef.current = false;
        currentSpokenTextRef.current = '';
        setActiveSpeakerId(null);
        setSpeakingCaption(null);
      }
    );
  }, []);

  const handleBack = useCallback(() => {
    if (screen === 'question') {
      if (questionIndex > 0) {
        setQuestionIndex((i) => i - 1);
      } else {
        setScreen('home');
      }
      return;
    }
    if (screen === 'results') {
      setQuestionIndex(currentQuestions.length - 1);
      setScreen('question');
      return;
    }
    if (screen === 'detail') {
      setScreen('results');
      return;
    }
    if (screen === 'fill-form') {
      setScreen('detail');
      return;
    }
    if (screen === 'doc-verify') {
      setScreen('fill-form');
      return;
    }
    if (screen === 'doc-upload') {
      if (docUploadIndex > 0) {
        setDocUploadIndex((i) => i - 1);
      } else {
        setScreen('doc-verify');
      }
      return;
    }
    if (screen === 'final-review') {
      setScreen(verificationMethod === 'upload' ? 'doc-upload' : 'doc-verify');
      return;
    }
    if (screen === 'documents') {
      setScreen(docReturnScreen);
      return;
    }
    setScreen('home');
  }, [
    screen,
    questionIndex,
    currentQuestions.length,
    docReturnScreen,
    docUploadIndex,
    verificationMethod,
  ]);

  const handleSaveSchemeToTasks = useCallback(
    (schemeId: string) => {
      const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
      const savedId = `saved-${scheme.id}`;
      const alreadySaved = tasks.some((item) => item.id === savedId);

      if (alreadySaved) {
        setTasks((prev) => prev.filter((item) => item.id !== savedId));
        return;
      }

      const evaluated = evaluateScheme(scheme, answers, documents);
      const newTask: TaskRecord = {
        id: savedId,
        workflowStatus: 'not_started',
        deadlineDate: null,
        reminderOn: true,
        linkedDocId: evaluated.missingDocs[0],
        en: {
          title: scheme.en.name,
          subtitle: scheme.en.benefit,
        },
        hi: {
          title: scheme.hi.name,
          subtitle: scheme.hi.benefit,
        },
      };
      setTasks((prev) => [newTask, ...prev]);
      handleSpeak(`${scheme[lang].name}. ${t.detail.savedToTasks}`, 'saved-task');
    },
    [tasks, answers, documents, lang, t.detail.savedToTasks, handleSpeak]
  );

  const handleFinalVoiceAlternatives = useCallback(
    (alternatives: string[]) => {
      setInterimText(null);
      const {
        screen: curScreen,
        currentQuestions: curQs,
        questionIndex: curQIdx,
        visibleCategorySchemes: curVisibleSchemes,
        categorySchemes: curAllSchemes,
        selectedSchemeId: curSchemeId,
        t: curT,
      } = speechStateRef.current;

      // Reject speaker echo feedback when TTS is dictating
      const filteredAlts = isSpeakingRef.current
        ? alternatives.filter((alt) => !isLikelyTtsEcho(alt, currentSpokenTextRef.current))
        : alternatives;
      if (filteredAlts.length === 0) {
        return;
      }

      const intent = interpretVoiceAlternatives(filteredAlts, {
        screen: curScreen,
        currentQuestion: curScreen === 'question' ? curQs[curQIdx] : undefined,
        visibleSchemes:
          curScreen === 'results'
            ? curVisibleSchemes.length > 0
              ? curVisibleSchemes
              : curAllSchemes
            : undefined,
      });

      // Side conversation / fillers / irrelevant chatter -> ignore silently and stay listening
      if (intent.type === 'ignore') {
        return;
      }

      // User interrupted with a valid command -> immediately silence current dictation!
      if (isSpeakingRef.current) {
        handleStopSpeaking();
      }

      const primarySpoken = filteredAlts[0] || '';

      if (intent.type === 'stop_speaking') {
        flashRecognizedBubble(primarySpoken);
        return;
      }

      if (intent.type === 'switch_lang') {
        flashRecognizedBubble(primarySpoken);
        setLang(intent.lang);
        return;
      }

      if (intent.type === 'repeat') {
        flashRecognizedBubble(primarySpoken);
        handleSpeak(getScreenNarration(curScreen), 'repeat');
        return;
      }

      if (intent.type === 'go_back') {
        flashRecognizedBubble(primarySpoken);
        handleBack();
        return;
      }

      if (intent.type === 'navigate_tab') {
        flashRecognizedBubble(primarySpoken);
        if (intent.tab === 'ask') setScreen('home');
        else if (intent.tab === 'tasks') setScreen('tasks');
        else setScreen('help');
        return;
      }

      if (intent.type === 'open_documents') {
        flashRecognizedBubble(primarySpoken);
        setDocReturnScreen(curScreen === 'detail' ? 'detail' : 'tasks');
        setScreen('documents');
        return;
      }

      if (intent.type === 'category') {
        flashRecognizedBubble(primarySpoken);
        handleSelectCategory(intent.categoryId);
        return;
      }

      if (intent.type === 'answer_option') {
        flashRecognizedBubble(primarySpoken);
        handleSelectAnswer(intent.questionId, intent.optionId);
        return;
      }

      if (intent.type === 'results_toggle_why_not') {
        flashRecognizedBubble(primarySpoken);
        setShowNotForYou((v) => !v);
        return;
      }

      if (intent.type === 'select_scheme') {
        flashRecognizedBubble(primarySpoken);
        setSelectedSchemeId(intent.schemeId);
        setScreen('detail');
        return;
      }

      if (intent.type === 'detail_fill_form') {
        flashRecognizedBubble(primarySpoken);
        setOtp('');
        setScreen('fill-form');
        return;
      }

      if (intent.type === 'detail_save_task') {
        flashRecognizedBubble(primarySpoken);
        handleSaveSchemeToTasks(curSchemeId);
        return;
      }

      if (intent.type === 'form_send_otp') {
        flashRecognizedBubble(primarySpoken);
        setFormVoiceAction({ type: 'send_otp', nonce: Date.now() });
        return;
      }

      if (intent.type === 'form_allow_otp') {
        flashRecognizedBubble(primarySpoken);
        setFormVoiceAction({ type: 'allow_otp', nonce: Date.now() });
        return;
      }

      if (intent.type === 'form_submit') {
        flashRecognizedBubble(primarySpoken);
        setFormVoiceAction({ type: 'submit', nonce: Date.now() });
        return;
      }

      if (intent.type === 'form_fill_fields') {
        // Check all recognition alternatives for name, 10-digit mobile, or spoken OTP; ignore side chatter!
        let parsed = parseVoiceFormDetails(primarySpoken);
        for (const alt of alternatives) {
          const candidate = parseVoiceFormDetails(alt);
          if (!parsed.fullName && candidate.fullName) parsed.fullName = candidate.fullName;
          if (!parsed.mobile && candidate.mobile) parsed.mobile = candidate.mobile;
          if (!parsed.otp && candidate.otp) parsed.otp = candidate.otp;
        }

        if (!parsed.fullName && !parsed.mobile && !parsed.otp) {
          // Ignore side conversation silently on fill-form instead of overwriting fields or erroring
          return;
        }

        flashRecognizedBubble(primarySpoken);
        if (parsed.fullName) setFullName(parsed.fullName);
        if (parsed.mobile) setMobile(parsed.mobile);
        if (parsed.otp) setOtp(parsed.otp);

        const spokenParts: string[] = [];
        if (parsed.fullName && parsed.mobile) {
          spokenParts.push(curT.fillForm.voiceUpdatedBoth);
        } else if (parsed.fullName) {
          spokenParts.push(`${curT.fillForm.voiceUpdatedName}: ${parsed.fullName}`);
        } else if (parsed.mobile) {
          spokenParts.push(curT.fillForm.voiceUpdatedMobile);
        }
        if (parsed.otp) {
          spokenParts.push(curT.fillForm.voiceUpdatedOtp);
        }
        if (spokenParts.length > 0) {
          handleSpeak(spokenParts.join('. '), 'form-voice-filled');
        }
        return;
      }

      if (intent.type === 'doc_link_digilocker') {
        flashRecognizedBubble(primarySpoken);
        setDocVerifyVoiceAction({ type: 'link_digilocker', nonce: Date.now() });
        return;
      }

      if (intent.type === 'doc_start_upload') {
        flashRecognizedBubble(primarySpoken);
        setDocVerifyVoiceAction({ type: 'start_upload', nonce: Date.now() });
        return;
      }

      if (intent.type === 'doc_fill_identity') {
        let parsedId = parseVoiceIdentityDetails(primarySpoken);
        for (const alt of alternatives) {
          const candidate = parseVoiceIdentityDetails(alt);
          if (!parsedId.aadhaar && candidate.aadhaar) parsedId.aadhaar = candidate.aadhaar;
          if (!parsedId.pan && candidate.pan) parsedId.pan = candidate.pan;
        }
        if (!parsedId.aadhaar && !parsedId.pan) {
          return;
        }
        flashRecognizedBubble(primarySpoken);
        if (parsedId.aadhaar) setAadhaarNumber(parsedId.aadhaar);
        if (parsedId.pan) setPanNumber(parsedId.pan);
        const parts: string[] = [];
        if (parsedId.aadhaar) parts.push(curT.docUpload.voiceUpdatedAadhaar);
        if (parsedId.pan) parts.push(curT.docUpload.voiceUpdatedPan);
        if (parts.length > 0) {
          handleSpeak(parts.join('. '), 'doc-identity-voice-filled');
        }
        return;
      }

      if (intent.type === 'doc_upload_next') {
        flashRecognizedBubble(primarySpoken);
        setDocUploadVoiceAction({ type: 'next', nonce: Date.now() });
        return;
      }

      if (intent.type === 'doc_upload_retake') {
        flashRecognizedBubble(primarySpoken);
        setDocUploadVoiceAction({ type: 'retake', nonce: Date.now() });
        return;
      }

      if (intent.type === 'final_submit_form') {
        flashRecognizedBubble(primarySpoken);
        setFinalSubmitVoiceAction({ type: 'submit', nonce: Date.now() });
      }
    },
    [
      flashRecognizedBubble,
      getScreenNarration,
      handleBack,
      handleSaveSchemeToTasks,
      handleSelectAnswer,
      handleSelectCategory,
      handleSpeak,
      handleStopSpeaking,
    ]
  );

  const launchAlwaysOnMic = useCallback(() => {
    if (voiceUnsupported || !micDesiredRef.current) {
      return;
    }
    if (stopRecRef.current) {
      return; // already running continuously
    }

    setMicErrorNotice(null);
    const stopper = startContinuousSpeechRecognition(speechStateRef.current.lang, {
      onStart: () => {
        setIsListening(true);
        setMicErrorNotice(null);
      },
      onInterim: (text) => {
        const cleanText = text.trim();
        if (!cleanText) {
          setInterimText(null);
          return;
        }
        // Ignore live speaker echo while dictating; otherwise support instant barge-in!
        if (isSpeakingRef.current) {
          if (isLikelyTtsEcho(cleanText, currentSpokenTextRef.current)) {
            return;
          }
          const {
            screen: curScreen,
            currentQuestions: curQs,
            questionIndex: curQIdx,
            visibleCategorySchemes: curVisibleSchemes,
            categorySchemes: curAllSchemes,
          } = speechStateRef.current;
          const liveIntent = interpretVoiceAlternatives([cleanText], {
            screen: curScreen,
            currentQuestion: curScreen === 'question' ? curQs[curQIdx] : undefined,
            visibleSchemes:
              curScreen === 'results'
                ? curVisibleSchemes.length > 0
                  ? curVisibleSchemes
                  : curAllSchemes
                : undefined,
          });
          if (liveIntent.type !== 'ignore') {
            handleStopSpeaking();
          }
        }
        setInterimText(cleanText);
      },
      onFinal: (alts) => {
        handleFinalVoiceAlternatives(alts);
      },
      onPermissionDenied: () => {
        stopRecRef.current = null;
        setIsListening(false);
        setInterimText(null);
        setMicErrorNotice(speechStateRef.current.t.controls.micPermissionDenied);
      },
      onEnd: () => {
        setIsListening(false);
        setInterimText(null);
      },
    });

    if (!stopper) {
      setIsListening(false);
      setMicErrorNotice(speechStateRef.current.t.controls.voiceUnsupported);
      return;
    }

    stopRecRef.current = stopper;
  }, [voiceUnsupported, handleFinalVoiceAlternatives, handleStopSpeaking]);

  useEffect(() => {
    launchAlwaysOnMicRef.current = launchAlwaysOnMic;
  }, [launchAlwaysOnMic]);

  // Keep mic always on at startup & rebind cleanly when language switches
  useEffect(() => {
    if (!micDesired || voiceUnsupported) {
      return;
    }
    stopContinuousMicNow();
    launchAlwaysOnMic();

    return () => {
      stopContinuousMicNow();
    };
  }, [lang, micDesired, voiceUnsupported, launchAlwaysOnMic, stopContinuousMicNow]);

  // Auto-speak page narration as soon as the user navigates to any screen after Home
  const prevNavKeyRef = useRef<string>(`home:${categoryId}:0:${selectedSchemeId}:0`);
  useEffect(() => {
    const nextNavKey = `${screen}:${categoryId}:${questionIndex}:${selectedSchemeId}:${docUploadIndex}`;
    if (nextNavKey === prevNavKeyRef.current) {
      return;
    }
    prevNavKeyRef.current = nextNavKey;

    if (screen === 'home') {
      return;
    }

    const narration = getScreenNarration(screen);
    if (narration) {
      handleSpeak(narration, `auto-nav-${screen}`);
    }
  }, [
    screen,
    categoryId,
    questionIndex,
    selectedSchemeId,
    docUploadIndex,
    getScreenNarration,
    handleSpeak,
  ]);

  const handleStartOrRepeat = useCallback(() => {
    setRecognizedText(null);
    setInterimText(null);
    setMicErrorNotice(null);
    setMicDesired(true);
    micDesiredRef.current = true;

    const narration = getScreenNarration(screen);
    handleSpeak(narration, screen === 'home' ? 'start-home' : 'repeat');
  }, [screen, getScreenNarration, handleSpeak]);

  const handleToggleMic = useCallback(() => {
    setMicErrorNotice(null);
    if (micDesired && (isListening || stopRecRef.current !== null)) {
      setMicDesired(false);
      micDesiredRef.current = false;
      stopContinuousMicNow();
      return;
    }

    if (voiceUnsupported) {
      setMicErrorNotice(t.controls.voiceUnsupported);
      return;
    }

    handleStopSpeaking();
    setMicDesired(true);
    micDesiredRef.current = true;
    stopContinuousMicNow();
    launchAlwaysOnMic();
  }, [
    micDesired,
    isListening,
    voiceUnsupported,
    t.controls.voiceUnsupported,
    handleStopSpeaking,
    stopContinuousMicNow,
    launchAlwaysOnMic,
  ]);

  const handleSelectTab = (tab: TabId) => {
    setMicErrorNotice(null);
    if (tab === 'ask') setScreen('home');
    else if (tab === 'tasks') setScreen('tasks');
    else setScreen('help');
  };

  const handleToggleDocument = (docId: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, ready: !d.ready } : d))
    );
  };

  const handleToggleReminder = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, reminderOn: !task.reminderOn } : task
      )
    );
  };

  const handleCycleTaskStatus = (taskId: string) => {
    const order: TaskWorkflowStatus[] = ['not_started', 'in_progress', 'done'];
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const idx = order.indexOf(task.workflowStatus);
        const nextStatus = order[(idx + 1) % order.length];
        return { ...task, workflowStatus: nextStatus };
      })
    );
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  };

  const handleAddSevenDayTask = (schemeId: string) => {
    const scheme = SCHEMES_LIST.find((s) => s.id === schemeId) || SCHEMES_LIST[0];
    const newTaskId = `followup-${scheme.id}`;
    const newTask: TaskRecord = {
      id: newTaskId,
      workflowStatus: 'in_progress',
      deadlineDate: getDateOffsetISO(7),
      reminderOn: true,
      en: {
        title: `${translations.en.fillForm.followUpTitlePrefix} ${scheme.en.name}`,
        subtitle: `${translations.en.fillForm.formSentDue} ${fullName}`,
      },
      hi: {
        title: `${translations.hi.fillForm.followUpTitlePrefix} ${scheme.hi.name}`,
        subtitle: `${translations.hi.fillForm.formSentDue} ${fullName}`,
      },
    };
    setTasks((prev) => [newTask, ...prev.filter((item) => item.id !== newTaskId)]);
    setSubmittedNotice(t.fillForm.formSentToast);
    setOtp('');
    setScreen('tasks');
    handleSpeak(t.fillForm.formSentToast, 'form-followup-added');
  };

  const handleDeleteAllData = () => {
    try {
      window.localStorage.clear();
    } catch {
      // ignore
    }
    setAnswers({});
    setDocuments(INITIAL_DOCUMENTS as DocRecord[]);
    setTasks(INITIAL_TASKS as TaskRecord[]);
    setFullName('Ramesh Kumar');
    setMobile('98765 43210');
    setOtp('');
    setAadhaarNumber('');
    setPanNumber('');
    setUploadedDocs({});
    setDocUploadIndex(0);
    setSubmittedNotice(null);
  };

  let headerTitle = t.appName;
  if (screen === 'question') {
    headerTitle = `${t.question.counterPrefix} ${questionIndex + 1} ${t.question.counterOf} ${currentQuestions.length}`;
  } else if (screen === 'detail') {
    headerTitle = t.detail.headerTitle;
  } else if (screen === 'fill-form') {
    headerTitle = t.fillForm.headerTitle;
  } else if (screen === 'doc-verify') {
    headerTitle = t.docVerify.headerTitle;
  } else if (screen === 'doc-upload') {
    headerTitle = `${t.docUpload.stepPrefix} ${docUploadIndex + 1} ${t.docUpload.stepOf} ${requiredAppDocs.length}`;
  } else if (screen === 'final-review') {
    headerTitle = t.finalReview.headerTitle;
  } else if (screen === 'documents') {
    headerTitle = t.documents.headerTitle;
  }

  const effectiveVoiceNotice = voiceUnsupported
    ? t.controls.voiceUnsupported
    : micErrorNotice;

  return (
    <AppShell
      screen={screen}
      lang={lang}
      headerTitle={headerTitle}
      isListening={isListening}
      micPaused={!micDesired}
      recognizedText={recognizedText}
      interimText={interimText}
      voiceNotice={effectiveVoiceNotice}
      speakingCaption={speakingCaption}
      onSetLang={(nextLang) => {
        handleStopSpeaking();
        setLang(nextLang);
      }}
      onSelectTab={handleSelectTab}
      onBack={handleBack}
      onToggleMic={handleToggleMic}
      onRepeat={handleStartOrRepeat}
      onDismissRecognized={() => {
        setRecognizedText(null);
        setInterimText(null);
      }}
      onStopSpeaking={handleStopSpeaking}
    >
      {screen === 'home' && (
        <HomeScreen
          lang={lang}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onSelectCategory={(catId) => {
            setMicErrorNotice(null);
            handleSelectCategory(catId);
          }}
        />
      )}

      {screen === 'question' && (
        <QuestionScreen
          lang={lang}
          categoryId={categoryId}
          stepIndex={questionIndex}
          selectedAnswerId={answers[currentQuestions[questionIndex]?.id]}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onSelectAnswer={handleSelectAnswer}
        />
      )}

      {screen === 'results' && (
        <ResultsScreen
          lang={lang}
          categoryId={categoryId}
          answers={answers}
          documents={documents}
          activeSpeakerId={activeSpeakerId}
          showNotForYou={showNotForYou}
          onToggleShowNotForYou={() => setShowNotForYou((v) => !v)}
          onSpeak={handleSpeak}
          onSelectScheme={(id) => {
            setSelectedSchemeId(id);
            setScreen('detail');
          }}
        />
      )}

      {screen === 'detail' && (
        <DetailScreen
          lang={lang}
          schemeId={selectedSchemeId}
          answers={answers}
          documents={documents}
          isSavedToTasks={tasks.some((item) => item.id === `saved-${selectedSchemeId}`)}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onViewAllDocuments={() => {
            setDocReturnScreen('detail');
            setScreen('documents');
          }}
          onToggleDocument={handleToggleDocument}
          onFillForm={() => {
            setOtp('');
            setUploadedDocs({});
            setDocUploadIndex(0);
            setScreen('fill-form');
          }}
          onSaveToTasks={handleSaveSchemeToTasks}
        />
      )}

      {screen === 'fill-form' && (
        <FillFormScreen
          lang={lang}
          schemeId={selectedSchemeId}
          fullName={fullName}
          mobile={mobile}
          otp={otp}
          activeSpeakerId={activeSpeakerId}
          voiceActionSignal={formVoiceAction}
          onSpeak={handleSpeak}
          onChangeName={setFullName}
          onChangeMobile={setMobile}
          onChangeOtp={setOtp}
          onProceedToVerification={() => {
            setScreen('doc-verify');
          }}
          onOpenVoiceEdit={() => {
            setMicErrorNotice(null);
            setMicDesired(true);
            micDesiredRef.current = true;
            handleStopSpeaking();
            launchAlwaysOnMic();
          }}
        />
      )}

      {screen === 'doc-verify' && (
        <DocVerifyScreen
          lang={lang}
          schemeId={selectedSchemeId}
          requiredDocs={requiredAppDocs}
          activeSpeakerId={activeSpeakerId}
          voiceActionSignal={docVerifyVoiceAction}
          onSpeak={handleSpeak}
          onDigiLockerVerified={() => {
            setVerificationMethod('digilocker');
            setScreen('final-review');
          }}
          onStartUploadDocs={() => {
            setVerificationMethod('upload');
            setDocUploadIndex(0);
            setScreen('doc-upload');
          }}
        />
      )}

      {screen === 'doc-upload' && (
        <DocUploadScreen
          lang={lang}
          docIndex={docUploadIndex}
          requiredDocs={requiredAppDocs}
          uploadedDocs={uploadedDocs}
          fullName={fullName}
          aadhaarNumber={aadhaarNumber}
          panNumber={panNumber}
          activeSpeakerId={activeSpeakerId}
          voiceActionSignal={docUploadVoiceAction}
          onSpeak={handleSpeak}
          onChangeAadhaar={setAadhaarNumber}
          onChangePan={setPanNumber}
          onSaveUploadedDoc={(entry) => {
            setUploadedDocs((prev) => ({ ...prev, [entry.docId]: entry }));
            if (entry.extractedAadhaar && !aadhaarNumber.trim()) {
              setAadhaarNumber(entry.extractedAadhaar);
            }
            if (entry.extractedPan && !panNumber.trim()) {
              setPanNumber(entry.extractedPan);
            }
          }}
          onClearUploadedDoc={(docId) => {
            setUploadedDocs((prev) => {
              const next = { ...prev };
              delete next[docId];
              return next;
            });
          }}
          onNextDoc={() => {
            setDocUploadIndex((i) => Math.min(i + 1, requiredAppDocs.length - 1));
          }}
          onFinishAllDocs={() => {
            setScreen('final-review');
          }}
        />
      )}

      {screen === 'final-review' && (
        <FinalSubmitScreen
          lang={lang}
          schemeId={selectedSchemeId}
          fullName={fullName}
          mobile={mobile}
          aadhaarNumber={aadhaarNumber}
          panNumber={panNumber}
          verificationMethod={verificationMethod}
          requiredDocs={requiredAppDocs}
          uploadedDocs={uploadedDocs}
          activeSpeakerId={activeSpeakerId}
          voiceActionSignal={finalSubmitVoiceAction}
          onSpeak={handleSpeak}
          onEditDetails={() => {
            if (verificationMethod === 'upload') {
              setScreen('doc-upload');
            } else {
              setScreen('doc-verify');
            }
          }}
          onAddSevenDayTask={handleAddSevenDayTask}
          onBackHome={() => {
            setOtp('');
            setUploadedDocs({});
            setDocUploadIndex(0);
            setScreen('home');
          }}
        />
      )}

      {screen === 'documents' && (
        <DocumentsScreen
          lang={lang}
          documents={documents}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onToggleDocument={handleToggleDocument}
        />
      )}

      {screen === 'tasks' && (
        <MyTasksScreen
          lang={lang}
          tasks={tasks}
          submittedNotice={submittedNotice}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onToggleReminder={handleToggleReminder}
          onCycleStatus={handleCycleTaskStatus}
          onDeleteTask={handleDeleteTask}
          onOpenDocuments={() => {
            setDocReturnScreen('tasks');
            setScreen('documents');
          }}
          onDismissNotice={() => setSubmittedNotice(null)}
        />
      )}

      {screen === 'help' && (
        <HelpScreen
          lang={lang}
          activeSpeakerId={activeSpeakerId}
          onSpeak={handleSpeak}
          onDeleteAllData={handleDeleteAllData}
        />
      )}
    </AppShell>
  );
}
