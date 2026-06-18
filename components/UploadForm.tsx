'use client';

import { useState, useRef, useCallback } from 'react';

interface UploadedFile {
  id: string;
  url: string;
  category: 'photo' | 'video' | 'voice';
  filename: string;
  preview?: string; // Data URL for image previews
}

interface UploadFormProps {
  leadId: string;
}

type FormState = 'idle' | 'uploading' | 'submitted' | 'error';

export default function UploadForm({ leadId }: UploadFormProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [formState, setFormState] = useState<FormState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [uploadProgress, setUploadProgress] = useState<string>('');

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const voiceInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(async (
    file: File,
    fileType: 'photo' | 'video' | 'voice'
  ): Promise<UploadedFile | null> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('leadId', leadId);
    formData.append('fileType', fileType);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json() as { error?: string };
      throw new Error(data.error || 'Upload failed');
    }

    const data = await response.json() as {
      url: string;
      category: 'photo' | 'video' | 'voice';
      filename: string;
    };

    // Generate image preview for photos
    let preview: string | undefined;
    if (fileType === 'photo') {
      preview = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });
    }

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: data.url,
      category: data.category,
      filename: data.filename,
      preview,
    };
  }, [leadId]);

  const handleFileChange = useCallback(async (
    event: React.ChangeEvent<HTMLInputElement>,
    fileType: 'photo' | 'video' | 'voice'
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setFormState('uploading');
    setErrorMessage('');

    const newFiles: UploadedFile[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadProgress(`Uploading ${fileType} ${i + 1} of ${files.length}...`);

      try {
        const uploaded = await uploadFile(file, fileType);
        if (uploaded) {
          newFiles.push(uploaded);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed';
        errors.push(`${file.name}: ${message}`);
      }
    }

    setUploadedFiles(prev => [...prev, ...newFiles]);
    setUploadProgress('');
    setFormState('idle');

    if (errors.length > 0) {
      setErrorMessage(errors.join('\n'));
    }

    // Reset the input so the same file can be re-selected if needed
    event.target.value = '';
  }, [uploadFile]);

  const removeFile = useCallback((id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (uploadedFiles.length === 0) {
      setErrorMessage('Please add at least one photo before submitting.');
      return;
    }

    setFormState('uploading');
    setUploadProgress('Sending to the Robur Resources team...');
    setErrorMessage('');

    const photoUrls = uploadedFiles.filter(f => f.category === 'photo').map(f => f.url);
    const videoFile = uploadedFiles.find(f => f.category === 'video');
    const voiceFile = uploadedFiles.find(f => f.category === 'voice');

    try {
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: leadId,
          photo_urls: photoUrls,
          video_url: videoFile?.url ?? null,
          voice_url: voiceFile?.url ?? null,
          submitted_at: new Date().toISOString(),
          file_count: uploadedFiles.length,
          source: 'upload_page',
        }),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || 'Submission failed');
      }

      setFormState('submitted');
      setUploadProgress('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Submission failed. Please try again.';
      setErrorMessage(message);
      setFormState('error');
      setUploadProgress('');
    }
  }, [uploadedFiles, leadId]);

  // Success screen
  if (formState === 'submitted') {
    return (
      <div className="bg-white rounded-xl border border-teal-200 p-6 shadow-sm text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-teal-100 mb-4">
          <svg className="w-7 h-7 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-lg font-bold text-gray-900 mb-2">Photos received</h2>
        <p className="text-gray-600 text-sm leading-relaxed">
          Thanks — the Robur Resources team has your photos and will be in touch shortly with your quote.
        </p>
        <p className="text-gray-400 text-xs mt-4">
          You can close this page.
        </p>
      </div>
    );
  }

  const photoCount = uploadedFiles.filter(f => f.category === 'photo').length;
  const hasVideo = uploadedFiles.some(f => f.category === 'video');
  const hasVoice = uploadedFiles.some(f => f.category === 'voice');
  const isUploading = formState === 'uploading';

  return (
    <div className="space-y-4">
      {/* Photos section */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-semibold text-gray-900 text-sm">Photos</h2>
            <p className="text-gray-500 text-xs mt-0.5">Take or choose photos of your material</p>
          </div>
          {photoCount > 0 && (
            <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-1 rounded-full">
              {photoCount} added
            </span>
          )}
        </div>

        {/* Photo thumbnails */}
        {photoCount > 0 && (
          <div className="thumbnail-grid mb-3">
            {uploadedFiles
              .filter(f => f.category === 'photo')
              .map(file => (
                <div key={file.id} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                  {file.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={file.preview}
                      alt={file.filename}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <button
                    onClick={() => removeFile(file.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label={`Remove ${file.filename}`}
                    disabled={isUploading}
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))
            }
          </div>
        )}

        {/* Add photos button */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          className="sr-only"
          onChange={(e) => handleFileChange(e, 'photo')}
          disabled={isUploading}
          aria-label="Choose photos"
        />
        <button
          onClick={() => photoInputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-teal-300 text-teal-700 bg-teal-50 text-sm font-medium hover:bg-teal-100 active:bg-teal-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {photoCount === 0 ? 'Take or choose photos' : 'Add more photos'}
        </button>
      </div>

      {/* Video section */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-semibold text-gray-900 text-sm">Short video</h2>
            <p className="text-gray-500 text-xs mt-0.5">Optional — up to 30 seconds</p>
          </div>
          {hasVideo && (
            <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-1 rounded-full">
              Added
            </span>
          )}
        </div>

        {hasVideo && (
          <div className="flex items-center gap-3 mb-3 p-2 bg-gray-50 rounded-lg">
            <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span className="text-xs text-gray-600 flex-1">Video uploaded</span>
            <button
              onClick={() => {
                const video = uploadedFiles.find(f => f.category === 'video');
                if (video) removeFile(video.id);
              }}
              className="text-xs text-red-600 underline"
              disabled={isUploading}
            >
              Remove
            </button>
          </div>
        )}

        {!hasVideo && (
          <>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => handleFileChange(e, 'video')}
              disabled={isUploading}
              aria-label="Record or choose a video"
            />
            <button
              onClick={() => videoInputRef.current?.click()}
              disabled={isUploading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-gray-300 text-gray-600 bg-gray-50 text-sm font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Record a short video
            </button>
          </>
        )}
      </div>

      {/* Voice note section */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-semibold text-gray-900 text-sm">Voice note</h2>
            <p className="text-gray-500 text-xs mt-0.5">Optional — describe your material in a message</p>
          </div>
          {hasVoice && (
            <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-1 rounded-full">
              Added
            </span>
          )}
        </div>

        {hasVoice && (
          <div className="flex items-center gap-3 mb-3 p-2 bg-gray-50 rounded-lg">
            <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
            <span className="text-xs text-gray-600 flex-1">Voice note uploaded</span>
            <button
              onClick={() => {
                const voice = uploadedFiles.find(f => f.category === 'voice');
                if (voice) removeFile(voice.id);
              }}
              className="text-xs text-red-600 underline"
              disabled={isUploading}
            >
              Remove
            </button>
          </div>
        )}

        {!hasVoice && (
          <>
            <input
              ref={voiceInputRef}
              type="file"
              accept="audio/*"
              capture="microphone"
              className="sr-only"
              onChange={(e) => handleFileChange(e, 'voice')}
              disabled={isUploading}
              aria-label="Record a voice note"
            />
            <button
              onClick={() => voiceInputRef.current?.click()}
              disabled={isUploading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-gray-300 text-gray-600 bg-gray-50 text-sm font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              Record a voice note
            </button>
          </>
        )}
      </div>

      {/* Upload progress indicator */}
      {isUploading && uploadProgress && (
        <div className="flex items-center gap-3 px-4 py-3 bg-teal-50 rounded-xl border border-teal-200">
          <div className="w-4 h-4 rounded-full border-2 border-teal-600 border-t-transparent animate-spin flex-shrink-0" aria-hidden="true" />
          <p className="text-sm text-teal-700 uploading">{uploadProgress}</p>
        </div>
      )}

      {/* Error message */}
      {errorMessage && (
        <div className="px-4 py-3 bg-red-50 rounded-xl border border-red-200" role="alert">
          <p className="text-sm text-red-700 font-medium">Could not upload</p>
          <p className="text-sm text-red-600 mt-1 whitespace-pre-line">{errorMessage}</p>
        </div>
      )}

      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={isUploading || uploadedFiles.length === 0}
        className="w-full py-4 px-6 rounded-xl bg-rust-600 text-white font-semibold text-base shadow-sm hover:bg-rust-700 active:bg-rust-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ backgroundColor: uploadedFiles.length === 0 ? undefined : '#ea580c' }}
      >
        {isUploading
          ? 'Please wait...'
          : uploadedFiles.length === 0
            ? 'Add photos to continue'
            : `Submit ${uploadedFiles.length} file${uploadedFiles.length !== 1 ? 's' : ''} to Robur Resources`
        }
      </button>

      {/* Helper text */}
      {uploadedFiles.length === 0 && (
        <p className="text-xs text-gray-400 text-center">
          At least one photo is required to get a quote.
        </p>
      )}
    </div>
  );
}
