export enum Sender {
  User = 'user',
  AI = 'ai',
}

export interface Message {
  id: string;
  sender: Sender;
  type: 'text' | 'image';
  content: string; // For text, this is the message. For image, this is the URL or 'loading' state.
  timestamp: Date;
  caption?: string; // Optional caption for images
  imagePrompt?: string; // Optional prompt used to generate the image
}

export interface AppSettings {
  persona: string;
  userProfile: string;
  expansionPacks: Record<string, boolean>;
  ttsVoiceURI: string | null;
  ttsRate: number;
  ttsPitch: number;
}