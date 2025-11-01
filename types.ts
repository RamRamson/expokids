export type Language = 'en' | 'ar';

export type GameState = 'welcome' | 'setup' | 'story' | 'summary';

export interface UserData {
  name: string;
  realPhoto: string; // base64 string
  cartoonPhoto: string; // base64 string
}

export interface StoryScene {
  id: string;
  text: {
    en: string;
    ar: string;
  };
  nextSceneId: string;
}

export interface StoryData {
  scenes: Record<string, StoryScene>;
}
