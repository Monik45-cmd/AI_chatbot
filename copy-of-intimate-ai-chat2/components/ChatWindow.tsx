import React, { useRef, useEffect } from 'react';
import { Message, Sender } from '../types';
import MessageBubble from './MessageBubble';

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  speakingMessageId: string | null;
  onPlayTTS: (message: Message) => void;
  onImageClick: (src: string) => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ messages, isLoading, speakingMessageId, onPlayTTS, onImageClick }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {messages.map((msg) => (
        <MessageBubble 
          key={msg.id} 
          message={msg}
          speakingMessageId={speakingMessageId}
          onPlayTTS={onPlayTTS}
          onImageClick={onImageClick}
        />
      ))}
      {isLoading && (
        <div className="flex justify-start">
            <div className="flex items-center space-x-2 bg-[var(--color-surface-1)] rounded-2xl p-3 max-w-lg">
                <span className="text-[var(--color-text-secondary)]">Thinking</span>
                <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-[var(--color-accent)] rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-[var(--color-accent)] rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-2 h-2 bg-[var(--color-accent)] rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
                </div>
            </div>
        </div>
      )}
      <div ref={endOfMessagesRef} />
    </div>
  );
};

export default ChatWindow;