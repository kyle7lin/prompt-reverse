import { CodeFile } from "../types";

export const extractFramesFromVideo = (videoFile: File, frameCount: number = 6): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const frames: string[] = [];
    const url = URL.createObjectURL(videoFile);

    video.src = url;
    video.muted = true;
    video.playsInline = true;

    // Load metadata to get duration and dimensions
    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    };

    video.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject("Error loading video");
    };

    const captureFrame = async (time: number) => {
        return new Promise<void>((res) => {
            video.currentTime = time;
            // Wait for seek to finish
            const onSeeked = () => {
                video.removeEventListener('seeked', onSeeked);
                if (ctx) {
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    // Get JPEG base64, quality 0.8
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                    const base64 = dataUrl.split(',')[1];
                    frames.push(base64);
                }
                res();
            };
            video.addEventListener('seeked', onSeeked);
        });
    };

    video.onloadeddata = async () => {
        const duration = video.duration;
        const interval = duration / (frameCount + 1); // Distribute frames
        
        try {
            for (let i = 1; i <= frameCount; i++) {
                await captureFrame(interval * i);
            }
            URL.revokeObjectURL(url);
            resolve(frames);
        } catch (err) {
            URL.revokeObjectURL(url);
            reject(err);
        }
    };
  });
};

export const readCodeFiles = async (fileList: FileList): Promise<CodeFile[]> => {
  const allowedExtensions = ['.tsx', '.ts', '.js', '.jsx', '.css', '.json'];
  const files: CodeFile[] = [];

  const readFile = (file: File): Promise<CodeFile> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          name: file.name,
          content: e.target?.result as string,
          size: file.size
        });
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    const isAllowed = allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    
    // Skip node_modules or massive files if accidental selection
    if (isAllowed && file.size < 1000000) { 
      try {
        const fileData = await readFile(file);
        files.push(fileData);
      } catch (err) {
        console.warn(`Failed to read file ${file.name}`, err);
      }
    }
  }

  return files;
};

export const readImageFiles = async (fileList: FileList): Promise<string[]> => {
    const images: string[] = [];
    const readFileAsBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = e.target?.result as string;
                // Remove data URL prefix to get raw base64
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    for (let i = 0; i < fileList.length; i++) {
        if (fileList[i].type.startsWith('image/')) {
            try {
                const base64 = await readFileAsBase64(fileList[i]);
                images.push(base64);
            } catch (err) {
                console.warn(`Failed to read image ${fileList[i].name}`, err);
            }
        }
    }
    return images;
};