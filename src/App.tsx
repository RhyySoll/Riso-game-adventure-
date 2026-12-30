import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { RisoGameEngine } from './game/engine';
import { DEFAULT_SAVE, HudSnapshot, SaveData, WorldId, WORLDS } from './game/types';

const STORAGE_KEY = 'riso-adventure-save-v1';

function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedWorldIndex: parsed.unlockedWorldIndex ?? 1,
      totalCoins: parsed.totalCoins ?? 0,
      muted: Boolean(parsed.muted),
      worlds: {
        ...DEFAULT_SAVE.worlds,
        ...(parsed.worlds ?? {}),
      },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function persistSave(save: SaveData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  worldId: 'risol-village',
  worldName: WORLDS[0].name,
  worldIndex: 1,
  hp: 3,
  maxHp: 3,
  coins: 0,
  stars: 0,
  totalStars: 3,
  recipeFound: false,
  hasShield: false,
  ability: 'none',
  chocoTimer: 0,
  chocoMax: 20,
  giantTimer: 0,
  giantMax: 16,
  isInhaling: false,
  dashReady: true,
  dashCooldownRatio: 0,
  bossActive: false,
  bossName: WORLDS[0].bossName,
  bossHp: 5,
  bossMaxHp: 5,
  elapsedSec: 0,
  progressRatio: 0,
  bannerText: null,
  checkpointReached: false,
  score: 0,
  muted: false,
  webglError: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RisoGameEngine | null>(null);
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    muted: loadSave().muted,
  }));

  const handleWorldComplete = useCallback(
    (worldId: WorldId, coins: number, stars: number, recipeFound: boolean, timeSec: number) => {
      setSave((prev) => {
        const wMeta = WORLDS.find((w) => w.id === worldId);
        const wPrev = prev.worlds[worldId] ?? DEFAULT_SAVE.worlds[worldId];
        const next: SaveData = {
          ...prev,
          unlockedWorldIndex: Math.max(prev.unlockedWorldIndex, (wMeta?.index ?? 1) + 1),
          totalCoins: prev.totalCoins + coins,
          worlds: {
            ...prev.worlds,
            [worldId]: {
              completed: true,
              bestCoins: Math.max(wPrev.bestCoins, coins),
              bestStars: Math.max(wPrev.bestStars, stars),
              recipeFound: wPrev.recipeFound || recipeFound,
              bestTimeSec:
                wPrev.bestTimeSec === null ? timeSec : Math.min(wPrev.bestTimeSec, timeSec),
            },
          },
        };
        persistSave(next);
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const initial = loadSave();
    const engine = new RisoGameEngine(
      container,
      'risol-village',
      initial.muted,
      (snap) => setHud(snap),
      handleWorldComplete,
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleWorldComplete]);

  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [forceRotate, setForceRotate] = useState(false);

  useEffect(() => {
    const updateOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      if (!portrait) setForceRotate(false);
    };
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  const handleToggleLandscape = useCallback(async () => {
    const el = document.documentElement;
    if (isPortrait) {
      // Try native fullscreen + landscape orientation lock first on Android/mobile
      try {
        if (!document.fullscreenElement && el.requestFullscreen) {
          await el.requestFullscreen();
        }
        const orient = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        if (orient && typeof orient.lock === 'function') {
          await orient.lock('landscape');
          setForceRotate(false);
          return;
        }
      } catch {
        // Fallback to CSS 90-degree rotated fullscreen landscape
      }
      setForceRotate((v) => !v);
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } catch {
        // ignore fullscreen rejection
      }
    }
  }, [isPortrait]);

  const handleSelectWorld = useCallback((id: WorldId) => {
    engineRef.current?.loadWorld(id, 'title');
  }, []);

  const handleStart = useCallback((id: WorldId) => {
    engineRef.current?.startGame(id);
  }, []);

  const handlePause = useCallback((paused: boolean) => {
    engineRef.current?.setPaused(paused);
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.startGame(hud.worldId);
  }, [hud.worldId]);

  const handleHome = useCallback(() => {
    engineRef.current?.loadWorld(hud.worldId, 'title');
  }, [hud.worldId]);

  const handleToggleMute = useCallback(() => {
    const muted = engineRef.current?.toggleMute() ?? false;
    setSave((prev) => {
      const next = { ...prev, muted };
      persistSave(next);
      return next;
    });
  }, []);

  const handleTouch = useCallback(
    (control: 'left' | 'right' | 'jump' | 'dash' | 'power' | 'inhale', down: boolean) => {
      engineRef.current?.setTouchInput(control, down);
    },
    [],
  );

  const stageClass = forceRotate && isPortrait
    ? 'riso-landscape-rotated'
    : 'riso-landscape-frame';

  return (
    <main className="riso-stage-backdrop fixed inset-0 flex h-[100dvh] w-screen items-center justify-center overflow-hidden">
      <div className={stageClass}>
        <div ref={mountRef} className="absolute inset-0 h-full w-full" />
        <GameHUD
          hud={hud}
          save={save}
          isPortrait={isPortrait}
          isRotated={forceRotate && isPortrait}
          onToggleLandscape={handleToggleLandscape}
          onSelectWorld={handleSelectWorld}
          onStart={handleStart}
          onPause={handlePause}
          onRestart={handleRestart}
          onHome={handleHome}
          onToggleMute={handleToggleMute}
          onTouch={handleTouch}
        />
      </div>
    </main>
  );
}
