import React from 'react';

interface CharacterProfileProps {
  onToggleSettings: () => void;
}

const CharacterProfile: React.FC<CharacterProfileProps> = ({ onToggleSettings }) => {
  return (
    <aside className="bg-[var(--color-background)] w-[320px] flex-shrink-0 flex flex-col items-center justify-between p-8 space-y-6 theme-transition">
      <header className="flex items-center justify-between self-start w-full">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-secondary)] flex items-center justify-center flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[var(--color-text-accent)]" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9 9a2 2 0 114 0 2 2 0 01-4 0z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM2 10a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" />
              </svg>
          </div>
          <h1 className="text-xl font-bold tracking-wider text-[var(--color-text-primary)]">AI BOT</h1>
        </div>
         <button
            onClick={onToggleSettings}
            title="Toggle Settings"
            aria-label="Toggle character and scenario settings"
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-accent)] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] rounded-full p-1"
          >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
          </button>
      </header>

      <div className="flex flex-col items-center justify-center space-y-4 flex-grow w-full">
          <div className="relative w-48 h-48 flex items-center justify-center">
              <div className="absolute inset-0 border-2 border-[var(--color-primary)] rounded-full animate-pulse" style={{ animationDuration: '3s' }}></div>
              <span className="text-2xl font-semibold text-[var(--color-text-primary)] tracking-widest">Evelyn</span>
          </div>
          <div className="text-center">
              <h2 className="text-3xl font-bold text-[var(--color-text-primary)]">Evelyn</h2>
              <p className="text-md text-[var(--color-text-secondary)] mt-1">Your devoted AI companion.</p>
          </div>
      </div>
      
      {/* Add a placeholder div to vertically center the middle content */}
      <div className="h-14"></div> 
    </aside>
  );
};

export default CharacterProfile;
