import { GoogleGenAI, GenerateContentResponse, Type, Schema } from "@google/genai";
import { CodeFile, AnalysisPreview } from '../types';

// Using gemini-3-pro-preview for high reasoning capabilities required for code/video analysis
const MODEL_NAME = 'gemini-3-pro-preview';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

const PREVIEW_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    appName: { type: Type.STRING, description: "A predicted name or category for the app." },
    summary: { type: Type.STRING, description: "A concise 1-sentence summary of the app's core purpose." },
    coreFeatures: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of 3-5 main UI features or functional flows observed." 
    },
    ignoredNoise: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of elements identified as 'noise' (e.g., 'Presenter face', 'Living room background', 'System status bar') that should be ignored."
    },
  },
  required: ["appName", "summary", "coreFeatures", "ignoredNoise"],
};

const STRUCTURED_PROMPT_INSTRUCTION = `
CRITICAL OUTPUT FORMAT:
You must strictly follow the format below. Do not add conversational text. Use Markdown H3 (###) for headers.

### Role (角色)
[Define the persona the AI should adopt, e.g., Senior Frontend Engineer, UI/UX Designer. Be specific.]

### Context (背景)
[Describe the application to be built. Include the core value proposition, the problem it solves, and the visual style ("Soul" of the app) observed.]

### Workflow (工作流)
[Step-by-step logic for the AI to build the app. High-level but actionable.]
1. [Step 1]
2. [Step 2]
...

### Constraints (约束)
- **Tech Stack**: React, TypeScript, Tailwind CSS, Lucide React
- **Tone**: [e.g., Professional, Playful, Minimalist]
- **Visuals**: [Specific design constraints observed, e.g., Glassmorphism, Rounded corners, Color palette]
- **Functionality**: [Key rules, e.g., "Must be responsive", "No backend required"]

### Few-Shot Examples (少样本示例)
[Create 1-2 examples of User Input -> Ideal System Behavior based on the observed flow]
**Input**: [User action]
**Output**: [Expected UI change or Logic]
`;

// --- Phase 1: Preview & Understanding ---

export const generateAppPreview = async (base64Media: string[], mode: 'VIDEO' | 'IMAGE'): Promise<AnalysisPreview> => {
  const ai = getClient();
  
  const textPrompt = `
  You are an expert UX Analyst. 
  
  I am providing ${mode === 'VIDEO' ? 'frames from a demo video' : 'screenshots'} of an application.
  
  YOUR TASK:
  1. Identify the software application being demonstrated.
  2. **CRITICAL**: Distinguish between the actual **App UI** and any **"Real World" noise** or presentation artifacts.
     - NOISE EXAMPLES: A person's face/hands, a webcam feed of the presenter, a messy room background, a phone frame, system status bars.
     - FOCUS: Only the actual interactive interface of the target app.
  3. Summarize the App's Core Purpose and Key Features.
  
  Return the result in JSON format matching the schema.
  `;

  const parts: any[] = [{ text: textPrompt }];
  base64Media.forEach(data => parts.push({ inlineData: { mimeType: 'image/jpeg', data } }));

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: PREVIEW_SCHEMA,
        thinkingConfig: { thinkingBudget: 2048 },
      }
    });

    const jsonText = response.text || "{}";
    return JSON.parse(jsonText) as AnalysisPreview;
  } catch (error) {
    console.error("Gemini Preview Analysis Error:", error);
    throw error;
  }
};

// --- Phase 1.5: Polish User Requirements ---

export const polishUserRequirement = async (userNotes: string): Promise<string> => {
  const ai = getClient();
  const prompt = `
  You are an expert Technical Product Manager. 
  Refine the following rough user notes into professional, clear technical constraints for a developer.
  
  User Notes: "${userNotes}"
  
  Output only the refined text. No introductory filler.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash', // Flash is sufficient for text polishing
    contents: prompt,
  });

  return response.text || userNotes;
};

// --- Phase 2: Final Prompt Generation ---

export const generateFinalPrompt = async (
  base64Media: string[], 
  previewContext: AnalysisPreview,
  customization: {
    activeFeatures: string[];
    confirmedNoise: string[];
    additionalRequirements?: string;
  }
): Promise<string> => {
  const ai = getClient();

  // Filter features based on user selection
  const featuresToInclude = customization.activeFeatures.length > 0 
    ? customization.activeFeatures 
    : previewContext.coreFeatures;

  const noiseToIgnore = customization.confirmedNoise;

  const textPrompt = `
  You are an expert AI Prompt Engineer specialized in reverse-engineering products.
  
  I am providing screenshots/frames of an app called "${previewContext.appName}".
  
  CONTEXT from preliminary analysis:
  - Summary: ${previewContext.summary}
  - Core Features: ${featuresToInclude.join(', ')}
  
  IMPORTANT - NOISE FILTERING:
  The following elements were identified as NOISE and must be STRICTLY IGNORED in your final output:
  ${noiseToIgnore.map(n => `- ${n}`).join('\n')}

  USER CUSTOM REQUIREMENTS:
  The user has explicitly requested the following adjustments/constraints. These take precedence over observed details:
  ${customization.additionalRequirements || "None"}
  
  YOUR TASK:
  Based on the CLEANED understanding of the app (ignoring the noise) and the USER REQUIREMENTS, generate a **Structured System Prompt** that I can give to an LLM to rebuild this exact app.
  
  ${STRUCTURED_PROMPT_INSTRUCTION}
  `;

  const parts: any[] = [{ text: textPrompt }];
  base64Media.forEach(data => parts.push({ inlineData: { mimeType: 'image/jpeg', data } }));

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        thinkingConfig: { thinkingBudget: 4096 }, // Higher budget for final detail generation
      }
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini Final Prompt Generation Error:", error);
    throw error;
  }
};

// --- Code Analysis (Direct Pass) ---

export const analyzeCodeFiles = async (files: CodeFile[]): Promise<string> => {
  const ai = getClient();

  let codeContext = "";
  files.forEach(file => {
    codeContext += `\n--- START FILE: ${file.name} ---\n${file.content}\n--- END FILE: ${file.name} ---\n`;
  });

  const prompt = `You are an expert Software Architect and Prompt Engineer.
  
  I am providing the source code of a React application.
  
  YOUR TASK:
  Distill this codebase into a **Structured System Prompt** that tells another AI exactly how to rebuild this app.
  
  ${STRUCTURED_PROMPT_INSTRUCTION}
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
            { text: prompt },
            { text: codeContext }
        ]
      },
      config: {
         thinkingConfig: { thinkingBudget: 4096 },
      }
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini Code Analysis Error:", error);
    throw error;
  }
};