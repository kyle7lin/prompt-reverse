import React, { useState } from 'react';

interface PromptDisplayProps {
  content: string;
}

const PromptDisplay: React.FC<PromptDisplayProps> = ({ content }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = content;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sections = content.split(/(?=### )/g);

  return (
    <div className="bg-surface rounded-2xl shadow-card border border-google-border overflow-hidden">
      
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-google-border bg-gray-50/50">
        <div className="flex items-center gap-2">
           <div className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center text-google-blue">
             <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
           </div>
           <div>
             <h3 className="text-sm font-medium text-google-dark">生成的 Prompt</h3>
             <p className="text-xs text-google-gray">Markdown 格式</p>
           </div>
        </div>
        
        <button
          onClick={handleCopy}
          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors border ${
            copied 
              ? 'bg-green-50 text-google-green border-green-200' 
              : 'bg-white text-google-gray border-google-border hover:bg-gray-50 hover:text-google-dark'
          }`}
        >
          {copied ? '已复制' : '复制全部'}
        </button>
      </div>
      
      {/* Content */}
      <div className="p-8 space-y-8 bg-white">
        {sections.map((section, idx) => {
          if (!section.trim()) return null;
          const isHeader = section.startsWith('### ');
          const title = isHeader ? section.split('\n')[0].replace('###', '').trim() : '';
          const body = isHeader ? section.substring(section.indexOf('\n') + 1) : section;
          
          const titleColorClass = title.includes('Role') ? 'text-google-blue' :
                                  title.includes('Constraints') ? 'text-google-red' :
                                  title.includes('Examples') ? 'text-google-green' :
                                  'text-google-dark';

          return (
            <div key={idx} className="group">
              {title && (
                 <h4 className={`text-sm font-bold uppercase tracking-wide mb-3 ${titleColorClass}`}>
                    {title}
                 </h4>
              )}
              
              <div className={`prose max-w-none font-mono text-sm leading-relaxed text-google-dark ${
                  title.includes('Examples') ? 'bg-gray-50 p-4 rounded-lg border border-google-border' : ''
              }`}>
                <pre className="whitespace-pre-wrap font-mono bg-transparent p-0 m-0 font-normal">
                    {body.trim()}
                </pre>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PromptDisplay;