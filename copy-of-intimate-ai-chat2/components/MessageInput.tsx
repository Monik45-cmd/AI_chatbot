import React, { useState, useEffect, useRef } from 'react';

interface MessageInputProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, isLoading }) => {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechApiSupported, setSpeechApiSupported] = useState(true);
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null); // Ref for the text input

  useEffect(() => {
    // Fix: SpeechRecognition and webkitSpeechRecognition are not in the default window type. Cast to any.
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech Recognition API not supported in this browser.");
      setSpeechApiSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      const transcript = event.results[event.results.length - 1][0].transcript.trim();
      setText(prevText => prevText ? `${prevText.trim()} ${transcript}` : transcript);
    };

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
    };
  }, []);

  // Automatically focus the input when the app is ready for user input
  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus();
    }
  }, [isLoading]);

  const handleToggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isLoading) {
      onSendMessage(text);
      setText('');
    }
  };

  return (
    <div className="bg-[var(--color-surface-2)] backdrop-blur-sm p-4">
      <form onSubmit={handleSubmit} className="flex items-center space-x-3">
        <input
          ref={inputRef} // Attach the ref
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your message, or /image <prompt>..."
          disabled={isLoading}
          className="flex-1 bg-[var(--color-surface-1)] border border-transparent rounded-full py-3 px-5 text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition duration-300 disabled:opacity-50"
          autoComplete="off"
        />
        {speechApiSupported && (
          <button
            type="button"
            onClick={handleToggleListen}
            disabled={isLoading}
            title={isListening ? "Stop listening" : "Speak message"}
            aria-label={isListening ? "Stop listening" : "Speak message"}
            className={`p-3 rounded-full transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--color-background)] ${
              isListening
                ? 'bg-red-500 text-white animate-pulse focus:ring-red-400'
                : 'bg-[var(--color-surface-1)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-1)]/80 focus:ring-[var(--color-accent)]'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-14 0m7 10v4m0 0l-3-3m3 3l3-3m-6-4a1 1 0 011-1h2a1 1 0 011 1v3a1 1 0 01-1 1h-2a1 1 0 01-1-1v-3z" />
            </svg>
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] text-[var(--color-text-accent)] rounded-full p-3 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] focus:ring-offset-2 focus:ring-offset-[var(--color-background)] transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      </form>
    </div>
  );
};

export default MessageInput;