import React, { useState, useEffect, useRef } from 'react';
import { AppSettings } from '../types';
import { EXPANSION_PACKS } from '../constants';
import { themes } from '../themes';

interface SettingsPanelProps {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onClearHistory: () => void;
  currentTheme: string;
  onThemeChange: (themeName: string) => void;
  onClose: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onSave, onClearHistory, currentTheme, onThemeChange, onClose }) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

   useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const getVoices = () => {
      let availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length > 0) {
        const femaleKeywords = ['female', 'evelyn', 'susan', 'hazel', 'zira', 'woman', 'girl'];

        const getScore = (voice: SpeechSynthesisVoice): number => {
            const name = voice.name.toLowerCase();
            const lang = voice.lang.toLowerCase();
            if (lang.startsWith('en')) {
                if (femaleKeywords.some(kw => name.includes(kw))) return 3; // English Female
                return 2; // Other English
            }
            return 1; // Non-English
        };

        const sortedVoices = [...availableVoices].sort((a, b) => {
            const scoreA = getScore(a);
            const scoreB = getScore(b);
            if (scoreA !== scoreB) {
                return scoreB - scoreA; // Higher score first
            }
            return a.name.localeCompare(b.name);
        });

        setVoices(sortedVoices);
        
        if (!localSettings.ttsVoiceURI || !sortedVoices.some(v => v.voiceURI === localSettings.ttsVoiceURI)) {
            // The first voice in the sorted list is now the best candidate.
            const defaultVoice = sortedVoices[0];
            if (defaultVoice) {
                setLocalSettings(prev => ({...prev, ttsVoiceURI: defaultVoice.voiceURI}));
            }
        }
      }
    };

    getVoices();
    // Some browsers load voices asynchronously.
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = getVoices;
    }

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []); // The empty dependency array is intentional, to only run once when component mounts and voices are ready.


  const handleChange = (field: keyof AppSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [field]: value }));
  };
  
  const handleExpansionPackChange = (packKey: string) => {
    setLocalSettings(prev => ({
        ...prev,
        expansionPacks: {
            ...prev.expansionPacks,
            [packKey]: !prev.expansionPacks[packKey],
        }
    }));
  };

  const handleSaveClick = () => {
    onSave(localSettings);
  };

  return (
    <aside
      className="bg-[var(--color-surface-2)] flex flex-col h-full"
      aria-labelledby="settings-title"
    >
      <header className="flex items-center justify-between p-4 border-b border-[var(--color-accent)]/20">
          <h2 id="settings-title" className="text-xl font-semibold text-[var(--color-text-primary)]">Character & Scenario</h2>
          <button
            onClick={onClose}
            title="Hide Panel"
            aria-label="Hide settings panel"
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] rounded-full p-1"
          >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
          </button>
      </header>

      <div className="flex-1 p-6 overflow-y-auto space-y-8">
          <section>
              <div className="space-y-4">
                   <div>
                      <label htmlFor="persona" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Persona</label>
                      <textarea
                          id="persona"
                          value={localSettings.persona}
                          onChange={(e) => handleChange('persona', e.target.value)}
                          rows={6}
                          className="w-full bg-[var(--color-surface-1)] border border-transparent rounded-md p-3 text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition duration-300"
                          placeholder="e.g., You are a witty space pirate..."
                      />
                  </div>
                  <div>
                      <label htmlFor="userProfile" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Memory / User Preferences</label>
                      <textarea
                          id="userProfile"
                          value={localSettings.userProfile}
                          onChange={(e) => handleChange('userProfile', e.target.value)}
                          rows={4}
                          className="w-full bg-[var(--color-surface-1)] border border-transparent rounded-md p-3 text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition duration-300"
                          placeholder="e.g., My name is John. I dislike clichés."
                      />
                       <p className="text-xs text-[var(--color-text-secondary)]/70 mt-1">Add key facts for the AI to remember.</p>
                  </div>
              </div>
          </section>

          <section>
               <h3 className="text-md font-medium text-[var(--color-text-primary)] mb-3">Fetish Expansion Packs</h3>
               <div className="grid grid-cols-2 gap-4">
                {Object.entries(EXPANSION_PACKS).map(([key, pack]) => (
                    <div key={key} className="flex items-center">
                        <input
                            type="checkbox"
                            id={`pack-${key}`}
                            checked={localSettings.expansionPacks[key] || false}
                            onChange={() => handleExpansionPackChange(key)}
                            className="h-4 w-4 rounded border-gray-300 text-[var(--color-primary)] focus:ring-[var(--color-accent)] bg-[var(--color-surface-1)]"
                        />
                        <label htmlFor={`pack-${key}`} className="ml-2 block text-sm text-[var(--color-text-secondary)]">{pack.label}</label>
                    </div>
                ))}
               </div>
          </section>

          <section>
               <h3 className="text-md font-medium text-[var(--color-text-primary)] mb-3">Voice Settings</h3>
               <div className="space-y-4">
                  <div>
                      <label htmlFor="ttsVoice" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Voice</label>
                      <select
                          id="ttsVoice"
                          value={localSettings.ttsVoiceURI || ''}
                          onChange={(e) => handleChange('ttsVoiceURI', e.target.value)}
                          className="w-full bg-[var(--color-surface-1)] border border-transparent rounded-md p-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] transition duration-300"
                      >
                          {voices.length === 0 ? (
                              <option>Loading voices...</option>
                          ) : (
                            voices.map(voice => (
                              <option key={voice.voiceURI} value={voice.voiceURI}>
                                  {voice.name} ({voice.lang})
                              </option>
                          )))}
                      </select>
                  </div>
                  <div>
                      <label htmlFor="ttsRate" className="flex justify-between text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                          <span>Rate</span>
                          <span>{localSettings.ttsRate.toFixed(1)}</span>
                      </label>
                      <input
                          id="ttsRate"
                          type="range"
                          min="0.5"
                          max="2"
                          step="0.1"
                          value={localSettings.ttsRate}
                          onChange={(e) => handleChange('ttsRate', parseFloat(e.target.value))}
                      />
                  </div>
                   <div>
                      <label htmlFor="ttsPitch" className="flex justify-between text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                          <span>Pitch</span>
                          <span>{localSettings.ttsPitch.toFixed(1)}</span>
                      </label>
                      <input
                          id="ttsPitch"
                          type="range"
                          min="0"
                          max="2"
                          step="0.1"
                          value={localSettings.ttsPitch}
                          onChange={(e) => handleChange('ttsPitch', parseFloat(e.target.value))}
                      />
                  </div>
               </div>
          </section>
      </div>

      <footer className="p-4 mt-auto border-t border-[var(--color-accent)]/20 space-y-4">
          <button
              onClick={handleSaveClick}
              className="w-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] text-[var(--color-text-accent)] font-bold rounded-full py-3 px-5 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary)] focus:ring-offset-2 focus:ring-offset-[var(--color-background)] transition duration-300"
          >
              Save & Apply
          </button>
          <div className="flex items-center justify-between gap-4">
            <div className="relative" ref={themeMenuRef}>
              <button
                  onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                  title="Change Theme"
                  aria-label="Change Theme"
                  className="w-full text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200 p-2 rounded-md border border-[var(--color-accent)]/20 hover:bg-[var(--color-surface-1)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] flex items-center justify-center gap-2"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                  </svg>
                  <span>Theme</span>
              </button>
              {isThemeMenuOpen && (
                   <div className="absolute bottom-full left-0 mb-2 w-48 bg-[var(--color-surface-1)] border border-[var(--color-accent)]/20 rounded-lg shadow-xl py-1 z-10">
                      {Object.keys(themes).map((themeName) => (
                          <button
                              key={themeName}
                              onClick={() => {
                                  onThemeChange(themeName);
                                  setIsThemeMenuOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm ${currentTheme === themeName ? 'bg-[var(--color-primary)] text-[var(--color-text-accent)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-accent)]/20'}`}
                          >
                              {themeName}
                          </button>
                      ))}
                   </div>
              )}
            </div>
            <button
                onClick={onClearHistory}
                title="Start New Chat"
                aria-label="Start New Chat"
                className="w-full text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200 p-2 rounded-md border border-[var(--color-accent)]/20 hover:bg-[var(--color-surface-1)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>New Chat</span>
            </button>
          </div>
      </footer>
    </aside>
  );
};

export default SettingsPanel;
