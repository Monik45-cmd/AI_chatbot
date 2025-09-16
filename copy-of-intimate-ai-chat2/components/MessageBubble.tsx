import React, { useState, useEffect } from 'react';
import { Message, Sender } from '../types';

interface MessageBubbleProps {
  message: Message;
  speakingMessageId: string | null;
  onPlayTTS: (message: Message) => void;
  onImageClick: (src: string) => void;
}

interface ImageContentProps {
  src: string;
  onClick: (src: string) => void;
}

const ImageContent: React.FC<ImageContentProps> = ({ src, onClick }) => {
  const [isImageReady, setIsImageReady] = useState(false);
  const isGenerating = src === 'loading';

  useEffect(() => {
    // Reset loaded state when src changes (e.g., goes back to loading)
    if (isGenerating) {
      setIsImageReady(false);
    }
  }, [src]);

  return (
    // Container enforces consistent aspect ratio to prevent layout shift
    <div className="relative w-64 max-w-full aspect-[3/4] bg-[var(--color-surface-1)]/50 rounded-lg overflow-hidden">
      {/* --- Placeholder: visible when generating or before image is ready --- */}
      <div
        className={`absolute inset-0 bg-[var(--color-accent)]/10 backdrop-blur-lg transition-opacity duration-500 ease-in-out flex items-center justify-center ${
          isImageReady ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        <div className="w-10 h-10 border-2 border-[var(--color-accent)]/30 border-t-[var(--color-accent)] rounded-full animate-spin"></div>
      </div>

      {/* --- Image & Interaction layer --- */}
      {!isGenerating && (
        <button
          onClick={() => onClick(src)}
          className="absolute inset-0 w-full h-full focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] focus:ring-offset-2 focus:ring-offset-[var(--color-surface-1)] rounded-lg group"
          aria-label="View image in full screen"
          // Disable button until image is actually visible to click
          disabled={!isImageReady}
        >
          <img
            src={src}
            alt="Generated content"
            className={`w-full h-full object-cover rounded-lg transition-opacity duration-500 ease-in-out ${
              isImageReady ? 'opacity-100' : 'opacity-0'
            }`}
            onLoad={() => setIsImageReady(true)}
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 1v4m0 0h-4m4 0l-5-5" />
            </svg>
          </div>
        </button>
      )}
    </div>
  );
};


const MessageBubble: React.FC<MessageBubbleProps> = ({ message, speakingMessageId, onPlayTTS, onImageClick }) => {
  const isUser = message.sender === Sender.User;
  const bubbleClasses = isUser
    ? 'bg-[var(--color-primary)] text-[var(--color-text-accent)] self-end'
    : 'bg-[var(--color-surface-1)] text-[var(--color-text-secondary)] self-start';
  const containerClasses = isUser ? 'justify-end' : 'justify-start';
  const isSpeaking = message.id === speakingMessageId;

  return (
    <div className={`flex items-end gap-2 ${containerClasses}`}>
      <div className={`rounded-2xl p-3 max-w-lg ${bubbleClasses}`}>
        {message.type === 'text' ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <ImageContent src={message.content} onClick={onImageClick} />
        )}
      </div>
       {!isUser && message.type === 'text' && message.content && (
         <div className="flex-shrink-0 self-center">
            <button
            onClick={() => onPlayTTS(message)}
            title={isSpeaking ? "Stop speaking" : "Read aloud"}
            aria-label={isSpeaking ? "Stop speaking" : "Read aloud"}
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] rounded-full p-1"
            >
            {isSpeaking ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v4a1 1 0 11-2 0V8z" clipRule="evenodd" />
                </svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                </svg>
            )}
            </button>
         </div>
      )}
    </div>
  );
};

export default MessageBubble;