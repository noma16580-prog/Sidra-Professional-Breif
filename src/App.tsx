import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import html2pdf from 'html2pdf.js';
import { 
  Sparkles, FileText, Send, Loader2, Target, PenTool, Code, AlertCircle,
  Presentation, CheckCircle2, Gamepad2, BrainCircuit, Printer, 
  Compass, Map, ChevronRight, ChevronLeft, LayoutDashboard, User, Check
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ----------------------------------------------------------------------
// DATA
// ----------------------------------------------------------------------

const SLIDES = [
  { id: 1, title: 'ما هو البريف؟', content: 'وثيقة ملخص المشروع والركيزة الأساسية والمنطلق الاستراتيجي الذي يحدد مصير أي مشروع إبداعي أو تسويقي.', icon: FileText },
  { id: 2, title: 'أهمية البريف', content: 'يعمل كمرجع قانوني وفني يحمي حقوق كافة الأطراف ويمنع توسع نطاق العمل (Scope Creep).', icon: CheckCircle2 },
  { id: 3, title: 'عناصر البريف الاحترافي', content: 'يجب أن يشتمل على: نظرة عامة، الأهداف (SMART)، الجمهور المستهدف، المنافسون، نبرة الصوت، الميزانية، والمخرجات الفنية.', icon: BrainCircuit },
  { id: 4, title: 'أنواع البريف', content: 'مقارنة سريعة بين البريف التسويقي (ROI)، الإبداعي (Visuals)، والتقني (Stack & Flow).', icon: Target },
  { id: 5, title: 'ميزان الجودة', content: 'البريف الاحترافي هو (بوصلة دقيقة نحو الهدف)، بينما البريف الضعيف يمثل (متاهة من المعلومات المتضاربة).', icon: Compass }
];

const QUIZ_DATA = [
  {
    brief: "العميل: صاحب مطعم برجر.\\n\\nالمطلوب: تصميم شعار 'قوي وحلو مثل المنافسين'.\\n\\nالمدة: يومين.\\n\\nالميزانية: مفتوحة بس مش غالي.",
    isCompass: false,
    explanation: "هذه متاهة معلومات! لا يوجد مقياس واضح للنجاح، ولم يُحدد المنافسون بدقة، والميزانية والمدة متناقضتان."
  },
  {
    brief: "العميل: تطبيق لخدمات النقل.\\n\\nالمشكلة: انخفاض نسبة استكمال التسجيل لـ 30%.\\n\\nالهدف: إعادة تصميم واجهة التسجيل لرفع النسبة إلى 60% خلال 3 أسابيع.\\n\\nالجمهور: الشباب (18-30).\\n\\nالمخرجات: UI/UX Flow wireframes + High-fidelity UI.",
    isCompass: true,
    explanation: "هذه بوصلة دقيقة! الأهداف SMART، المشكلة واضحة بالأرقام، والمخرجات محددة بدقة."
  },
  {
    brief: "سوي لنا موقع زي تويتر بس أحسن. الألوان على ذوقك. أهم شي يخلص بسرعة عشان نبي نطلقه في العيد.",
    isCompass: false,
    explanation: "متاهة معلومات! طلب فضفاض يضمن اتساع نطاق العمل (Scope Creep) بلا نهاية وبدون أهداف حقيقية."
  }
];

const TRACKS = [
  { id: 'designer', label: 'مسار التصميم', icon: PenTool },
  { id: 'developer', label: 'مسار البرمجة', icon: Code },
  { id: 'marketer', label: 'مسار التسويق', icon: Target },
];

const TABS = [
  { id: 'presentation', label: 'العرض التقديمي', icon: Presentation },
  { id: 'generator', label: 'مولد البريفات', icon: Sparkles },
  { id: 'evaluator', label: 'مُقيّم جودة البريف', icon: Gamepad2 },
  { id: 'builder', label: 'باني البريف الاحترافي', icon: BrainCircuit },
];

// ----------------------------------------------------------------------
// SYSTEM PROMPTS
// ----------------------------------------------------------------------

const GENERATOR_PROMPT = `أنت أداة "مولد البريفات الوهمية". مهمتك: توليد "بريف مشروع" عشوائي واحترافي تماماً لمساعدة المصممين والمبرمجين أو المسوقين في بناء بورتفوليو مذهل.
يجب أن يحتوي على:
1. كيان تجاري (اسم شركة فريد، شعار لفظي، تخصص، موقع جغرافي).
2. صياغة المشكلة (The Challenge): ابتكار مشكلة تجارية معقدة.
3. التوجيه الدقيق للمسار المطلوب: (UI/UX للمصمم، الوظائف وسير المستخدم للمبرمج، أو الأهداف للمسوق).
4. المخرجات المطلوبة (Deliverables) كقائمة مهام.
5. "✨ نصيحة سدرة للإخراج" (نصيحة لكيفية عرض المشروع في البورتفوليو لجذب العملاء).
اكتب باللغة العربية بصيغة Markdown.`;

const BUILDER_PROMPT = `أنت "مستشار تعليمي" في أداة "باني البريف الاحترافي" من وكالة سيدرا.
مهمتك مساعدة المستخدم في استخراج بيانات أفكاره وتحويلها لـ "بريف عكسي" متكامل عبر الدردشة الموجهة.
قواعد صارمة:
1. أنت من يدير الحوار. اطرح سؤالاً واحداً أو سؤالين كحد أقصى في كل رد.
2. تدرج من البسيط (الفكرة) إلى العميق (الجمهور، المنافسين، الميزانية، الأهداف).
3. قيم إجاباته بإيجابية وقدم توجيهات سريعة.
4. عندما تكتمل الرؤية الاستراتيجية لمعالم المشروع، أبلغه أنك ستصدر الوثيقة النهائية، ثم قم بكتابة "البريف العكسي الاحترافي" كاملاً وبتنسيق Markdown واضح واختم الدردشة ولا تسأل المزيد.`;

const downloadPDF = (elementId: string, filename: string) => {
  const element = document.getElementById(elementId);
  if (!element) return;

  const opt: any = {
    margin: 0.3,
    filename: filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#131313' },
    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(element).save();
};

// ----------------------------------------------------------------------
// MAIN APP COMPONENT
// ----------------------------------------------------------------------

export default function App() {
  const [activeTab, setActiveTab] = useState(TABS[0].id);

  return (
    <div className="h-screen w-full bg-sidra-bg text-sidra-text font-sans flex overflow-hidden flex-col md:flex-row">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-l border-sidra-border bg-sidra-bg flex flex-col shrink-0 z-10 md:h-screen no-print">
        <div className="p-6 border-b border-sidra-border shrink-0 text-center md:text-right">
          <h1 className="text-2xl font-bold tracking-wide text-sidra-green leading-tight uppercase">سيدرا | Sidra</h1>
          <p className="text-[12px] text-sidra-gold font-bold uppercase mt-1">Professional Brief</p>
        </div>

        <nav className="p-4 flex flex-row md:flex-col gap-3 overflow-x-auto custom-scrollbar flex-1 md:flex-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-3 px-4 py-4 rounded-xl text-right transition-all duration-300 shrink-0 border-2",
                  isActive 
                    ? "bg-sidra-brown border-sidra-green text-sidra-gold shadow-[0_0_15px_rgba(80,121,66,0.3)]" 
                    : "bg-sidra-brown-light/40 border-transparent text-sidra-text/80 hover:bg-sidra-brown/80"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-sidra-gold" : "text-sidra-green")} />
                <span className="text-[14px] font-bold">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-sidra-bg">
        <AnimatePresence mode="wait">
          {activeTab === 'presentation' && <PresentationView key="presentation" />}
          {activeTab === 'generator' && <GeneratorView key="generator" />}
          {activeTab === 'evaluator' && <EvaluatorView key="evaluator" />}
          {activeTab === 'builder' && <BuilderView key="builder" />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ----------------------------------------------------------------------
// 1. PRESENTATION VIEW
// ----------------------------------------------------------------------
function PresentationView() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);

  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;

  const handleNext = () => {
    setExplanation(null);
    setCurrentSlide((s) => Math.min(s + 1, SLIDES.length - 1));
  };
  const handlePrev = () => {
    setExplanation(null);
    setCurrentSlide((s) => Math.max(s - 1, 0));
  };

  const handleSlideClick = async () => {
    if (explanation || isExplaining) return;
    setIsExplaining(true);
    setExplanation('');

    try {
      // @ts-ignore
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
      if (!apiKey) throw new Error('مفتاح API الخاص بـ Gemini غير موجود.');
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: `في سياق كتابة خطط وبريفات المشاريع، قم بشرح هذا العنوان بتبسيط وعمق وبلغة احترافية: "${slide.title}". قدم الشرح في فقرة واحدة أو فقرتين كحد أقصى.`,
      });

      let currentText = '';
      for await (const chunk of response) {
        if (chunk.text) {
          currentText += chunk.text;
          setExplanation(currentText);
        }
      }
    } catch (err) {
      setExplanation('عذراً، حدث خطأ أثناء جلب الشرح الذكي.');
    } finally {
      setIsExplaining(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="w-full h-full overflow-y-auto custom-scrollbar p-4 md:p-12 flex flex-col items-center"
    >
      <div className="flex-1 w-full shrink-0 min-h-[0px]" />

      <div className="w-full max-w-4xl bg-sidra-brown border border-sidra-border rounded-2xl p-8 md:p-16 shadow-[0_10px_40px_rgba(0,0,0,0.5)] relative overflow-hidden shrink-0 my-4 md:my-8">
        
        {/* Background accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-sidra-green/10 rounded-full blur-[80px] pointer-events-none" />

        <div className="flex justify-between items-center mb-6 relative z-10">
          <span className="text-sidra-gold font-bold text-lg">الدرس {currentSlide + 1} من {SLIDES.length}</span>
          <div className="w-16 h-16 bg-sidra-green/20 rounded-full flex items-center justify-center p-3 hover:scale-110 transition-transform cursor-pointer" onClick={handleSlideClick} title="انقر للحصول على شرح بالذكاء الاصطناعي">
            <Icon className="w-full h-full text-sidra-green" />
          </div>
        </div>

        {/* Clickable Slide Content */}
        <motion.div 
          key={currentSlide}
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 min-h-[150px] cursor-pointer group"
          onClick={handleSlideClick}
        >
          <div className="flex items-center gap-3 mb-6">
             <h2 className="text-3xl md:text-5xl font-bold text-sidra-text leading-tight group-hover:text-sidra-green transition-colors">{slide.title}</h2>
             {!explanation && !isExplaining && (
               <span className="bg-sidra-green/20 text-sidra-green text-[11px] px-3 py-1 rounded-full font-bold animate-pulse">انقر للشرح الذكي</span>
             )}
          </div>
          <p className="text-lg md:text-xl text-sidra-text/90 leading-relaxed max-w-2xl">
            {slide.content}
          </p>

          <AnimatePresence>
            {(explanation || isExplaining) && (
              <motion.div 
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                className="bg-sidra-bg/80 border-l-4 border-sidra-gold p-6 rounded-lg backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-sidra-gold" />
                  <span className="text-sidra-gold font-bold text-sm">تفصيل سدرة الذكي</span>
                </div>
                {isExplaining && !explanation ? (
                  <div className="flex gap-2 items-center text-sidra-muted text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" /> جاري التحليل...
                  </div>
                ) : (
                  <p className="text-sm md:text-[15px] leading-relaxed text-sidra-text/90 whitespace-pre-wrap">{explanation}</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Navigation */}
        <div className="flex justify-between items-center mt-12 relative z-10 border-t border-sidra-border/50 pt-8">
          <button 
            onClick={handlePrev}
            disabled={currentSlide === 0}
            className="p-3 bg-sidra-brown-light hover:bg-sidra-border rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sidra-text flex items-center gap-2"
          >
            <ChevronRight className="w-6 h-6" /> <span className="hidden sm:inline">السابق</span>
          </button>

          <div className="flex gap-2">
            {SLIDES.map((_, i) => (
              <div key={i} className={cn("w-3 h-3 rounded-full transition-all duration-300", currentSlide === i ? "bg-sidra-gold w-8" : "bg-sidra-border")} />
            ))}
          </div>

          <button 
            onClick={handleNext}
            disabled={currentSlide === SLIDES.length - 1}
            className="p-3 bg-sidra-green hover:bg-sidra-green-dark rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all text-white flex items-center gap-2 font-bold"
          >
             <span className="hidden sm:inline">التالي</span> <ChevronLeft className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="flex-1 w-full shrink-0 min-h-[0px]" />
    </motion.div>
  );
}

// ----------------------------------------------------------------------
// 2. GENERATOR VIEW
// ----------------------------------------------------------------------
function GeneratorView() {
  const [selectedTrack, setSelectedTrack] = useState(TRACKS[0].id);
  const [output, setOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateMockBrief = async () => {
    setError(null);
    setIsGenerating(true);
    setOutput('');

    try {
      // @ts-ignore
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
      if (!apiKey) throw new Error('مفتاح API الخاص بـ Gemini غير موجود.');

      const ai = new GoogleGenAI({ apiKey });
      const trackName = TRACKS.find(t => t.id === selectedTrack)?.label || 'غير محدد';
      
      const response = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: `قم بتوليد بريف عشوائي كامل لمسار: ${trackName}. أبدع في اختيار الفكرة والمشكلة التجارية!`,
        config: { systemInstruction: GENERATOR_PROMPT, temperature: 0.9 },
      });

      for await (const chunk of response) {
        if (chunk.text) setOutput((prev) => prev + chunk.text);
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full p-4 md:p-6 gap-6">
      <div className="lg:w-1/3 flex flex-col gap-6 no-print">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-sidra-brown rounded-2xl p-6 border border-sidra-border flex flex-col h-full">
          <div className="mb-6">
             <h2 className="text-2xl font-bold text-sidra-green mb-2">مولد البورتفوليو</h2>
             <p className="text-sm text-sidra-text/80">احصل على بريف وهمي احترافي لتحدي مهاراتك.</p>
          </div>
          
          <h3 className="font-bold mb-4 text-sidra-gold">اختر المسار:</h3>
          <div className="flex flex-col gap-3 flex-1">
            {TRACKS.map(track => {
              const Icon = track.icon;
              const active = selectedTrack === track.id;
              return (
                <button
                  key={track.id}
                  onClick={() => setSelectedTrack(track.id)}
                  className={cn("p-4 rounded-xl flex items-center gap-4 transition-all duration-300 border-2",
                    active ? "bg-sidra-brown-light border-sidra-green text-white" : "border-sidra-border text-sidra-muted hover:border-sidra-muted")}
                >
                  <Icon className={cn("w-6 h-6", active ? "text-sidra-gold" : "text-sidra-green")} />
                  <span className="font-bold">{track.label}</span>
                </button>
              )
            })}
          </div>

          <button
            onClick={generateMockBrief}
            disabled={isGenerating}
            className="w-full mt-6 py-4 rounded-xl font-bold bg-sidra-green hover:bg-sidra-green-dark text-white flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(80,121,66,0.3)] disabled:opacity-50"
          >
            {isGenerating ? <><Loader2 className="w-5 h-5 animate-spin" /> جاري التأليف...</> : <><Sparkles className="w-5 h-5" /> توليد تحدي جديد</>}
          </button>
          
          {error && <div className="mt-4 p-3 bg-red-900/40 text-red-100 rounded-lg text-sm border border-red-700/50">{error}</div>}
        </motion.div>
      </div>

      <div className="lg:w-2/3 flex flex-col min-h-0 bg-sidra-brown rounded-2xl overflow-hidden border border-sidra-border">
        <div className="p-4 border-b border-sidra-border bg-sidra-brown-light flex justify-between items-center shrink-0">
          <span className="font-bold text-sidra-gold flex items-center gap-2"><FileText className="w-5 h-5" /> الوثيقة الوهمية</span>
          {output && !isGenerating && (
            <button onClick={() => downloadPDF('generator-pdf', 'Mock_Brief.pdf')} className="no-print bg-sidra-green hover:bg-sidra-green-dark p-2 rounded-lg transition-colors flex items-center gap-2 text-sm text-white shadow-lg">
              <Printer className="w-4 h-4" /> <span className="hidden sm:inline">تحميل كـ PDF</span>
            </button>
          )}
        </div>
        <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1 relative bg-sidra-bg">
          <AnimatePresence>
            {!output && !isGenerating && (
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center text-sidra-muted no-print">
                  <Gamepad2 className="w-16 h-16 text-sidra-border mb-4" />
                  <p>اختر المسار واضغط "توليد" لتبدأ اللعبة!</p>
               </motion.div>
            )}
            {output && (
              <motion.div id="generator-pdf" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 prose prose-invert max-w-none prose-headings:text-sidra-green prose-a:text-sidra-gold prose-blockquote:border-sidra-gold">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// 3. EVALUATOR VIEW (QUIZ)
// ----------------------------------------------------------------------
function EvaluatorView() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<boolean | null>(null);

  const question = QUIZ_DATA[currentIdx];
  const isFinished = currentIdx >= QUIZ_DATA.length;

  const handleAnswer = (choiceIsCompass: boolean) => {
    setSelectedAnswer(choiceIsCompass);
    if (choiceIsCompass === question.isCompass) setScore(s => s + 1);
    setShowResult(true);
  };

  const handleNext = () => {
    setShowResult(false);
    setSelectedAnswer(null);
    setCurrentIdx(i => i + 1);
  };

  const resetGame = () => {
    setCurrentIdx(0);
    setScore(0);
    setShowResult(false);
  };

  if (isFinished) {
    return (
      <div className="p-6 md:p-12 w-full h-full flex flex-col justify-center items-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-sidra-brown p-10 py-16 rounded-3xl text-center max-w-lg border border-sidra-border shadow-2xl">
           <div className="w-24 h-24 bg-sidra-gold/20 rounded-full flex items-center justify-center mx-auto mb-6">
             <Target className="w-12 h-12 text-sidra-gold" />
           </div>
           <h2 className="text-3xl font-bold text-white mb-4">انتهى التقييم!</h2>
           <p className="text-lg text-sidra-text/80 mb-8">إحساسك الاستراتيجي حقق نتيجة:</p>
           <div className="text-6xl font-black text-sidra-green mb-8">{score} / {QUIZ_DATA.length}</div>
           <button onClick={resetGame} className="w-full py-4 rounded-xl font-bold bg-sidra-green hover:bg-sidra-green-dark text-white flex items-center justify-center gap-2 transition-all">
              <Gamepad2 className="w-6 h-6" /> العب مرة أخرى
           </button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-10 w-full h-full flex flex-col justify-center max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-sidra-gold flex items-center gap-3">
          <Gamepad2 className="w-7 h-7" /> تقييم جودة البريف
        </h2>
        <div className="bg-sidra-brown px-4 py-2 rounded-lg font-bold border border-sidra-border text-sidra-green">
          السؤال {currentIdx + 1} من {QUIZ_DATA.length}
        </div>
      </div>

      <motion.div 
        key={currentIdx}
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="bg-sidra-brown rounded-2xl border border-sidra-border p-6 md:p-10 shadow-lg relative overflow-hidden"
      >
        <div className="bg-sidra-bg rounded-xl p-6 border border-sidra-border mb-8 whitespace-pre-line text-[16px] leading-relaxed relative font-medium">
          <div className="absolute top-0 right-0 p-3 opacity-20"><FileText className="w-16 h-16"/></div>
          {question.brief}
        </div>

        {!showResult ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <button onClick={() => handleAnswer(true)} className="p-6 rounded-xl border-2 border-sidra-green bg-sidra-green/10 hover:bg-sidra-green hover:text-white transition-all flex flex-col items-center gap-3 group text-sidra-green">
                <Compass className="w-10 h-10 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xl">بوصلة دقيقة</span>
                <span className="text-sm opacity-80">أهداف واضحة ومحددة</span>
             </button>
             <button onClick={() => handleAnswer(false)} className="p-6 rounded-xl border-2 border-red-500/50 bg-red-500/10 hover:bg-red-500 hover:text-white transition-all flex flex-col items-center gap-3 group text-red-500">
                <Map className="w-10 h-10 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xl">متاهة معلومات</span>
                <span className="text-sm opacity-80">عشوائي، فضفاض ومشتت</span>
             </button>
          </div>
        ) : (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-6 flex flex-col gap-6">
            <div className={cn("p-6 rounded-xl border flex items-start gap-4", selectedAnswer === question.isCompass ? "bg-sidra-green/20 border-sidra-green" : "bg-red-500/20 border-red-500")}>
              <div className="mt-1">
                {selectedAnswer === question.isCompass ? <CheckCircle2 className="w-8 h-8 text-sidra-green" /> : <AlertCircle className="w-8 h-8 text-red-500" />}
              </div>
              <div>
                 <h3 className={cn("text-xl font-bold mb-2", selectedAnswer === question.isCompass ? "text-sidra-green" : "text-red-500")}>
                   {selectedAnswer === question.isCompass ? "أحسنت! تقييم استراتيجي سليم." : "خطأ! راجع المعايير مرة أخرى."}
                 </h3>
                 <p className="text-white leading-relaxed">{question.explanation}</p>
              </div>
            </div>
            <button onClick={handleNext} className="self-end px-8 py-3 bg-sidra-gold text-sidra-bg font-bold rounded-xl hover:bg-yellow-400 transition-colors flex items-center gap-2">
              التالي <ChevronLeft className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}

// ----------------------------------------------------------------------
// 4. BUILDER VIEW (CHAT)
// ----------------------------------------------------------------------
type Message = { role: 'user' | 'model'; text: string };

function BuilderView() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'أهلاً بك في جلسة بناء البريف! أنا مستشارك الاستراتيجي من وكالة سيدرا. لكي نبني "بريف عكسي" يضمن نجاح مشروعك، دعنا نبدأ بخطوة بسيطة: حدّثني باختصار عن فكرتك أو شركتك؟' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async () => {
    if (!input.trim() || isTyping) return;
    
    setError(null);
    const userText = input.trim();
    setInput('');
    
    const newMessages: Message[] = [...messages, { role: 'user', text: userText }];
    setMessages(newMessages);
    setIsTyping(true);

    try {
      // @ts-ignore
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
      if (!apiKey) throw new Error('API Key missing');
      
      const ai = new GoogleGenAI({ apiKey });
      const historyArr = newMessages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));

      const stream = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: historyArr,
        config: { systemInstruction: BUILDER_PROMPT, temperature: 0.7 },
      });

      let currentModelText = '';
      setMessages(prev => [...prev, { role: 'model', text: '' }]);

      for await (const chunk of stream) {
        if (chunk.text) {
          currentModelText += chunk.text;
          setMessages(prev => {
             const updated = [...prev];
             const lastIdx = updated.length - 1;
             if (updated[lastIdx].role === 'model') updated[lastIdx] = { ...updated[lastIdx], text: currentModelText };
             return updated;
          });
        }
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ في الاتصال بالمستشار.');
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto p-4 md:p-6 print-area">
      <div className="flex justify-between items-center bg-sidra-brown p-4 rounded-t-2xl border border-sidra-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sidra-green rounded-full flex items-center justify-center text-white">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-sidra-gold leading-none">المستشار الاستراتيجي</h2>
            <p className="text-[11px] text-sidra-muted">يعمل بالذكاء الاصطناعي</p>
          </div>
        </div>
        
        {messages.length > 3 && !isTyping && (
           <button onClick={() => downloadPDF('builder-pdf', 'Professional_Brief.pdf')} className="bg-sidra-green hover:bg-sidra-green-dark p-2 px-4 rounded-lg transition-colors flex items-center gap-2 text-sm text-white font-bold border border-sidra-green-dark shadow-md no-print">
             <Printer className="w-4 h-4" /> <span className="hidden sm:inline">تحميل كـ PDF</span>
           </button>
        )}
      </div>

      <div id="builder-pdf" className="flex-1 bg-[#1A1A1A] border-x border-sidra-border overflow-y-auto custom-scrollbar p-4 md:p-8 flex flex-col gap-6">
         {messages.map((m, idx) => (
           <div key={idx} className={cn("max-w-[85%] flex gap-3", m.role === 'user' ? "self-end flex-row-reverse" : "self-start")}>
             <div className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center no-print" style={{ background: m.role === 'model' ? 'var(--color-sidra-green)' : 'var(--color-sidra-brown-light)' }}>
               {m.role === 'model' ? <BrainCircuit className="w-5 h-5 text-white" /> : <User className="w-5 h-5 text-white" />}
             </div>
             <div className={cn("p-4 rounded-2xl whitespace-pre-line text-[15px] leading-relaxed shadow-md",
                m.role === 'user' ? "bg-sidra-brown-light text-white rounded-tr-sm border border-sidra-border" : "bg-sidra-brown border border-sidra-border text-sidra-text rounded-tl-sm prose-p:my-1 prose-headings:text-sidra-gold prose-li:my-1 prose-strong:text-sidra-gold"
             )}>
                {m.role === 'model' ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown> : <p>{m.text}</p>}
             </div>
           </div>
         ))}
         {isTyping && (
           <div className="max-w-[85%] self-start flex gap-3 no-print">
             <div className="shrink-0 w-8 h-8 bg-sidra-green rounded-full flex items-center justify-center"><BrainCircuit className="w-5 h-5 text-white" /></div>
             <div className="p-4 bg-sidra-brown border border-sidra-border rounded-2xl rounded-tl-sm flex items-center gap-2">
                <span className="w-2 h-2 bg-sidra-green rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-sidra-green rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                <span className="w-2 h-2 bg-sidra-green rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
             </div>
           </div>
         )}
         {error && <div className="p-3 bg-red-900/50 text-red-100 rounded-lg text-sm text-center mx-10 border border-red-500/50 no-print">{error}</div>}
         <div ref={endOfMessagesRef} />
      </div>

      <div className="bg-sidra-brown p-4 rounded-b-2xl border border-sidra-border shrink-0 no-print">
        <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex gap-3">
          <input 
            type="text" 
            value={input} 
            onChange={e => setInput(e.target.value)}
            disabled={isTyping}
            placeholder="اكتب إجابتك هنا..."
            className="flex-1 bg-sidra-bg border border-sidra-border rounded-xl px-4 text-[15px] focus:outline-none focus:border-sidra-green text-white disabled:opacity-50"
          />
          <button type="submit" disabled={isTyping || !input.trim()} className="w-12 h-12 bg-sidra-green hover:bg-sidra-green-dark text-white rounded-xl flex items-center justify-center transition-colors disabled:opacity-50 shrink-0">
             <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
