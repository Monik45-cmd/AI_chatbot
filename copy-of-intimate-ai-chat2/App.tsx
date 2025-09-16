
import React, { useState, useEffect, useCallback } from 'react';
import { Message, Sender, AppSettings } from './types';
import { initializeChat, determineUserIntent, generateImage, streamChatResponse, shouldGenerateImageForResponse } from './services/aiService';
import ChatWindow from './components/ChatWindow';
import MessageInput from './components/MessageInput';
import CharacterProfile from './components/CharacterProfile';
import ImageModal from './components/ImageModal';
import SettingsPanel from './components/SettingsPanel';
import { v4 as uuidv4 } from 'uuid';
import { themes } from './themes';
import { DEFAULT_PERSONA, EXPANSION_PACKS } from './constants';

const CHAT_HISTORY_KEY = 'intimate_ai_chat_history';
const THEME_KEY = 'intimate_ai_theme';
const SETTINGS_KEY = 'intimate_ai_settings';

const getInitialMessage = (): Message[] => ([{
  id: uuidv4(),
  sender: Sender.AI,
  type: 'text',
  content: "I've been waiting for you. Tell me what's on your mind.",
  timestamp: new Date(),
}]);

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false);
  
  const [theme, setTheme] = useState<string>(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    return savedTheme || Object.keys(themes)[0];
  });
  
  const defaultSettings: AppSettings = {
    persona: DEFAULT_PERSONA,
    userProfile: '',
    expansionPacks: Object.keys(EXPANSION_PACKS).reduce((acc, key) => ({...acc, [key]: false}), {}),
    ttsVoiceURI: null,
    ttsRate: 1,
    ttsPitch: 1,
  };

  const [settings, setSettings] = useState<AppSettings>(() => {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
          try {
              const parsed = JSON.parse(savedSettings);
              return { ...defaultSettings, ...parsed };
          } catch (e) {
              console.error("Failed to parse settings:", e);
              return defaultSettings;
          }
      }
      return defaultSettings;
  });

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    const selectedTheme = themes[theme];
    if (selectedTheme) {
      Object.entries(selectedTheme).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
      localStorage.setItem(THEME_KEY, theme);
    }
  }, [theme]);

  // Load chat history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem(CHAT_HISTORY_KEY);
    if (savedHistory === null) { // First time user
      setMessages(getInitialMessage());
    } else {
      try {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
            setMessages(parsedHistory.map((msg: any) => ({
                ...msg,
                timestamp: new Date(msg.timestamp),
            })));
        } else {
             // Handles case where history is saved as an empty array
            setMessages([]);
        }
      } catch (e) {
        console.error("Failed to parse chat history:", e);
        setMessages(getInitialMessage()); // Fallback for corrupted data
      }
    }
  }, []);

  // Initialize AI whenever settings change
  useEffect(() => {
    initializeChat(settings);
  }, [settings]);

  // Save chat history whenever it changes
  useEffect(() => {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages));
  }, [messages]);
  
  const handlePlayTTS = useCallback((message: Message) => {
    if (speakingMessageId === message.id) {
        window.speechSynthesis.cancel();
        setSpeakingMessageId(null);
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    const voices = window.speechSynthesis.getVoices();
    
    let selectedVoice = voices.find(v => v.voiceURI === settings.ttsVoiceURI);

    // Fallback logic if the saved voice isn't found or isn't set yet.
    if (!selectedVoice && voices.length > 0) {
        // Find the best available English female voice, falling back to any English voice.
        selectedVoice = voices.find(v => v.lang.startsWith('en') && /female|girl|woman/i.test(v.name)) || voices.find(v => v.lang.startsWith('en-'));
    }
    
    if (selectedVoice) {
        utterance.voice = selectedVoice;
    }

    utterance.rate = settings.ttsRate;
    utterance.pitch = settings.ttsPitch;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = (e) => {
        console.error("TTS Error:", e);
        setSpeakingMessageId(null);
    };
    setSpeakingMessageId(message.id);
    window.speechSynthesis.speak(utterance);
  }, [speakingMessageId, settings.ttsVoiceURI, settings.ttsRate, settings.ttsPitch]);

  const handleNewChat = useCallback(() => {
    setMessages([]); // Clear messages from UI, which will trigger saving an empty array
    initializeChat(settings); // Re-initialize chat to clear server-side history
    setIsSettingsPanelOpen(false);
  }, [settings]);

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    handleNewChat(); // Start a new chat to apply new persona
  };

  const handleSendMessage = async (text: string) => {
    setIsLoading(true);
    setError(null);

    const userMessage: Message = { id: uuidv4(), sender: Sender.User, type: 'text', content: text, timestamp: new Date() };
    
    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);

    try {
      // Find the last image shown to the user to provide context for both intent detection and chat.
      const lastAiImageMessage = [...currentMessages].reverse().find(m => m.sender === Sender.AI && m.type === 'image');
      const imageContext = lastAiImageMessage?.imagePrompt;

      const intent = await determineUserIntent(text, imageContext);

      if (intent.action === 'generate_image' && intent.imagePrompt) {
        const imageId = uuidv4();
        setMessages(prev => [...prev, { id: imageId, sender: Sender.AI, type: 'image', content: 'loading', timestamp: new Date(), imagePrompt: intent.imagePrompt }]);
        const imageUrl = await generateImage(intent.imagePrompt);
        setMessages(prev => prev.map(m => m.id === imageId ? { ...m, content: imageUrl } : m));
      } else {
        let fullResponse = '';
        const aiMessageId = uuidv4();

        setMessages(prev => [...prev, { id: aiMessageId, sender: Sender.AI, type: 'text', content: '', timestamp: new Date() }]);

        for await (const chunk of streamChatResponse(text, imageContext)) {
          fullResponse += chunk;
          setMessages(prev => prev.map(m => m.id === aiMessageId ? { ...m, content: fullResponse } : m));
        }

        const imageDecision = await shouldGenerateImageForResponse(fullResponse);
        if (imageDecision.generateImage && imageDecision.imagePrompt) {
          const imageId = uuidv4();
          setMessages(prev => [...prev, { id: imageId, sender: Sender.AI, type: 'image', content: 'loading', timestamp: new Date(), imagePrompt: imageDecision.imagePrompt }]);
          const imageUrl = await generateImage(imageDecision.imagePrompt);
          setMessages(prev => prev.map(m => m.id === imageId ? { ...m, content: imageUrl } : m));
        }
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
      // Remove the user's message and the AI's placeholder on error to allow retry
      setMessages(prev => prev.filter(m => m.id !== userMessage.id));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-screen font-sans text-[var(--color-text-primary)] bg-[var(--color-background)] theme-transition">
      <CharacterProfile onToggleSettings={() => setIsSettingsPanelOpen(p => !p)} />
      
      <div className={`transition-all duration-300 ease-in-out ${isSettingsPanelOpen ? 'w-[400px]' : 'w-0'} flex-shrink-0 overflow-hidden`}>
          <SettingsPanel 
              settings={settings}
              onSave={handleSaveSettings}
              onClearHistory={handleNewChat}
              currentTheme={theme}
              onThemeChange={setTheme}
              onClose={() => setIsSettingsPanelOpen(false)}
          />
      </div>

      <main className="flex-1 flex flex-col h-full border-l border-r border-[var(--color-accent)]/10">
        <ChatWindow 
          messages={messages} 
          isLoading={isLoading} 
          speakingMessageId={speakingMessageId} 
          onPlayTTS={handlePlayTTS}
          onImageClick={setViewingImage}
        />
        {error && <div className="text-center text-[var(--color-error)] p-2">{error}</div>}
        <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </main>

      {viewingImage && <ImageModal src={viewingImage} onClose={() => setViewingImage(null)} />}
    </div>
  );
};

export default App;
