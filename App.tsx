import React, { useState, useEffect, useCallback } from 'react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SetupScreen } from './components/SetupScreen';
import { StoryScreen } from './components/StoryScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { Language, GameState, UserData } from './types';
import { storyData } from './constants/storyData';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { getLocaleString } from './constants/locales';
import { generateSceneImage, generateNarration } from './services/geminiService';

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('ar');
  const [gameState, setGameState] = useState<GameState>('welcome');
  const [userData, setUserData] = useState<UserData | null>(null);
  const [currentSceneId, setCurrentSceneId] = useState<string>('start');
  const [storyPath, setStoryPath] = useState<string[]>(['start']);
  const [sceneImages, setSceneImages] = useState<Record<string, string>>({});
  const [sceneNarrations, setSceneNarrations] = useState<Record<string, string>>({});
  const [loadingAssets, setLoadingAssets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  const prefetchSceneAssets = useCallback(async (sceneId: string) => {
    if (!userData || sceneImages[sceneId] || sceneNarrations[sceneId] || loadingAssets[sceneId]) {
      return;
    }

    setLoadingAssets(prev => ({ ...prev, [sceneId]: true }));

    try {
      const scene = storyData.scenes[sceneId];
      if (!scene) return;

      const personalizedText = scene.text[language].replace(/{name}/g, userData.name);

      const [header, base64Data] = userData.cartoonPhoto.split(',');
      const mimeType = header.split(':')[1].split(';')[0];

      const [generatedImageResult, generatedNarration] = await Promise.all([
        generateSceneImage(base64Data, mimeType, personalizedText),
        generateNarration(personalizedText, language)
      ]);
      
      const { data: imageData, mimeType: imageMimeType } = generatedImageResult;
      setSceneImages(prev => ({ ...prev, [sceneId]: `data:${imageMimeType};base64,${imageData}` }));
      setSceneNarrations(prev => ({ ...prev, [sceneId]: generatedNarration }));

    } catch (error) {
      console.error(`Failed to prefetch assets for scene ${sceneId}`, error);
    } finally {
      setLoadingAssets(prev => ({ ...prev, [sceneId]: false }));
    }
  }, [userData, language, sceneImages, sceneNarrations, loadingAssets]);

  useEffect(() => {
      if (gameState === 'story' && currentSceneId === 'start' && userData) {
          prefetchSceneAssets('start');
      }
  }, [gameState, currentSceneId, userData, prefetchSceneAssets]);

  const handleStoryStart = (data: UserData) => {
    setUserData(data);
    setGameState('story');
    setCurrentSceneId('start');
    setStoryPath(['start']);
    setSceneImages({});
    setSceneNarrations({});
    setLoadingAssets({});
  };

  const handleNextScene = (nextSceneId: string) => {
    if (nextSceneId === 'end') {
      setGameState('summary');
    } else {
      setCurrentSceneId(nextSceneId);
      setStoryPath(prev => [...prev, nextSceneId]);
    }
  };
  
  const handleRestart = () => {
    setUserData(null);
    setGameState('welcome');
    setCurrentSceneId('start');
    setStoryPath(['start']);
    setSceneImages({});
    setSceneNarrations({});
    setLoadingAssets({});
  };

  const renderContent = () => {
    switch (gameState) {
      case 'welcome':
        return <WelcomeScreen onStart={() => setGameState('setup')} language={language} />;
      case 'setup':
        return <SetupScreen onStart={handleStoryStart} language={language} />;
      case 'story':
        if (!userData) return null;
        const currentScene = storyData.scenes[currentSceneId];
        const isAssetLoading = loadingAssets[currentSceneId] === true || (!sceneImages[currentSceneId] && currentSceneId !== 'end');
        
        return (
          <StoryScreen
            key={currentSceneId} // Force re-mount for animations
            scene={currentScene}
            userData={userData}
            onNextScene={handleNextScene}
            language={language}
            sceneImage={sceneImages[currentSceneId]}
            sceneNarration={sceneNarrations[currentSceneId]}
            isAssetLoading={isAssetLoading}
            prefetchSceneAssets={prefetchSceneAssets}
          />
        );
      case 'summary':
        if (!userData) return null;
        return (
            <SummaryScreen 
                userData={userData} 
                storyPath={storyPath} 
                onRestart={handleRestart}
                language={language}
                sceneImages={sceneImages}
            />
        );
      default:
        return <WelcomeScreen onStart={() => setGameState('setup')} language={language} />;
    }
  };

  return (
    <div className="bg-police-blue min-h-screen w-full flex flex-col items-center justify-center font-sans p-4 text-police-text relative">
      <LanguageSwitcher language={language} setLanguage={setLanguage} />
      <div className="w-full max-w-2xl mx-auto bg-police-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 overflow-hidden">
          {renderContent()}
      </div>
      <footer className="text-center mt-4 text-police-white/80">
        <p>{getLocaleString('app_subtitle', language)}</p>
      </footer>
    </div>
  );
};

export default App;