import React, { useState, useRef, useEffect } from 'react';
import { AnalysisMode, ProcessingStatus, CodeFile, AnalysisPreview } from './types';
import { generateAppPreview, generateFinalPrompt, analyzeCodeFiles, polishUserRequirement } from './services/geminiService';
import { extractFramesFromVideo, readCodeFiles, readImageFiles } from './utils/fileHelpers';
import PromptDisplay from './components/PromptDisplay';

// --- Visual Step Component ---
const StepIndicator = ({ currentStep }: { currentStep: number }) => (
  <div className="flex items-center justify-center gap-4 md:gap-8 mb-12 select-none animate-fade-in relative z-10">
    {/* Step 1: Upload */}
    <div className="flex flex-col items-center gap-2 group">
      <div className={`w-12 h-12 rounded-full border shadow-sm flex items-center justify-center transition-all ${
        currentStep >= 1 ? 'bg-white border-google-blue text-google-blue' : 'bg-white border-google-border text-google-gray'
      }`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
      </div>
      <span className={`text-xs font-medium uppercase tracking-wide ${currentStep >= 1 ? 'text-google-blue' : 'text-google-gray'}`}>1. 上传</span>
    </div>

    <div className={`h-px w-8 md:w-16 transition-colors ${currentStep >= 2 ? 'bg-google-blue' : 'bg-google-border'}`}></div>

    {/* Step 2: Identify/Preview */}
    <div className="flex flex-col items-center gap-2 group">
      <div className={`w-12 h-12 rounded-full border shadow-sm flex items-center justify-center transition-all ${
        currentStep >= 2 ? 'bg-white border-google-blue text-google-blue' : 'bg-white border-google-border text-google-gray'
      }`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      </div>
      <span className={`text-xs font-medium uppercase tracking-wide ${currentStep >= 2 ? 'text-google-blue' : 'text-google-gray'}`}>2. 识别</span>
    </div>

    <div className={`h-px w-8 md:w-16 transition-colors ${currentStep >= 3 ? 'bg-google-blue' : 'bg-google-border'}`}></div>

    {/* Step 3: Generate */}
    <div className="flex flex-col items-center gap-2 group">
      <div className={`w-12 h-12 rounded-full border shadow-sm flex items-center justify-center transition-all ${
        currentStep >= 3 ? 'bg-white border-google-blue text-google-blue' : 'bg-white border-google-border text-google-gray'
      }`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      </div>
      <span className={`text-xs font-medium uppercase tracking-wide ${currentStep >= 3 ? 'text-google-blue' : 'text-google-gray'}`}>3. 生成</span>
    </div>
  </div>
);

// --- New Decorative Background Component ---
const DecorativeBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {/* 1. Top Left: Mock Code Snippet */}
    <div className="absolute top-24 left-[-20px] md:left-[5%] animate-float transform -rotate-6 opacity-60 md:opacity-100">
      <div className="bg-white/60 backdrop-blur-md border border-white/50 p-4 rounded-xl shadow-glass w-48">
        <div className="flex gap-1.5 mb-3">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
        </div>
        <div className="space-y-1.5">
          <div className="h-2 bg-gray-300 rounded w-3/4"></div>
          <div className="h-2 bg-gray-300 rounded w-1/2"></div>
          <div className="h-2 bg-blue-300/50 rounded w-full"></div>
          <div className="h-2 bg-gray-300 rounded w-2/3"></div>
        </div>
      </div>
    </div>

    {/* 2. Top Right: Mock Video Player UI */}
    <div className="absolute top-32 right-[-20px] md:right-[5%] animate-float-delayed transform rotate-12 opacity-60 md:opacity-100">
      <div className="bg-white/60 backdrop-blur-md border border-white/50 p-3 rounded-2xl shadow-glass w-40 h-32 flex flex-col justify-between">
         <div className="w-full h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg flex items-center justify-center">
            <div className="w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow-sm">
               <svg className="w-4 h-4 text-indigo-500 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
         </div>
         <div className="flex items-center gap-2">
           <div className="h-1.5 flex-1 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full w-1/3 bg-indigo-500 rounded-full"></div>
           </div>
           <div className="text-[8px] text-gray-500 font-mono">00:42</div>
         </div>
      </div>
    </div>

    {/* 4. Bottom Right: Abstract Wireframe */}
    <div className="absolute top-[45%] right-[2%] md:right-[12%] animate-float transform -rotate-3 opacity-50 md:opacity-90 hidden md:block">
       <div className="bg-white/70 backdrop-blur-md border border-white/50 p-4 rounded-xl shadow-glass w-44">
          <div className="flex justify-between items-center mb-4">
             <div className="w-8 h-8 rounded-full bg-gray-200"></div>
             <div className="w-16 h-2 bg-gray-200 rounded"></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
             <div className="h-16 bg-gray-100 rounded-lg border border-gray-200 border-dashed"></div>
             <div className="h-16 bg-gray-100 rounded-lg border border-gray-200 border-dashed"></div>
             <div className="h-16 bg-gray-100 rounded-lg border border-gray-200 border-dashed"></div>
             <div className="h-16 bg-gray-100 rounded-lg border border-gray-200 border-dashed"></div>
          </div>
       </div>
    </div>

    {/* 5. Center Abstract Gradient Orbs */}
    <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-to-r from-blue-100/40 via-purple-100/30 to-pink-100/40 rounded-full blur-3xl z-[-1]"></div>
  </div>
);

const App: React.FC = () => {
  const [mode, setMode] = useState<AnalysisMode>(AnalysisMode.VIDEO);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<AnalysisPreview | null>(null);
  
  // Stored media for 2-step process
  const [extractedMedia, setExtractedMedia] = useState<string[]>([]);

  // Selection & Customization State
  const [activeFeatures, setActiveFeatures] = useState<string[]>([]);
  const [activeNoise, setActiveNoise] = useState<string[]>([]);
  const [userRequirements, setUserRequirements] = useState<string>("");
  const [isPolishing, setIsPolishing] = useState<boolean>(false);

  const [selectedVideoName, setSelectedVideoName] = useState<string | null>(null);
  const [selectedCodeFiles, setSelectedCodeFiles] = useState<CodeFile[]>([]);
  const [selectedImageCount, setSelectedImageCount] = useState<number>(0);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Initialize interactive state when preview data loads
  useEffect(() => {
    if (previewData) {
      setActiveFeatures(previewData.coreFeatures);
      setActiveNoise(previewData.ignoredNoise);
    }
  }, [previewData]);

  const resetState = () => {
    setStatus(ProcessingStatus.IDLE);
    setResult(null);
    setError(null);
    setPreviewData(null);
    setExtractedMedia([]);
    setActiveFeatures([]);
    setActiveNoise([]);
    setUserRequirements("");
    
    setSelectedVideoName(null);
    setSelectedCodeFiles([]);
    setSelectedImageCount(0);
  };

  const handleModeSwitch = (newMode: AnalysisMode) => {
    if (mode === newMode) return;
    setMode(newMode);
    resetState();
  };

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        setError("请选择有效的视频文件");
        return;
      }
      setSelectedVideoName(file.name);
      setError(null);
      setResult(null);
      setPreviewData(null);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          setSelectedImageCount(e.target.files.length);
          setError(null);
          setResult(null);
          setPreviewData(null);
      }
  };

  const handleCodeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setStatus(ProcessingStatus.READING_FILES);
      try {
        const files = await readCodeFiles(e.target.files);
        if (files.length === 0) {
          setError("未找到可读取的代码文件");
          setStatus(ProcessingStatus.IDLE);
          return;
        }
        setSelectedCodeFiles(files);
        setError(null);
        setResult(null);
      } catch (err) {
        setError("读取文件失败");
      } finally {
        setStatus(ProcessingStatus.IDLE);
      }
    }
  };

  const toggleFeature = (feat: string) => {
    if (activeFeatures.includes(feat)) {
      setActiveFeatures(activeFeatures.filter(f => f !== feat));
    } else {
      setActiveFeatures([...activeFeatures, feat]);
    }
  };

  const toggleNoise = (noise: string) => {
    if (activeNoise.includes(noise)) {
      setActiveNoise(activeNoise.filter(n => n !== noise));
    } else {
      setActiveNoise([...activeNoise, noise]);
    }
  };

  const handlePolishRequirements = async () => {
    if (!userRequirements.trim() || isPolishing) return;
    
    setIsPolishing(true);
    try {
      const polished = await polishUserRequirement(userRequirements);
      setUserRequirements(polished);
    } catch (e) {
      // Fail silently or just keep original text
      console.error(e);
    } finally {
      setIsPolishing(false);
    }
  };

  // --- Step 1: Start Analysis (Get Preview) ---

  const startAnalysis = async () => {
    try {
      if (mode === AnalysisMode.VIDEO) {
        const file = videoInputRef.current?.files?.[0];
        if (!file) return;

        setStatus(ProcessingStatus.EXTRACTING_FRAMES);
        const frames = await extractFramesFromVideo(file, 8);
        setExtractedMedia(frames);

        setStatus(ProcessingStatus.ANALYZING_PREVIEW);
        const preview = await generateAppPreview(frames, 'VIDEO');
        setPreviewData(preview);
        setStatus(ProcessingStatus.PREVIEW_READY);

      } else if (mode === AnalysisMode.IMAGE) {
        const files = imageInputRef.current?.files;
        if (!files || files.length === 0) return;

        setStatus(ProcessingStatus.READING_IMAGES);
        const images = await readImageFiles(files);
        setExtractedMedia(images);

        setStatus(ProcessingStatus.ANALYZING_PREVIEW);
        const preview = await generateAppPreview(images, 'IMAGE');
        setPreviewData(preview);
        setStatus(ProcessingStatus.PREVIEW_READY);

      } else {
        // Code Mode - Direct process for now
        if (selectedCodeFiles.length === 0) return;
        setStatus(ProcessingStatus.GENERATING_PROMPT);
        const response = await analyzeCodeFiles(selectedCodeFiles);
        setResult(response);
        setStatus(ProcessingStatus.COMPLETED);
      }
    } catch (err) {
      console.error(err);
      setError("分析失败，请稍后重试");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  // --- Step 2: Confirm & Generate ---

  const confirmAndGenerate = async () => {
    if (!previewData || extractedMedia.length === 0) return;

    try {
      setStatus(ProcessingStatus.GENERATING_PROMPT);
      
      const response = await generateFinalPrompt(extractedMedia, previewData, {
        activeFeatures,
        confirmedNoise: activeNoise,
        additionalRequirements: userRequirements
      });
      
      setResult(response);
      setStatus(ProcessingStatus.COMPLETED);
    } catch (err) {
      console.error(err);
      setError("生成 Prompt 失败");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  const triggerInput = () => {
      if (isLoading) return;
      if (mode === AnalysisMode.VIDEO) videoInputRef.current?.click();
      else if (mode === AnalysisMode.IMAGE) imageInputRef.current?.click();
      else codeInputRef.current?.click();
  };

  const isLoading = status === ProcessingStatus.ANALYZING_PREVIEW || 
                    status === ProcessingStatus.EXTRACTING_FRAMES || 
                    status === ProcessingStatus.READING_FILES || 
                    status === ProcessingStatus.READING_IMAGES ||
                    status === ProcessingStatus.GENERATING_PROMPT;

  // Helper text
  const hasSelection = selectedVideoName || selectedImageCount > 0 || selectedCodeFiles.length > 0;
  
  const getButtonText = () => {
      if (mode === AnalysisMode.VIDEO) return selectedVideoName;
      if (mode === AnalysisMode.IMAGE) return `${selectedImageCount} 张截图`;
      return `${selectedCodeFiles.length} 个文件`;
  };

  // Determine current visual step
  let currentStep = 1;
  if (status === ProcessingStatus.PREVIEW_READY || status === ProcessingStatus.ANALYZING_PREVIEW) currentStep = 2;
  if (status === ProcessingStatus.GENERATING_PROMPT || status === ProcessingStatus.COMPLETED) currentStep = 3;

  return (
    <div className="min-h-screen relative flex flex-col items-center pt-16 pb-20 px-4 overflow-hidden">
      
      {/* Background Decorations */}
      <DecorativeBackground />

      {/* 1. Simple Header */}
      <div className="text-center mb-10 space-y-2 animate-fade-in relative z-10">
        <div className="flex items-center justify-center gap-2 mb-4">
           {/* Google Colors Logo */}
           <div className="flex gap-1">
             <div className="w-2 h-2 rounded-full bg-google-blue"></div>
             <div className="w-2 h-2 rounded-full bg-google-red"></div>
             <div className="w-2 h-2 rounded-full bg-google-yellow"></div>
             <div className="w-2 h-2 rounded-full bg-google-green"></div>
           </div>
           <span className="text-xs font-bold text-google-gray tracking-wider uppercase">Gemini Lab</span>
        </div>
        <h1 className="text-4xl font-sans font-normal text-google-dark">
          Gemini 提示词生成器
        </h1>
        <p className="text-google-gray max-w-md mx-auto text-lg">
          智能过滤干扰信息，用 AI 精准复刻 App
        </p>
      </div>

      {/* 2. Visual Step Diagram */}
      <StepIndicator currentStep={currentStep} />

      {/* 3. Main Card */}
      <div className="w-full max-w-3xl bg-surface/80 backdrop-blur-sm rounded-2xl shadow-card hover:shadow-card-hover transition-shadow duration-300 overflow-hidden border border-google-border relative z-10">
          
        {/* Tabs (Only show if not in deep process) */}
        {!previewData && !result && (
          <div className="flex border-b border-google-border">
            {[
              { id: AnalysisMode.VIDEO, label: '视频分析' },
              { id: AnalysisMode.IMAGE, label: '截图分析' },
              { id: AnalysisMode.CODE, label: '代码库分析' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleModeSwitch(tab.id as AnalysisMode)}
                className={`flex-1 py-4 text-sm font-medium transition-colors relative ${
                  mode === tab.id 
                    ? 'text-google-blue bg-blue-50/50' 
                    : 'text-google-gray hover:text-google-dark hover:bg-gray-50'
                }`}
              >
                {tab.label}
                {mode === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-google-blue"></div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Content Area */}
        <div className="p-8">

          {/* STATE: PREVIEW READY (Diagnosis Report) */}
          {status === ProcessingStatus.PREVIEW_READY && previewData ? (
             <div className="animate-fade-in space-y-8">
                <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                   <div className="p-2 bg-white rounded-lg shadow-sm text-google-blue">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                   </div>
                   <div className="space-y-1">
                      <h3 className="font-bold text-google-dark text-lg">识别成功：{previewData.appName}</h3>
                      <p className="text-google-gray text-sm">{previewData.summary}</p>
                   </div>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                   {/* Features Section */}
                   <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-google-gray uppercase tracking-wider flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-google-green"></span> 核心功能
                        </h4>
                        <span className="text-xs text-google-gray">点击移除</span>
                      </div>
                      <div className="flex flex-col gap-2">
                         {previewData.coreFeatures.map((feat, idx) => {
                           const isActive = activeFeatures.includes(feat);
                           return (
                             <button
                               key={idx}
                               onClick={() => toggleFeature(feat)}
                               className={`text-left text-sm px-3 py-2 rounded-lg border transition-all ${
                                 isActive 
                                  ? 'bg-green-50 border-green-200 text-google-dark shadow-sm' 
                                  : 'bg-gray-50 border-transparent text-gray-400 line-through decoration-gray-400'
                               }`}
                             >
                               <div className="flex items-center gap-2">
                                 {isActive ? (
                                    <svg className="w-4 h-4 text-google-green shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                 ) : (
                                    <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                 )}
                                 <span>{feat}</span>
                               </div>
                             </button>
                           );
                         })}
                      </div>
                   </div>

                   {/* Noise Section */}
                   <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-google-gray uppercase tracking-wider flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-google-red"></span> 识别到的噪音
                        </h4>
                        <span className="text-xs text-google-gray">点击保留 (不过滤)</span>
                      </div>
                      {previewData.ignoredNoise.length > 0 ? (
                        <div className="flex flex-col gap-2">
                          {previewData.ignoredNoise.map((noise, idx) => {
                             const isActive = activeNoise.includes(noise);
                             return (
                              <button
                                key={idx}
                                onClick={() => toggleNoise(noise)}
                                className={`text-left text-sm px-3 py-2 rounded-lg border transition-all ${
                                  isActive 
                                    ? 'bg-red-50 border-red-200 text-google-dark shadow-sm opacity-90' 
                                    : 'bg-gray-50 border-transparent text-gray-400 line-through'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {isActive ? (
                                    <svg className="w-4 h-4 text-google-red shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                                  ) : (
                                    <svg className="w-4 h-4 text-gray-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                  )}
                                  <span>{noise}</span>
                                </div>
                              </button>
                             );
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400 italic py-2">未检测到明显干扰</p>
                      )}
                   </div>
                </div>

                {/* Custom Requirements Section */}
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-google-gray uppercase tracking-wider">
                     补充需求 / 个性化修改
                  </h4>
                  <div className="relative">
                    <textarea
                      value={userRequirements}
                      onChange={(e) => setUserRequirements(e.target.value)}
                      placeholder="例如：把界面风格改成极简主义，添加一个深色模式开关..."
                      className="w-full h-24 p-3 pr-12 text-sm text-google-dark bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-google-blue focus:ring-1 focus:ring-google-blue transition-all resize-none"
                    />
                    <button
                      onClick={handlePolishRequirements}
                      disabled={isPolishing || !userRequirements.trim()}
                      className={`absolute right-2 bottom-2 p-1.5 rounded-md transition-colors ${
                        !userRequirements.trim() 
                          ? 'text-gray-300 cursor-not-allowed' 
                          : 'text-google-blue hover:bg-blue-100'
                      }`}
                      title="AI 润色需求"
                    >
                      {isPolishing ? (
                        <div className="w-5 h-5 border-2 border-blue-200 border-t-google-blue rounded-full animate-spin"></div>
                      ) : (
                         <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-google-gray">点击右下角闪电图标，让 AI 将你的口语需求转化为技术术语。</p>
                </div>

                <div className="pt-4 flex items-center gap-4 justify-end border-t border-gray-100">
                   <button 
                     onClick={resetState}
                     className="px-6 py-2.5 rounded-full text-sm font-medium text-google-gray hover:bg-gray-100 transition-colors"
                   >
                     重试
                   </button>
                   <button 
                     onClick={confirmAndGenerate}
                     className="bg-google-blue hover:bg-google-blueHover text-white px-8 py-2.5 rounded-full font-medium shadow-md transition-transform active:scale-95 flex items-center gap-2"
                   >
                     <span>确认并生成 Prompt</span>
                     <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                   </button>
                </div>
             </div>
          ) : (
            // STATE: UPLOAD / LOADING / RESULT
            <div 
              className={`relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer min-h-[240px] flex flex-col items-center justify-center text-center p-6 ${
                hasSelection && !isLoading && !result
                  ? 'border-google-blue bg-blue-50/20' 
                  : result 
                  ? 'border-transparent' // Hide border when showing result? No, keep layout
                  : 'border-google-border hover:border-google-blue hover:bg-gray-50'
              } ${result ? 'hidden' : ''}`} // Hide upload area completely if result is there, to use PromptDisplay below
              onClick={() => !isLoading && !previewData && triggerInput()}
            >
               <input type="file" accept="video/*" ref={videoInputRef} className="hidden" onChange={handleVideoSelect} disabled={isLoading} />
               <input type="file" accept="image/*" multiple ref={imageInputRef} className="hidden" onChange={handleImageSelect} disabled={isLoading} />
               <input type="file" multiple ref={codeInputRef} 
                // @ts-ignore
               webkitdirectory="" className="hidden" onChange={handleCodeSelect} disabled={isLoading} />

               {isLoading ? (
                 <div className="flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-google-border border-t-google-blue rounded-full animate-spin mb-6"></div>
                    <h3 className="text-lg font-medium text-google-dark mb-2">
                       {status === ProcessingStatus.ANALYZING_PREVIEW ? "正在识别 APP 内容..." : "正在编写系统 Prompt..."}
                    </h3>
                    <p className="text-google-gray text-sm">
                       {status === ProcessingStatus.ANALYZING_PREVIEW ? "Gemini 正在区分 UI 界面与背景干扰" : "整合分析结果中"}
                    </p>
                 </div>
               ) : hasSelection ? (
                 <div className="animate-fade-in flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-google-blue flex items-center justify-center mb-3">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <p className="text-lg font-medium text-google-dark mb-1">{getButtonText()}</p>
                    <p className="text-sm text-google-gray mb-6">已准备就绪</p>
                    <button 
                      onClick={(e) => { e.stopPropagation(); startAnalysis(); }}
                      className="bg-google-blue hover:bg-google-blueHover text-white px-8 py-2.5 rounded-full font-medium shadow-md transition-transform active:scale-95 flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-1.07 3.97-2.9 5.06z"/></svg>
                      {mode === AnalysisMode.CODE ? '开始生成' : '开始智能识别'}
                    </button>
                 </div>
               ) : (
                 <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-google-gray">
                       {mode === AnalysisMode.VIDEO && <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>}
                       {mode === AnalysisMode.IMAGE && <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
                       {mode === AnalysisMode.CODE && <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>}
                    </div>
                    <div className="space-y-1">
                      <p className="text-google-dark font-medium">点击上传</p>
                      <p className="text-sm text-google-gray">
                        {mode === AnalysisMode.VIDEO ? "支持 MP4/MOV" : mode === AnalysisMode.IMAGE ? "支持多张截图" : "选择代码文件夹"}
                      </p>
                    </div>
                 </div>
               )}
            </div>
          )}

            {/* Error Toast */}
            {error && (
              <div className="mt-4 p-3 bg-red-50 text-google-red text-sm rounded-lg flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                {error}
              </div>
            )}
        </div>
      </div>

      {/* 4. Results Section */}
      {result && (
        <div className="w-full max-w-3xl mt-12 animate-fade-in relative z-10">
           <div className="flex justify-between items-center mb-4">
             <h3 className="text-google-dark font-medium">生成结果</h3>
             <button onClick={resetState} className="text-sm text-google-blue hover:underline">开始新任务</button>
           </div>
           <PromptDisplay content={result} />
        </div>
      )}

    </div>
  );
};

export default App;