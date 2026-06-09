/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, ReactNode } from "react";
import { 
  Sword, 
  Map as MapIcon, 
  Scroll, 
  ChevronRight, 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Circle, 
  Clock, 
  Trophy,
  Target,
  Flame,
  ShieldAlert,
  User,
  Settings,
  Timer,
  RefreshCw,
  Gift,
  Zap,
  Star,
  Play,
  Pause,
  Menu,
  X,
  Globe,
  ChevronDown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { World, Dungeon, DungeonLevel, Quest, PlayerStats, GameState, Reward, PomodoroSettings } from "./types";

// --- Constants & Helpers ---

const XP_BASE = 10;

const getLevelFromXp = (totalXp: number): number => {
  // Solve: 5L(L+1) = totalXp => L^2 + L - totalXp/5 = 0
  // Quadratic Formula: (-1 + sqrt(1 + 4*(totalXp/5))) / 2
  const level = Math.floor((-1 + Math.sqrt(1 + 0.8 * totalXp)) / 2) + 1;
  return level;
};

const getXpThreshold = (level: number): number => {
  // XP required to REACH level L (starting from L=1)
  // L=1 needs 0 XP total
  // L=2 needs 10 XP total
  // L=3 needs 30 XP total (10 + 20)
  // Sum of 10i from i=1 to L-1
  const prevLevel = level - 1;
  return 5 * prevLevel * (prevLevel + 1);
};

const getXpForNextLevel = (level: number): number => {
  return level * XP_BASE;
};

// --- Initial Data ---
const DEFAULT_STATE: GameState = {
  player: { name: "Aspirant", bio: "A new hero in search of knowledge.", level: 1, xp: 0, totalXp: 0 },
  worlds: [],
  pomodoro: {
    focusTime: 25,
    restTime: 5,
    enabled: true,
    rewardFrequency: 1,
    availableRewards: [
      { id: '1', name: 'Common Knowledge Potion', probability: 0.6, xpValue: 50, isActive: true },
      { id: '2', name: 'Rare Wisdom Scroll', probability: 0.3, xpValue: 150, isActive: true },
      { id: '3', name: 'Legendary Epiphany', probability: 0.1, xpValue: 500, isActive: true },
    ],
    mode: 'pomodoro',
    customTimerMinutes: 10
  }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem("questlog_rpg_state");
    if (!saved) return DEFAULT_STATE;
    try {
      const parsed = JSON.parse(saved);
      // Migration & Deep Merge Defaults
      return {
        ...DEFAULT_STATE,
        ...parsed,
        player: { ...DEFAULT_STATE.player, ...parsed.player },
        pomodoro: { ...DEFAULT_STATE.pomodoro, ...parsed.pomodoro },
        worlds: parsed.worlds || []
      };
    } catch (e) {
      return DEFAULT_STATE;
    }
  });

  const [navigation, setNavigation] = useState<{
    worldId: string | null;
    dungeonId: string | null;
    levelId: string | null;
    showProfile: boolean;
    showPathMap: boolean;
  }>({ worldId: null, dungeonId: null, levelId: null, showProfile: false, showPathMap: false });

  // Persistence
  useEffect(() => {
    localStorage.setItem("questlog_rpg_state", JSON.stringify(gameState));
  }, [gameState]);

  // --- Derived State ---
  const currentWorld = useMemo(() => 
    gameState.worlds.find(w => w.id === navigation.worldId),
  [gameState.worlds, navigation.worldId]);

  const currentDungeon = useMemo(() => 
    currentWorld?.dungeons.find(d => d.id === navigation.dungeonId),
  [currentWorld, navigation.dungeonId]);

  const currentLevel = useMemo(() => 
    currentDungeon?.levels.find(l => l.id === navigation.levelId),
  [currentDungeon, navigation.levelId]);

  // --- Actions ---
  const generateId = () => {
    try {
      return crypto.randomUUID();
    } catch (e) {
      return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    }
  };

  const addWorld = (name: string) => {
    const newWorld: World = {
      id: generateId(),
      name,
      dungeons: []
    };
    setGameState(prev => ({ ...prev, worlds: [...prev.worlds, newWorld] }));
  };

  const deleteWorld = (id: string) => {
    setGameState(prev => ({ ...prev, worlds: prev.worlds.filter(w => w.id !== id) }));
    if (navigation.worldId === id) setNavigation({ worldId: null, dungeonId: null, levelId: null, showProfile: false, showPathMap: false });
  };

  const renameWorld = (id: string, newName: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => w.id === id ? { ...w, name: newName } : w)
    }));
  };

  const addDungeon = (worldId: string, name: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => w.id === worldId ? {
        ...w,
        dungeons: [...w.dungeons, { id: generateId(), name, levels: [] }]
      } : w)
    }));
  };

  const deleteDungeon = (worldId: string, dungeonId: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => w.id === worldId ? {
        ...w,
        dungeons: w.dungeons.filter(d => d.id !== dungeonId)
      } : w)
    }));
    if (navigation.dungeonId === dungeonId) setNavigation(prev => ({ ...prev, dungeonId: null, levelId: null }));
  };

  const renameDungeon = (worldId: string, dungeonId: string, newName: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => w.id === worldId ? {
        ...w,
        dungeons: w.dungeons.map(d => d.id === dungeonId ? { ...d, name: newName } : d)
      } : w)
    }));
  };

  const addDungeonLevel = (dungeonId: string, name: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => d.id === dungeonId ? {
          ...d,
          levels: [...d.levels, { id: generateId(), name, quests: [] }]
        } : d)
      }))
    }));
  };

  const deleteLevel = (dungeonId: string, levelId: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => d.id === dungeonId ? {
          ...d,
          levels: d.levels.filter(l => l.id !== levelId)
        } : d)
      }))
    }));
    if (navigation.levelId === levelId) setNavigation(prev => ({ ...prev, levelId: null }));
  };

  const renameLevel = (dungeonId: string, levelId: string, newName: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => d.id === dungeonId ? {
          ...d,
          levels: d.levels.map(l => l.id === levelId ? { ...l, name: newName } : l)
        } : d)
      }))
    }));
  };

  const addQuest = (levelId: string, quest: Partial<Quest>) => {
    const newQuest: Quest = {
      id: generateId(),
      title: quest.title || "New Quest",
      description: quest.description || "",
      xpReward: quest.xpReward || 50,
      priority: quest.priority || 1,
      isCompleted: false,
      createdAt: Date.now(),
    };

    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => ({
          ...d,
          levels: d.levels.map(l => l.id === levelId ? {
            ...l,
            quests: [...l.quests, newQuest]
          } : l)
        }))
      }))
    }));
  };

  const toggleQuest = (levelId: string, questId: string) => {
    setGameState(prev => {
      let questToUpdate: Quest | null = null;
      
      const newWorlds = prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => ({
          ...d,
          levels: d.levels.map(l => {
            if (l.id === levelId) {
              const newQuests = l.quests.map(q => {
                if (q.id === questId) {
                  questToUpdate = { ...q, isCompleted: !q.isCompleted };
                  return questToUpdate;
                }
                return q;
              });
              return { ...l, quests: newQuests };
            }
            return l;
          })
        }))
      }));

      if (!questToUpdate) return prev;

      const xpChange = (questToUpdate as Quest).isCompleted ? (questToUpdate as Quest).xpReward : -(questToUpdate as Quest).xpReward;
      const newTotalXp = Math.max(0, prev.player.totalXp + xpChange);
      const newLevel = getLevelFromXp(newTotalXp);
      const threshold = getXpThreshold(newLevel);
      
      return {
        ...prev,
        worlds: newWorlds,
        player: {
          ...prev.player,
          totalXp: newTotalXp,
          level: newLevel,
          xp: newTotalXp - threshold
        }
      };
    });
  };

  const deleteQuest = (levelId: string, questId: string) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => ({
          ...d,
          levels: d.levels.map(l => l.id === levelId ? {
            ...l,
            quests: l.quests.filter(q => q.id !== questId)
          } : l)
        }))
      }))
    }));
  };

  const updateQuest = (levelId: string, questId: string, updates: Partial<Quest>) => {
    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => ({
          ...d,
          levels: d.levels.map(l => l.id === levelId ? {
            ...l,
            quests: l.quests.map(q => q.id === questId ? { ...q, ...updates } : q)
          } : l)
        }))
      }))
    }));
  };

  const updateProfile = (name: string, bio: string) => {
    setGameState(prev => ({
      ...prev,
      player: { ...prev.player, name, bio }
    }));
  };

  const resetGame = () => {
    // Confirmation is now handled in the UI (ProfileView)
    const freshState = JSON.parse(JSON.stringify(DEFAULT_STATE));
    setGameState(freshState);
    setNavigation({ worldId: null, dungeonId: null, levelId: null, showProfile: false, showPathMap: false });
    localStorage.setItem("questlog_rpg_state", JSON.stringify(freshState));
  };

  const updatePomodoro = (settings: Partial<PomodoroSettings>) => {
    setGameState(prev => ({
      ...prev,
      pomodoro: { ...prev.pomodoro, ...settings }
    }));
  };

  const addXp = (amount: number) => {
    setGameState(prev => {
      const newTotalXp = Math.max(0, prev.player.totalXp + amount);
      const newLevel = getLevelFromXp(newTotalXp);
      const threshold = getXpThreshold(newLevel);
      return {
        ...prev,
        player: {
          ...prev.player,
          totalXp: newTotalXp,
          level: newLevel,
          xp: newTotalXp - threshold
        }
      };
    });
  };

  const toggleBossQuest = (dungeonId: string) => {
    setGameState(prev => {
      let questToUpdate: Quest | null = null;
      const newWorlds = prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => {
          if (d.id === dungeonId && d.bossQuest) {
            questToUpdate = { ...d.bossQuest, isCompleted: !d.bossQuest.isCompleted };
            return { ...d, bossQuest: questToUpdate };
          }
          return d;
        })
      }));

      if (!questToUpdate) return prev;

      const xpChange = (questToUpdate as Quest).isCompleted ? (questToUpdate as Quest).xpReward : -(questToUpdate as Quest).xpReward;
      const newTotalXp = Math.max(0, prev.player.totalXp + xpChange);
      const newLevel = getLevelFromXp(newTotalXp);
      const threshold = getXpThreshold(newLevel);
      
      return {
        ...prev,
        worlds: newWorlds,
        player: {
          ...prev.player,
          totalXp: newTotalXp,
          level: newLevel,
          xp: newTotalXp - threshold
        }
      };
    });
  };

  const createBossQuest = (dungeonId: string, quest: Partial<Quest>) => {
    const newQuest: Quest = {
      id: crypto.randomUUID(),
      title: quest.title || "Dungeon Final Boss",
      description: quest.description || "The ultimate test of knowledge.",
      xpReward: quest.xpReward || 500,
      priority: 5,
      isCompleted: false,
      createdAt: Date.now(),
      isBoss: true
    };

    setGameState(prev => ({
      ...prev,
      worlds: prev.worlds.map(w => ({
        ...w,
        dungeons: w.dungeons.map(d => d.id === dungeonId ? { ...d, bossQuest: newQuest } : d)
      }))
    }));
  };


  // --- UI Components ---

  const ProgressBar = ({ current, total, color = "from-cyan-600 to-blue-400" }: { current: number, total: number, color?: string }) => {
    const percentage = Math.min(100, Math.max(0, (current / total) * 100));
    return (
      <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700 p-[1px] shadow-inner">
        <motion.div 
          className={`h-full bg-gradient-to-r ${color} rounded-full shadow-[0_0_8px_rgba(34,211,238,0.5)]`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    );
  };

  const [isAddingWorld, setIsAddingWorld] = useState(false);
  const [newWorldName, setNewWorldName] = useState("");

  const handleAddWorldSidebar = () => {
    if (newWorldName.trim()) {
      addWorld(newWorldName.trim());
      setNewWorldName("");
      setIsAddingWorld(false);
    }
  };

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="fixed inset-0 bg-[#05070a] text-slate-200 font-sans flex flex-col md:flex-row overflow-hidden border-8 border-[#1a1f2e] shadow-2xl">
      {/* Ambient Background Glows */}
      <div className="absolute top-[-100px] left-[-100px] w-96 h-96 bg-blue-900/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-purple-900/20 blur-[120px] rounded-full pointer-events-none" />

      {/* Mobile Dropdown Menu (Overlay) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-24 left-2 right-2 bg-[#0c101a] border border-slate-800 rounded-2xl shadow-3xl z-[100] p-4 flex flex-col max-h-[70vh] overflow-hidden"
          >
            <div className="flex items-center justify-between p-2 mb-4 border-b border-slate-800/50">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Navigation Menu</h2>
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-500"><X className="w-4 h-4" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
              <button
                onClick={() => {
                  setNavigation({ worldId: navigation.worldId, dungeonId: null, levelId: null, showProfile: false, showPathMap: true });
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center p-4 rounded-xl transition-all gap-4 ${navigation.showPathMap ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' : 'bg-slate-900/50 text-slate-400 hover:text-slate-200'}`}
              >
                <Scroll className={`w-6 h-6 ${navigation.showPathMap ? 'text-cyan-400' : 'opacity-50'}`} />
                <span className="font-bold text-base">Progression Map</span>
              </button>

              <button
                onClick={() => {
                  setNavigation({ worldId: null, dungeonId: null, levelId: null, showProfile: true, showPathMap: false });
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center p-4 rounded-xl transition-all gap-4 ${navigation.showProfile ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' : 'bg-slate-900/50 text-slate-400 hover:text-slate-200'}`}
              >
                <User className={`w-6 h-6 ${navigation.showProfile ? 'text-cyan-400' : 'opacity-50'}`} />
                <span className="font-bold text-base">Player Profile & Stats</span>
              </button>

              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Your Realms</h3>
                  <button 
                    onClick={() => setIsAddingWorld(!isAddingWorld)}
                    className="text-cyan-400 text-[10px] font-black uppercase tracking-widest"
                  >
                    {isAddingWorld ? 'Cancel' : '+ New'}
                  </button>
                </div>

                <AnimatePresence>
                  {isAddingWorld && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-2 p-2 bg-slate-900 rounded-xl border border-slate-800">
                        <input 
                          autoFocus
                          value={newWorldName}
                          onChange={(e) => setNewWorldName(e.target.value)}
                          placeholder="Realm Name..."
                          className="flex-1 bg-transparent text-sm px-2 py-1 outline-none text-white"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddWorldSidebar();
                            if (e.key === 'Escape') setIsAddingWorld(false);
                          }}
                        />
                        <button onClick={handleAddWorldSidebar} className="p-2 text-cyan-400 bg-slate-800 rounded-lg">
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-1 gap-2">
                  {gameState.worlds.map(w => (
                    <SidebarWorldItem 
                      key={w.id} 
                      world={w} 
                      isActive={navigation.worldId === w.id && !navigation.showProfile} 
                      onSelect={() => {
                        setNavigation({ worldId: w.id, dungeonId: null, levelId: null, showProfile: false });
                        setIsMobileMenuOpen(false);
                      }} 
                      onRename={(name) => renameWorld(w.id, name)} 
                      onDelete={() => deleteWorld(w.id)} 
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar: Worlds List (Desktop) */}
      <aside className="hidden md:flex w-64 bg-[#0a0d14] border-r border-slate-800 flex-col z-10">
        <div className="p-6 border-b border-slate-800/50 bg-[#0c101a]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Active Worlds</h2>
            <button 
              onClick={() => setIsAddingWorld(true)}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-cyan-400 transition-colors"
              title="Create New Realm"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          
          <AnimatePresence>
            {isAddingWorld && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
                  <input 
                    autoFocus
                    value={newWorldName}
                    onChange={(e) => setNewWorldName(e.target.value)}
                    placeholder="Realm Name..."
                    className="flex-1 bg-transparent text-xs px-2 py-1 outline-none text-white"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddWorldSidebar();
                      if (e.key === 'Escape') setIsAddingWorld(false);
                    }}
                  />
                  <button onClick={handleAddWorldSidebar} className="p-1 text-cyan-400 hover:text-cyan-300 transition-colors">
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
          <div className="px-4 mb-2">
            <button
              onClick={() => setNavigation(prev => ({ ...prev, showProfile: false, showPathMap: true, dungeonId: null, levelId: null }))}
              className={`w-full flex items-center p-3 rounded-xl transition-all gap-3 ${navigation.showPathMap ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 cursor-pointer'}`}
            >
              <Scroll className={`w-5 h-5 ${navigation.showPathMap ? 'text-cyan-400' : 'opacity-50'}`} />
              <span className="font-medium text-sm truncate">Progression Map</span>
            </button>
          </div>
          <div className="px-4 mb-4">
            <button
              onClick={() => setNavigation({ worldId: null, dungeonId: null, levelId: null, showProfile: true, showPathMap: false })}
              className={`w-full flex items-center p-3 rounded-xl transition-all gap-3 ${navigation.showProfile ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 cursor-pointer'}`}
            >
              <User className={`w-5 h-5 ${navigation.showProfile ? 'text-cyan-400' : 'opacity-50'}`} />
              <span className="font-medium text-sm truncate">Profile & Stats</span>
            </button>
          </div>
          <div className="px-4 space-y-1">
            {gameState.worlds.map(w => (
              <SidebarWorldItem 
                key={w.id} 
                world={w} 
                isActive={navigation.worldId === w.id && !navigation.showProfile} 
                onSelect={() => setNavigation({ worldId: w.id, dungeonId: null, levelId: null, showProfile: false })} 
                onRename={(name) => renameWorld(w.id, name)} 
                onDelete={() => deleteWorld(w.id)} 
              />
            ))}
            {gameState.worlds.length === 0 && (
              <p className="px-4 py-8 text-xs text-slate-600 italic text-center">No worlds yet...</p>
            )}
          </div>
        </nav>
        <div className="p-6 border-t border-slate-800/50 text-[10px] text-slate-600 font-bold tracking-widest">
          SESSION: LOCAL_SESSION V1
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header: Stats & XP */}
        <header className="h-24 bg-[#0a0d14]/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-4 md:px-8 z-20">
          <div className="flex items-center gap-3 md:gap-6">
            {/* Mobile Nav Trigger */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2.5 bg-slate-800 rounded-xl text-cyan-400 hover:bg-slate-700 transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="relative">
              <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 border border-white/10 flex items-center justify-center text-xl md:text-2xl shadow-[0_0_15px_rgba(6,182,212,0.4)] group">
                <Sword className="text-white w-5 h-5 md:w-7 md:h-7 group-hover:rotate-12 transition-transform" />
              </div>
              <div className="absolute -bottom-1 -right-1 bg-yellow-500 text-black text-[8px] md:text-[10px] font-black px-1 md:px-1.5 py-0.5 rounded-sm shadow-lg">
                LVL {gameState.player.level}
              </div>
            </div>
            
            <div className="flex flex-col gap-1 md:gap-1.5">
              <div className="flex justify-between text-[8px] md:text-[10px] font-bold uppercase tracking-wider">
                <span className="text-cyan-400 hidden sm:inline">Experience Progress</span>
                <span className="text-cyan-400 sm:hidden">XP</span>
                <span className="text-slate-400">{Math.round(gameState.player.xp)} / {getXpForNextLevel(gameState.player.level)} XP</span>
              </div>
              <div className="w-40 sm:w-56 md:w-72">
                <ProgressBar current={gameState.player.xp} total={getXpForNextLevel(gameState.player.level)} />
              </div>
            </div>
          </div>
          
          <div className="hidden md:flex gap-6">
            {currentWorld && (
              <>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">World Domain</div>
                  <div className="text-lg font-serif italic text-white">{currentWorld.name}</div>
                </div>
                <div className="w-[1px] bg-slate-800" />
              </>
            )}
            {currentDungeon && (
              <>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Current Dungeon</div>
                  <div className="text-lg text-slate-300 font-display">{currentDungeon.name}</div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="flex-1 p-8 overflow-y-auto custom-scrollbar relative">
          {/* Breadcrumbs for internal depth */}
          {(navigation.dungeonId || navigation.levelId || navigation.showPathMap) && !navigation.showProfile && (
            <nav className="mb-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <button onClick={() => setNavigation(prev => ({ ...prev, worldId: prev.worldId, dungeonId: null, levelId: null, showPathMap: false }))} className="hover:text-cyan-400 transition-colors">
                {currentWorld?.name || 'World Selection'}
              </button>
              {(navigation.dungeonId || navigation.levelId || navigation.showPathMap) && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-cyan-600">
                    {navigation.showPathMap ? 'Path Map' : currentDungeon?.name}
                  </span>
                </>
              )}
            </nav>
          )}

          <AnimatePresence mode="wait">
            {navigation.showProfile ? (
              <ProfileView 
                player={gameState.player} 
                worlds={gameState.worlds} 
                onUpdate={updateProfile} 
                onReset={resetGame} 
              />
            ) : navigation.showPathMap ? (
              <WorldPathMapView 
                world={currentWorld} 
                onSelectDungeon={(id) => setNavigation(prev => ({ ...prev, dungeonId: id, levelId: null, showPathMap: false }))}
                onSelectLevel={(dId, lId) => setNavigation(prev => ({ ...prev, dungeonId: dId, levelId: lId, showPathMap: false }))}
              />
            ) : !navigation.worldId ? (
              <WorldListView 
                worlds={gameState.worlds} 
                onSelect={(id) => setNavigation(prev => ({ ...prev, worldId: id, showProfile: false }))} 
                onAdd={addWorld}
                onDelete={deleteWorld}
                onRename={renameWorld}
              />
            ) : !navigation.dungeonId ? (
              <DungeonListView 
                world={currentWorld!} 
                onSelect={(id) => setNavigation(prev => ({ ...prev, dungeonId: id, showProfile: false }))}
                onAdd={(name) => addDungeon(navigation.worldId!, name)}
                onDelete={(id) => deleteDungeon(navigation.worldId!, id)}
                onRename={(id, name) => renameDungeon(navigation.worldId!, id, name)}
              />
            ) : !navigation.levelId ? (
              <LevelListView 
                dungeon={currentDungeon!}
                onSelect={(id) => setNavigation(prev => ({ ...prev, levelId: id, showProfile: false }))}
                onAdd={(name) => addDungeonLevel(navigation.dungeonId!, name)}
                onDelete={(id) => deleteLevel(navigation.dungeonId!, id)}
                onRename={(levelId, name) => renameLevel(navigation.dungeonId!, levelId, name)}
                onToggleBoss={() => toggleBossQuest(currentDungeon!.id)}
                onCreateBoss={(q) => createBossQuest(currentDungeon!.id, q)}
              />
            ) : (
              <QuestListView 
                level={currentLevel!}
                pomodoro={gameState.pomodoro}
                onToggle={(id) => toggleQuest(navigation.levelId!, id)}
                onAdd={(q) => addQuest(navigation.levelId!, q)}
                onDelete={(id) => deleteQuest(navigation.levelId!, id)}
                onUpdate={(id, u) => updateQuest(navigation.levelId!, id, u)}
                onUpdatePomodoro={updatePomodoro}
                onAddXp={addXp}
              />
            )}
          </AnimatePresence>
        </div>

      </main>
    </div>
  );
}

// --- Sub-components (Views) ---

function SidebarWorldItem({ world, isActive, onSelect, onRename, onDelete }: { 
  world: World, 
  isActive: boolean, 
  onSelect: () => void, 
  onRename: (name: string) => void, 
  onDelete: () => void,
  key?: any
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [editName, setEditName] = useState(world.name);

  if (isConfirming) {
    return (
      <div className="flex items-center gap-2 p-2 bg-rose-900/10 border border-rose-900/30 rounded-xl">
        <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest pl-2">Delete?</span>
        <div className="ml-auto flex gap-1">
          <button onClick={onDelete} className="p-1.5 bg-rose-600 text-white rounded-lg"><Trash2 className="w-3 h-3" /></button>
          <button onClick={() => setIsConfirming(false)} className="p-1.5 bg-slate-800 text-slate-400 rounded-lg"><RefreshCw className="w-3 h-3" /></button>
        </div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 p-1 rounded-xl">
        <input 
          autoFocus 
          value={editName} 
          onChange={(e) => setEditName(e.target.value)}
          className="flex-1 bg-transparent text-xs px-2 py-1 outline-none text-white"
          onKeyDown={(e) => {
            if (e.key === 'Enter') { onRename(editName); setIsEditing(false); }
            if (e.key === 'Escape') { setEditName(world.name); setIsEditing(false); }
          }}
        />
        <button onClick={() => { onRename(editName); setIsEditing(false); }} className="p-1 text-cyan-400"><CheckCircle2 className="w-3 h-3" /></button>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-1">
      <button
        onClick={onSelect}
        className={`flex-1 flex items-center p-3 rounded-xl transition-all gap-3 ${isActive ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 cursor-pointer'}`}
      >
        <MapIcon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'opacity-50'}`} />
        <span className="font-medium text-sm truncate">{world.name}</span>
      </button>
      <div className="flex flex-col md:opacity-0 group-hover:opacity-100 transition-opacity pr-1 border-l border-slate-800/40 md:border-none ml-1">
        <button onClick={() => setIsEditing(true)} className="p-2 md:p-1 hover:text-cyan-400 text-slate-600 md:text-slate-700 transition-colors"><Edit3 className="w-4 h-4 md:w-3 md:h-3" /></button>
        <button onClick={() => setIsConfirming(true)} className="p-2 md:p-1 hover:text-rose-500 text-slate-600 md:text-slate-700 transition-colors"><Trash2 className="w-4 h-4 md:w-3 md:h-3" /></button>
      </div>
    </div>
  );
}

function WorldListView({ worlds, onSelect, onAdd, onDelete, onRename }: { 
  worlds: World[], 
  onSelect: (id: string) => void, 
  onAdd: (name: string) => void,
  onDelete: (id: string) => void,
  onRename: (id: string, name: string) => void
}) {
  const [newName, setNewName] = useState("");

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {worlds.map((world) => (
        <WorldCard 
          key={world.id} 
          world={world} 
          onSelect={() => onSelect(world.id)} 
          onDelete={() => onDelete(world.id)} 
          onRename={(name) => onRename(world.id, name)} 
        />
      ))}

      {/* Add New Card */}
      <div className="bg-[#111622]/40 border-2 border-dashed border-slate-800 p-6 rounded-2xl flex flex-col justify-center items-center gap-4">
        <input 
          type="text" 
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New Realm Name..." 
          className="w-full bg-[#0a0d14] border border-slate-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-cyan-600 text-slate-200"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && newName.trim()) {
              onAdd(newName.trim());
              setNewName("");
            }
          }}
        />
        <button 
          onClick={() => { if(newName.trim()) { onAdd(newName.trim()); setNewName(""); } }}
          className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-xl transition-colors text-xs uppercase tracking-widest border border-slate-700 hover:border-cyan-500/50"
        >
          <Plus className="w-4 h-4" />
          CREATE WORLD
        </button>
      </div>
    </motion.div>
  );
}

function WorldCard({ world, onSelect, onDelete, onRename }: { world: World, onSelect: () => void, onDelete: () => void, onRename: (name: string) => void, key?: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [editName, setEditName] = useState(world.name);

  return (
    <div className="group relative">
      <button 
        onClick={onSelect}
        className={`w-full text-left bg-immersion-card border ${isConfirming ? 'border-rose-900/50' : 'border-slate-800'} p-6 rounded-2xl hover:border-cyan-500/50 transition-all shadow-xl hover:shadow-cyan-500/5`}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl group-hover:bg-cyan-600 group-hover:text-white transition-colors">
            <MapIcon className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{world.dungeons.length} DUNGEONS</span>
        </div>
        {isEditing ? (
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            <input 
              autoFocus 
              value={editName} 
              onChange={(e) => setEditName(e.target.value)} 
              className="flex-1 bg-[#0a0d14] border border-cyan-500 p-2 rounded-xl text-white outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') { onRename(editName); setIsEditing(false); }
              }}
            />
            <button 
              onClick={() => { onRename(editName); setIsEditing(false); }}
              className="p-2 bg-cyan-600 text-white rounded-xl"
            ><CheckCircle2 className="w-4 h-4" /></button>
          </div>
        ) : (
          <h3 className="text-xl font-display font-bold text-white mb-2 leading-tight">{world.name}</h3>
        )}
        <p className="text-slate-400 text-xs leading-relaxed">Descend into the challenges of this realm.</p>
      </button>

      <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-all" onClick={(e) => e.stopPropagation()}>
        {isConfirming ? (
          <>
            <button onClick={onDelete} className="p-2 bg-rose-600 text-white rounded-lg"><Trash2 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(false)} className="p-2 bg-slate-800 text-slate-400 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
          </>
        ) : (
          <>
            <button onClick={() => setIsEditing(true)} className="p-2 text-slate-700 hover:text-cyan-400"><Edit3 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(true)} className="p-2 text-slate-700 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
          </>
        )}
      </div>
    </div>
  );
}

function DungeonListView({ world, onSelect, onAdd, onDelete, onRename }: { 
  world: World, 
  onSelect: (id: string) => void, 
  onAdd: (name: string) => void,
  onDelete: (dungeonId: string) => void,
  onRename: (id: string, name: string) => void
}) {
  const [newName, setNewName] = useState("");

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif italic text-white flex items-center gap-2">
            Dungeons of {world.name}
          </h2>
          <p className="text-slate-400 text-xs mt-1">Select a challenge topic to begin your descent.</p>
        </div>
        
        <div className="flex gap-2">
          <input 
            type="text" 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Summon New Dungeon..." 
            className="bg-[#0a0d14] border border-slate-800 px-3.5 py-2 rounded-lg text-xs focus:outline-none focus:border-cyan-600 min-w-[210px] text-slate-200 shadow-inner"
            onKeyDown={(e) => e.key === 'Enter' && newName && (onAdd(newName), setNewName(""))}
          />
          <button 
            onClick={() => { if(newName) { onAdd(newName); setNewName(""); } }}
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2 rounded-lg transition-all text-[9px] tracking-widest uppercase shadow-md shadow-cyan-900/20"
          >
            SUMMON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {world.dungeons.map((dungeon) => (
          <DungeonCard 
            key={dungeon.id} 
            dungeon={dungeon} 
            onSelect={() => onSelect(dungeon.id)} 
            onDelete={() => onDelete(dungeon.id)} 
            onRename={(name) => onRename(dungeon.id, name)} 
          />
        ))}
      </div>
    </motion.div>
  );
}

function DungeonCard({ dungeon, onSelect, onDelete, onRename }: { dungeon: Dungeon, onSelect: () => void, onDelete: () => void, onRename: (name: string) => void, key?: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [editName, setEditName] = useState(dungeon.name);

  return (
    <div className="group relative">
      <button 
        onClick={onSelect}
        className={`w-full flex items-center gap-5 bg-immersion-card border ${isConfirming ? 'border-rose-900/50' : 'border-slate-800 group-hover:border-cyan-500/50'} p-5 rounded-2xl transition-all hover:bg-[#151b2b] shadow-xl`}
      >
        <div className={`w-14 h-14 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center group-hover:bg-cyan-600 group-hover:text-white transition-all shadow-inner`}>
          <ShieldAlert className="w-6 h-6 opacity-60 group-hover:opacity-100" />
        </div>
        <div className="text-left flex-1 min-w-0">
          {isEditing ? (
            <div onClick={(e) => e.stopPropagation()}>
              <input 
                autoFocus 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)} 
                className="w-full bg-[#0a0d14] border border-cyan-500 p-1 rounded-lg text-white text-sm outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { onRename(editName); setIsEditing(false); }
                }}
              />
            </div>
          ) : (
            <h4 className="font-display font-bold text-white uppercase tracking-wider text-sm truncate">{dungeon.name}</h4>
          )}
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.1em] mt-1">{dungeon.levels.length} Mastery Levels</p>
        </div>
        {!isEditing && <ChevronRight className="ml-auto w-5 h-5 text-slate-700 group-hover:text-cyan-400" />}
      </button>

      <div className="absolute right-12 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all pr-2" onClick={(e) => e.stopPropagation()}>
        {isEditing ? (
          <button onClick={() => { onRename(editName); setIsEditing(false); }} className="p-2 text-cyan-400 bg-slate-800 rounded-lg"><CheckCircle2 className="w-4 h-4" /></button>
        ) : isConfirming ? (
          <>
            <button onClick={onDelete} className="p-2 bg-rose-600 text-white rounded-lg"><Trash2 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(false)} className="p-2 bg-slate-800 text-slate-400 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
          </>
        ) : (
          <>
            <button onClick={() => setIsEditing(true)} className="p-2 text-slate-700 hover:text-cyan-400"><Edit3 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(true)} className="p-2 text-slate-700 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
          </>
        )}
      </div>
    </div>
  );
}

function LevelListView({ dungeon, onSelect, onAdd, onDelete, onRename, onToggleBoss, onCreateBoss }: { 
  dungeon: Dungeon, 
  onSelect: (id: string) => void, 
  onAdd: (name: string) => void,
  onDelete: (levelId: string) => void,
  onRename: (levelId: string, name: string) => void,
  onToggleBoss: () => void,
  onCreateBoss: (q: Partial<Quest>) => void
}) {
  const [newName, setNewName] = useState("");
  const allLevelsDone = dungeon.levels.length > 0 && dungeon.levels.every(l => l.quests.length > 0 && l.quests.every(q => q.isCompleted));

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6 pb-32"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif italic text-white flex items-center gap-2">
            {dungeon.name} Mastery
          </h2>
          <p className="text-slate-400 text-xs mt-1">Conquer each level of concentration to master this dungeon.</p>
        </div>
        
        <div className="flex gap-2">
          <input 
            type="text" 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New Level Focus..." 
            className="bg-[#0a0d14] border border-slate-800 px-3.5 py-2 rounded-lg text-xs focus:outline-none focus:border-cyan-600 min-w-[210px] text-slate-200"
            onKeyDown={(e) => e.key === 'Enter' && newName && (onAdd(newName), setNewName(""))}
          />
          <button 
            onClick={() => { if(newName) { onAdd(newName); setNewName(""); } }}
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2 rounded-lg transition-all text-[9px] tracking-widest uppercase shadow-md shadow-cyan-900/20"
          >
            INITIATE
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {dungeon.levels.map((level) => (
          <LevelCard 
            key={level.id} 
            level={level} 
            onSelect={() => onSelect(level.id)} 
            onDelete={() => onDelete(level.id)}
            onRename={(name) => onRename(level.id, name)}
          />
        ))}

        {/* Boss Quest Section */}
        <div className="mt-12 pt-12 border-t border-slate-800/50">
          {!dungeon.bossQuest ? (
            <button 
              onClick={() => onCreateBoss({ title: `${dungeon.name} Final Challenge`, xpReward: 500 })}
              className={`w-full p-8 rounded-3xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center gap-4 transition-all ${allLevelsDone ? 'hover:border-yellow-500/50 hover:bg-yellow-500/5 cursor-pointer' : 'opacity-40 grayscale cursor-not-allowed'}`}
              disabled={!allLevelsDone}
            >
              <ShieldAlert className="w-12 h-12 text-slate-700" />
              <div className="text-center">
                <h4 className="text-white font-bold uppercase tracking-widest text-sm">Seal of the Final Challenge</h4>
                <p className="text-slate-500 text-xs mt-1">Complete all mastery levels to reveal the Boss Quest.</p>
              </div>
            </button>
          ) : (
            <div className={`p-8 rounded-3xl border-2 transition-all shadow-2xl relative overflow-hidden ${dungeon.bossQuest.isCompleted ? 'border-cyan-500/30 bg-cyan-900/5' : 'border-yellow-500/50 bg-yellow-900/10'}`}>
              {!dungeon.bossQuest.isCompleted && (
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent animate-shimmer" />
              )}
              <div className="flex items-center gap-8">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-xl border ${dungeon.bossQuest.isCompleted ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400' : 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'}`}>
                  {dungeon.bossQuest.isCompleted ? <Star className="w-10 h-10" /> : <Zap className="w-10 h-10 animate-pulse" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-[10px] font-black text-yellow-500 uppercase tracking-[0.3em]">Final Encounter</span>
                    {dungeon.bossQuest.isCompleted && <span className="bg-cyan-500 text-black text-[8px] font-black px-2 py-0.5 rounded uppercase">CONQUERED</span>}
                  </div>
                  <h3 className="text-2xl font-serif italic text-white">{dungeon.bossQuest.title}</h3>
                  <p className="text-slate-400 text-sm mt-1">{dungeon.bossQuest.description}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-mono text-yellow-500">+{dungeon.bossQuest.xpReward} XP</div>
                  <button 
                    onClick={onToggleBoss}
                    className={`mt-4 px-8 py-3 rounded-xl font-black text-[10px] tracking-[0.2em] uppercase transition-all shadow-lg ${dungeon.bossQuest.isCompleted ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-yellow-900/20'}`}
                  >
                    {dungeon.bossQuest.isCompleted ? 'RE-ENGAGE' : 'CHALLENGE BOSS'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}


function LevelCard({ level, onSelect, onDelete, onRename }: { level: DungeonLevel, onSelect: () => void, onDelete: () => void, onRename: (name: string) => void, key?: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [editName, setEditName] = useState(level.name);

  const completedCount = level.quests.filter(q => q.isCompleted).length;
  const totalQuests = level.quests.length;
  const isDone = totalQuests > 0 && completedCount === totalQuests;

  return (
    <div className="group relative">
      <button 
        onClick={onSelect}
        className={`w-full flex items-center gap-8 bg-immersion-card border ${isConfirming ? 'border-rose-900/50' : (isDone ? 'border-cyan-500/30 bg-cyan-900/5' : 'border-slate-800')} p-6 rounded-2xl hover:bg-[#151b2b] transition-all shadow-xl group`}
      >
        <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all ${isDone ? 'border-cyan-500 bg-cyan-500/20 text-cyan-400' : 'border-slate-800 text-slate-600 group-hover:border-slate-700'}`}>
          {isDone ? <Trophy className="w-6 h-6" /> : <Flame className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-opacity" />}
        </div>
        <div className="flex-1 text-left min-w-0">
          {isEditing ? (
            <div onClick={(e) => e.stopPropagation()}>
              <input 
                autoFocus 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)} 
                className="w-full bg-[#0a0d14] border border-cyan-500 p-1 rounded-lg text-white text-lg outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { onRename(editName); setIsEditing(false); }
                }}
              />
            </div>
          ) : (
            <h4 className="font-display font-bold text-white tracking-wider text-xl truncate">{level.name}</h4>
          )}
          <div className="flex items-center gap-4 mt-2">
            <div className="h-2 w-48 bg-[#0a0d14] rounded-full overflow-hidden border border-slate-800">
              <div 
                className={`h-full transition-all duration-700 ${isDone ? 'bg-cyan-500' : 'bg-cyan-800'}`} 
                style={{ width: totalQuests ? `${(completedCount/totalQuests)*100}%` : '0%' }}
              />
            </div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{completedCount} / {totalQuests} CONQUERED</span>
          </div>
        </div>
        {!isEditing && <ChevronRight className="w-6 h-6 text-slate-700 transition-transform group-hover:translate-x-1 group-hover:text-cyan-400" />}
      </button>

      <div className="absolute right-14 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all pr-2" onClick={(e) => e.stopPropagation()}>
        {isEditing ? (
          <button onClick={() => { onRename(editName); setIsEditing(false); }} className="p-2 text-cyan-400 bg-slate-800 rounded-lg"><CheckCircle2 className="w-4 h-4" /></button>
        ) : isConfirming ? (
          <>
            <button onClick={onDelete} className="p-2 bg-rose-600 text-white rounded-lg"><Trash2 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(false)} className="p-2 bg-slate-800 text-slate-400 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
          </>
        ) : (
          <>
            <button onClick={() => setIsEditing(true)} className="p-2 text-slate-700 hover:text-cyan-400"><Edit3 className="w-4 h-4" /></button>
            <button onClick={() => setIsConfirming(true)} className="p-2 text-slate-700 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
          </>
        )}
      </div>
    </div>
  );
}

function QuestListView({ level, pomodoro, onToggle, onAdd, onDelete, onUpdate, onUpdatePomodoro, onAddXp }: { 
  level: DungeonLevel, 
  pomodoro: PomodoroSettings,
  onToggle: (id: string) => void,
  onAdd: (q: Partial<Quest>) => void,
  onDelete: (id: string) => void,
  onUpdate: (id: string, u: Partial<Quest>) => void,
  onUpdatePomodoro: (s: Partial<PomodoroSettings>) => void,
  onAddXp: (amount: number) => void
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sortedQuests = useMemo(() => {
    return [...level.quests].sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      return b.priority - a.priority;
    });
  }, [level.quests]);

  const [questForm, setQuestForm] = useState<Partial<Quest>>({
    title: "",
    description: "",
    xpReward: 50,
    priority: 1
  });

  const handleAdd = () => {
    if (questForm.title) {
      onAdd(questForm);
      setQuestForm({ title: "", description: "", xpReward: 50, priority: 1 });
      setIsAdding(false);
    }
  };

  const handleStartEdit = (q: Quest) => {
    setEditId(q.id);
    setQuestForm({
      title: q.title,
      description: q.description,
      xpReward: q.xpReward,
      priority: q.priority
    });
  };

  const handleUpdate = () => {
    if (editId && questForm.title) {
      onUpdate(editId, questForm);
      setEditId(null);
      setQuestForm({ title: "", description: "", xpReward: 50, priority: 1 });
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8 pb-32"
    >
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        <div className="xl:col-span-2 space-y-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h1 className="text-3xl font-serif italic text-white mb-1">Active Quests</h1>
              <p className="text-slate-400 text-sm">Complete all tasks to master this focus level.</p>
            </div>
            
            <button 
              onClick={() => setIsAdding(true)}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm border-t border-white/20 shadow-lg shadow-blue-900/30 active:translate-y-px transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              NEW QUEST
            </button>
          </div>

          <AnimatePresence>
            {isAdding && (
              <QuestForm 
                form={questForm} 
                onChange={onChange => setQuestForm(prev => ({ ...prev, ...onChange }))} 
                onSave={handleAdd} 
                onCancel={() => setIsAdding(false)}
                title="Manifest New Quest"
              />
            )}

            {editId && (
              <QuestForm 
                form={questForm} 
                onChange={onChange => setQuestForm(prev => ({ ...prev, ...onChange }))} 
                onSave={handleUpdate} 
                onCancel={() => setEditId(null)}
                title="Alter Reality (Edit Quest)"
              />
            )}
          </AnimatePresence>

          <div className="space-y-4">
            {sortedQuests.map((quest) => (
              <QuestCard 
                key={quest.id} 
                quest={quest} 
                onToggle={() => onToggle(quest.id)} 
                onDelete={() => onDelete(quest.id)}
                onEdit={() => handleStartEdit(quest)}
              />
            ))}
            {level.quests.length === 0 && !isAdding && (
              <div className="text-center py-20 bg-slate-900/20 border border-slate-800 rounded-3xl">
                <Trophy className="w-12 h-12 text-slate-800 mx-auto mb-4 opacity-50" />
                <p className="text-slate-500 font-bold tracking-widest text-[10px] uppercase">Scroll of Quests is Empty</p>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-1 space-y-8">
          <PomodoroTimer settings={pomodoro} onUpdate={onUpdatePomodoro} onAddXp={onAddXp} />
        </div>
      </div>
    </motion.div>
  );
}


function QuestCard({ quest, onToggle, onDelete, onEdit }: { 
  quest: Quest, 
  onToggle: () => void, 
  onDelete: () => void,
  onEdit: () => void,
  key?: string
}) {
  const isCritical = quest.priority === 5;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`relative group p-5 rounded-xl flex items-center gap-6 transition-all ${quest.isCompleted ? 'bg-[#0d111a]/40 opacity-60' : 'bg-[#111622] border border-slate-800 hover:bg-[#151b2b] shadow-xl'}`}
    >
      {isCritical && !quest.isCompleted && (
        <div className="absolute -inset-[1px] bg-gradient-to-r from-rose-500 to-transparent rounded-xl opacity-20 pointer-events-none group-hover:opacity-30 transition-opacity" />
      )}

      <div className="flex flex-col items-center justify-center min-w-[60px]">
        <div className={`text-2xl font-black ${isCritical ? 'text-rose-500' : 'text-cyan-500 opacity-70'}`}>{quest.priority}</div>
        <div className={`text-[8px] font-bold uppercase tracking-tighter ${isCritical ? 'text-rose-500/70' : 'text-slate-500'}`}>PRIORITY</div>
      </div>

      <button 
        onClick={onToggle}
        className={`w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg border transition-all ${quest.isCompleted ? 'bg-cyan-600 border-cyan-600 text-white' : 'border-slate-800 bg-[#0a0d14] hover:border-cyan-500/50'}`}
      >
        {quest.isCompleted && <CheckCircle2 className="w-5 h-5" />}
      </button>

      <div className="flex-1 min-w-0">
        <h3 className={`font-bold text-lg leading-tight ${quest.isCompleted ? 'line-through text-slate-500' : 'text-white'}`}>
          {quest.title}
        </h3>
        {quest.description && (
          <p className="text-sm text-slate-400 mt-1 line-clamp-2">{quest.description}</p>
        )}
      </div>

      <div className="text-center w-24">
        <div className={`text-xs font-bold ${isCritical ? 'text-rose-400' : 'text-yellow-500 opacity-80'}`}>+{quest.xpReward} XP</div>
        <div className="mt-3 flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-all">
          <button onClick={onEdit} className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 transition-colors">
            <Edit3 className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-900/40 hover:text-rose-400 flex items-center justify-center text-slate-400 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function QuestForm({ form, onChange, onSave, onCancel, title }: { 
  form: Partial<Quest>, 
  onChange: (f: Partial<Quest>) => void, 
  onSave: () => void, 
  onCancel: () => void, 
  title: string
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      className="bg-[#111622] border border-slate-700 p-8 rounded-3xl shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)] relative overflow-hidden z-50 mb-12 border-t-cyan-500/50"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-shimmer" />
      <h3 className="text-xl font-serif italic text-white mb-8 border-b border-slate-800 pb-4">{title}</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Quest Title</label>
            <input 
              autoFocus
              type="text" 
              value={form.title}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              placeholder="e.g. Master the Scroll of Slopes" 
              className="w-full bg-[#0a0d14] border border-slate-800 p-4 rounded-xl focus:outline-none focus:border-cyan-500 text-white shadow-inner transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Detailed Record</label>
            <textarea 
              value={form.description}
              onChange={(e) => onChange({ ...form, description: e.target.value })}
              placeholder="Describe the path to victory..." 
              className="w-full bg-[#0a0d14] border border-slate-800 p-4 rounded-xl focus:outline-none focus:border-cyan-500 text-white min-h-[120px] resize-none shadow-inner transition-all text-sm leading-relaxed"
            />
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex justify-between">
              Experience Potency <span className="text-cyan-400 font-mono tracking-normal">{form.xpReward} XP</span>
            </label>
            <input 
              type="range" 
              min="10" 
              max="500" 
              step="10"
              value={form.xpReward}
              onChange={(e) => onChange({ ...form, xpReward: parseInt(e.target.value) })}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-[9px] text-slate-600 font-black uppercase tracking-widest mt-2">
              <span>Minor Feat</span>
              <span>EPIC Quest</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Priority Tier</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((p) => (
                <button
                  key={p}
                  onClick={() => onChange({ ...form, priority: p })}
                  className={`flex-1 py-4 rounded-xl font-black transition-all border-2 text-sm ${form.priority === p 
                    ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                    : 'bg-[#0a0d14] border-slate-800 text-slate-600 hover:border-slate-700'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button 
              onClick={onCancel}
              className="flex-1 py-4 bg-slate-800/50 hover:bg-slate-800 text-slate-300 font-black rounded-xl transition-all border border-slate-700/50 text-[10px] tracking-[0.2em]"
            >
              DISCARD
            </button>
            <button 
              onClick={onSave}
              className="flex-1 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-xl transition-all shadow-[0_10px_20px_-5px_rgba(8,145,178,0.4)] border-t border-white/20 text-[10px] tracking-[0.2em]"
            >
              MANIFEST
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProfileView({ player, worlds, onUpdate, onReset }: {
  player: PlayerStats;
  worlds: World[];
  onUpdate: (name: string, bio: string) => void;
  onReset: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [form, setForm] = useState({ name: player.name, bio: player.bio });

  const totalQuests = worlds.reduce((acc, w) => acc + w.dungeons.reduce((acc2, d) => acc2 + d.levels.reduce((acc3, l) => acc3 + l.quests.length, 0), 0), 0);
  const completedQuests = worlds.reduce((acc, w) => acc + w.dungeons.reduce((acc2, d) => acc2 + d.levels.reduce((acc3, l) => acc3 + l.quests.filter(q => q.isCompleted).length, 0), 0), 0);
  const highPriorityQuests = worlds.reduce((acc, w) => acc + w.dungeons.reduce((acc2, d) => acc2 + d.levels.reduce((acc3, l) => acc3 + l.quests.filter(q => q.priority === 5).length, 0), 0), 0);
  const highPriorityCompleted = worlds.reduce((acc, w) => acc + w.dungeons.reduce((acc2, d) => acc2 + d.levels.reduce((acc3, l) => acc3 + l.quests.filter(q => q.priority === 5 && q.isCompleted).length, 0), 0), 0);

  const completedWorldsCount = worlds.filter(w => w.dungeons.length > 0 && w.dungeons.every(d => d.levels.length > 0 && d.levels.every(l => l.quests.every(q => q.isCompleted)))).length;
  const remainingLevelsCount = worlds.reduce((acc, w) => acc + w.dungeons.reduce((acc2, d) => acc2 + d.levels.filter(l => !l.quests.every(q => q.isCompleted)).length, 0), 0);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="bg-[#111622] rounded-3xl border border-slate-800 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 blur-[80px] rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        
        <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-5xl shadow-2xl shadow-cyan-900/20 border border-white/20">
            {(player.name || "A")[0]}
          </div>
          
          <div className="flex-1 space-y-4">
            {isEditing ? (
              <div className="space-y-4">
                <input 
                  type="text" 
                  value={form.name || ""}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-[#0a0d14] border border-slate-700 p-3 rounded-xl text-white font-serif italic text-2xl focus:outline-none focus:border-cyan-500"
                />
                <textarea 
                  value={form.bio || ""}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full bg-[#0a0d14] border border-slate-700 p-3 rounded-xl text-slate-300 text-sm min-h-[100px] resize-none focus:outline-none focus:border-cyan-500"
                />
                <div className="flex gap-4">
                  <button 
                    onClick={() => { onUpdate(form.name, form.bio); setIsEditing(false); }}
                    className="px-6 py-2 bg-cyan-600 text-white rounded-lg font-black text-[10px] tracking-widest uppercase"
                  >
                    SAVE PROFILE
                  </button>
                  <button 
                    onClick={() => { setForm({ name: player.name, bio: player.bio }); setIsEditing(false); }}
                    className="px-6 py-2 bg-slate-800 text-slate-400 rounded-lg font-black text-[10px] tracking-widest uppercase"
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-4xl font-serif italic text-white">{player.name}</h1>
                    <p className="text-slate-400 mt-2 leading-relaxed max-w-xl">{player.bio}</p>
                  </div>
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="p-2 text-slate-500 hover:text-cyan-400 transition-colors"
                  >
                    <Edit3 className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex gap-4 pt-2">
                  <div className="px-3 py-1 bg-cyan-950/40 border border-cyan-800/50 rounded-full text-[10px] font-black text-cyan-400 uppercase tracking-widest">
                    LVL {player.level} Hero
                  </div>
                  <div className="px-3 py-1 bg-yellow-950/40 border border-yellow-800/50 rounded-full text-[10px] font-black text-yellow-500 uppercase tracking-widest">
                    {completedQuests} Quests Conquered
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="World Mastery" value={completedWorldsCount} label={`of ${worlds.length} Realms`} icon={<MapIcon className="w-5 h-5" />} color="bg-blue-500" />
        <StatCard title="Quests Won" value={completedQuests} label={`of ${totalQuests} Total`} icon={<Trophy className="w-5 h-5" />} color="bg-cyan-500" />
        <StatCard title="High Priority" value={highPriorityCompleted} label={`of ${highPriorityQuests} Critical`} icon={<ShieldAlert className="w-5 h-5" />} color="bg-rose-500" />
        <StatCard title="Levels Left" value={remainingLevelsCount} label="Remaining" icon={<Scroll className="w-5 h-5" />} color="bg-amber-500" />
      </div>

      <div className="pt-12 border-t border-slate-800 flex justify-between items-center">
        <div className="text-slate-500 text-xs">
          <p>Danger Zone: These actions are irreversible.</p>
        </div>
        {isConfirmingReset ? (
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest animate-pulse">Are you sure?</span>
            <button 
              onClick={onReset}
              className="px-4 py-2 bg-rose-600 text-white rounded-lg font-black text-[10px] tracking-widest uppercase hover:bg-rose-500 transition-all shadow-lg shadow-rose-900/40"
            >
              YES, RESET
            </button>
            <button 
              onClick={() => setIsConfirmingReset(false)}
              className="px-4 py-2 bg-slate-800 text-slate-400 rounded-lg font-black text-[10px] tracking-widest uppercase"
            >
              CANCEL
            </button>
          </div>
        ) : (
          <button 
            onClick={() => setIsConfirmingReset(true)}
            className="flex items-center gap-2 px-6 py-3 bg-rose-900/20 border border-rose-900/50 text-rose-500 rounded-xl font-black text-[10px] tracking-widest uppercase hover:bg-rose-900/40 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            RESET ALL PROGRESS
          </button>
        )}
      </div>
    </motion.div>
  );
}

function StatCard({ title, value, label, icon, color }: { title: string, value: number, label: string, icon: ReactNode, color: string }) {
  return (
    <div className="bg-[#111622] p-6 rounded-2xl border border-slate-800 shadow-xl group hover:border-slate-700 transition-all">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white mb-4 shadow-lg ${color}`}>
        {icon}
      </div>
      <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{title}</div>
      <div className="text-3xl font-mono text-white mb-1">{value}</div>
      <div className="text-[10px] text-slate-600 font-bold uppercase">{label}</div>
    </div>
  );
}

function RewardManager({ rewards, onUpdate, onClose }: {
  rewards: Reward[];
  onUpdate: (rewards: Reward[]) => void;
  onClose: () => void;
}) {
  const [editingReward, setEditingReward] = useState<Reward | null>(null);

  const handleToggleActive = (id: string) => {
    onUpdate(rewards.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r));
  };

  const handleDelete = (id: string) => {
    onUpdate(rewards.filter(r => r.id !== id));
  };

  const handleSave = (reward: Reward) => {
    if (rewards.find(r => r.id === reward.id)) {
      onUpdate(rewards.map(r => r.id === reward.id ? reward : r));
    } else {
      onUpdate([...rewards, reward]);
    }
    setEditingReward(null);
  };

  const generateId = () => Math.random().toString(36).substring(2, 9);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="absolute inset-0 bg-[#0a0d14] z-50 p-6 flex flex-col"
    >
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-sm font-black text-cyan-400 uppercase tracking-widest flex items-center gap-2">
          <Gift className="w-4 h-4" />
          Reward Armory
        </h3>
        <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
          <Circle className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
        {rewards.map(reward => (
          <div key={reward.id} className={`p-4 rounded-xl border border-slate-800 bg-slate-900/40 flex items-center justify-between group ${reward.isActive ? 'border-cyan-500/20' : 'opacity-50'}`}>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-white truncate">{reward.name}</h4>
              <div className="flex gap-3 mt-1">
                <span className="text-[9px] font-mono text-cyan-500">{reward.xpValue} XP</span>
                <span className="text-[9px] font-mono text-slate-500">{(reward.probability * 100).toFixed(0)}% CHANCE</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => handleToggleActive(reward.id)}
                className={`p-2 rounded-lg transition-colors ${reward.isActive ? 'text-cyan-400' : 'text-slate-600'}`}
                title={reward.isActive ? 'Deactivate' : 'Activate'}
              >
                {reward.isActive ? <CheckCircle2 className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
              </button>
              <button 
                onClick={() => setEditingReward(reward)}
                className="p-2 text-slate-500 hover:text-white transition-colors"
                title="Edit Reward"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button 
                onClick={() => handleDelete(reward.id)}
                className="p-2 text-slate-500 hover:text-rose-500 transition-colors"
                title="Delete Reward"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        <button 
          onClick={() => setEditingReward({ id: generateId(), name: "New Reward", probability: 0.1, xpValue: 100, isActive: true })}
          className="w-full p-4 rounded-xl border border-dashed border-slate-800 text-slate-500 hover:text-slate-300 transition-colors text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          FORGE NEW REWARD
        </button>
      </div>

      <AnimatePresence>
        {editingReward && (
          <div className="absolute inset-0 bg-[#0a0d14]/95 flex items-center justify-center p-6 z-[60]">
            <div className="w-full max-w-sm bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl">
              <h4 className="text-xs font-black text-cyan-400 uppercase tracking-widest mb-6">MODIFY ATTRIBUTES</h4>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Identification</label>
                  <input readOnly value={editingReward.id || ""} className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-[10px] text-slate-600 font-mono outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Nomenclature</label>
                  <input autoFocus value={editingReward.name || ""} onChange={e => setEditingReward({...editingReward, name: e.target.value})} className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs text-white outline-none focus:border-cyan-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Potency (XP)</label>
                    <input type="number" value={editingReward.xpValue ?? 0} onChange={e => setEditingReward({...editingReward, xpValue: parseInt(e.target.value) || 0})} className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs text-white outline-none focus:border-cyan-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Probability (0-100%)</label>
                    <input type="number" min="0" max="100" value={(editingReward.probability ?? 0) * 100} onChange={e => setEditingReward({...editingReward, probability: (parseInt(e.target.value) || 0) / 100})} className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs text-white outline-none focus:border-cyan-500" />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => handleSave(editingReward)} className="flex-1 py-3 bg-cyan-600 text-white rounded-xl font-black text-[10px] tracking-widest uppercase">STABILIZE</button>
                  <button onClick={() => setEditingReward(null)} className="flex-1 py-3 bg-slate-800 text-slate-400 rounded-xl font-black text-[10px] tracking-widest uppercase">ABORT</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PomodoroTimer({ settings, onUpdate, onAddXp }: {
  settings: PomodoroSettings;
  onUpdate: (s: Partial<PomodoroSettings>) => void;
  onAddXp: (amount: number) => void;
}) {
  const [timeLeft, setTimeLeft] = useState(
    settings.mode === 'pomodoro' 
      ? settings.focusTime * 60 
      : settings.mode === 'timer' 
        ? settings.customTimerMinutes * 60 
        : 0
  );
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'focus' | 'rest'>('focus');
  const [cycles, setCycles] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [reward, setReward] = useState<{ name: string, xp: number } | null>(null);

  // Sync timeLeft when mode or settings change and timer is NOT active
  useEffect(() => {
    if (!isActive) {
      if (settings.mode === 'pomodoro') {
        setTimeLeft(mode === 'focus' ? settings.focusTime * 60 : settings.restTime * 60);
      } else if (settings.mode === 'timer') {
        setTimeLeft(settings.customTimerMinutes * 60);
      } else {
        setTimeLeft(0);
      }
    }
  }, [settings.mode, settings.focusTime, settings.restTime, settings.customTimerMinutes, mode]);

  useEffect(() => {
    let interval: any = null;
    if (isActive) {
      if (settings.mode === 'stopwatch') {
        interval = setInterval(() => setTimeLeft(prev => prev + 1), 1000);
      } else if (timeLeft > 0) {
        interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
      } else if (timeLeft === 0) {
        handleTimerEnd();
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, settings.mode]);

  const handleTimerEnd = () => {
    if (settings.mode === 'pomodoro') {
      if (mode === 'focus') {
        setMode('rest');
        setTimeLeft(settings.restTime * 60);
        new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3').play().catch(() => {});
      } else {
        setMode('focus');
        setTimeLeft(settings.focusTime * 60);
        setCycles(prev => prev + 1);
        new Audio('https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3').play().catch(() => {});
        
        if ((cycles + 1) % settings.rewardFrequency === 0) {
          grantReward();
        }
      }
    } else if (settings.mode === 'timer') {
      setIsActive(false);
      new Audio('https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3').play().catch(() => {});
      grantReward();
    }
  };

  const grantReward = () => {
    const activeRewards = settings.availableRewards.filter(r => r.isActive);
    if (activeRewards.length === 0) return;

    const totalWeight = activeRewards.reduce((sum, r) => sum + r.probability, 0);
    let rand = Math.random() * totalWeight;
    
    for (const r of activeRewards) {
      if (rand < r.probability) {
        setReward({ name: r.name, xp: r.xpValue });
        onAddXp(r.xpValue);
        break;
      }
      rand -= r.probability;
    }
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    if (settings.mode === 'pomodoro') {
      setTimeLeft(mode === 'focus' ? settings.focusTime * 60 : settings.restTime * 60);
    } else if (settings.mode === 'timer') {
      setTimeLeft(settings.customTimerMinutes * 60);
    } else {
      setTimeLeft(0);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!settings.enabled) {
    return (
      <button 
        onClick={() => onUpdate({ enabled: true })}
        className="w-fit mx-auto py-2.5 px-6 bg-slate-900 border border-dashed border-slate-800 rounded-xl text-slate-500 hover:text-slate-300 transition-colors text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
      >
        <Timer className="w-4 h-4" />
        Activate Concentration Scroll
      </button>
    );
  }

  return (
    <div className="bg-[#111622] rounded-3xl border border-slate-800 p-6 shadow-2xl relative overflow-hidden border-t-cyan-500/30 min-h-[400px] flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-500" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            {settings.mode === 'pomodoro' ? 'Pomodoro Cycle' : settings.mode === 'timer' ? 'Mystic Countdown' : 'Eternal Stopwatch'}
          </span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowRewards(true)} className="p-1.5 bg-slate-900 rounded-lg text-slate-500 hover:text-cyan-400 transition-colors" title="Manage Rewards">
            <Gift className="w-4 h-4" />
          </button>
          <button onClick={() => setShowSettings(!showSettings)} className="p-1.5 bg-slate-900 rounded-lg text-slate-500 hover:text-white transition-colors">
            <Settings className="w-4 h-4" />
          </button>
          <button onClick={() => { setIsActive(false); onUpdate({ enabled: false }); }} className="p-1.5 bg-slate-900 rounded-lg text-slate-500 hover:text-rose-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showRewards ? (
          <RewardManager 
            rewards={settings.availableRewards} 
            onUpdate={(rewards) => onUpdate({ availableRewards: rewards })} 
            onClose={() => setShowRewards(false)} 
          />
        ) : showSettings ? (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6 py-4 flex-1"
          >
            <div className="space-y-2">
              <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Operational Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['pomodoro', 'timer', 'stopwatch'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => { setIsActive(false); onUpdate({ mode: m }); }}
                    className={`py-2 rounded-lg text-[9px] font-bold uppercase transition-all border ${settings.mode === m ? 'bg-cyan-600/10 border-cyan-500 text-cyan-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {settings.mode === 'pomodoro' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Focus (min)</label>
                    <input 
                      type="number" 
                      value={settings.focusTime ?? 25} 
                      onChange={(e) => onUpdate({ focusTime: parseInt(e.target.value) || 1 })}
                      className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Rest (min)</label>
                    <input 
                      type="number" 
                      value={settings.restTime ?? 5} 
                      onChange={(e) => onUpdate({ restTime: parseInt(e.target.value) || 1 })}
                      className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Reward Cycle Frequency</label>
                  <input 
                    type="number" 
                    value={settings.rewardFrequency ?? 1} 
                    onChange={(e) => onUpdate({ rewardFrequency: parseInt(e.target.value) || 1 })}
                    className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            ) : settings.mode === 'timer' ? (
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest pl-1">Countdown Duration (min)</label>
                <input 
                  type="number" 
                  value={settings.customTimerMinutes ?? 10} 
                  onChange={(e) => onUpdate({ customTimerMinutes: parseInt(e.target.value) || 1 })}
                  className="w-full bg-[#0a0d14] border border-slate-800 p-2 rounded-lg text-xs outline-none focus:border-cyan-500"
                />
                <p className="text-[8px] text-slate-600 mt-2 italic px-1">Completing this countdown grants a random mystery reward.</p>
              </div>
            ) : (
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Open-ended track</p>
                <p className="text-[9px] text-slate-600 mt-1 italic">No direct rewards, focus on completion.</p>
              </div>
            )}
            
            <button onClick={() => setShowSettings(false)} className="w-full py-3 bg-slate-800 hover:bg-slate-700 transition-colors rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-300 border border-slate-700 mt-auto">Return to Timer</button>
          </motion.div>
        ) : (
          <motion.div 
            key="timer"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center flex-1 flex flex-col justify-center"
          >
            <div className={`text-[10px] font-black uppercase tracking-[0.4em] mb-4 ${settings.mode === 'pomodoro' ? (mode === 'focus' ? 'text-rose-500' : 'text-cyan-400') : 'text-cyan-400'}`}>
              {settings.mode === 'pomodoro' ? (mode === 'focus' ? 'CONCENTRATING' : 'RESTORING SPIRIT') : settings.mode === 'timer' ? 'TIME REMAINING' : 'ELAPSED TIME'}
            </div>
            <div className="text-6xl font-mono font-bold text-white mb-8 tracking-tighter">
              {formatTime(timeLeft)}
            </div>
            
            <div className="flex gap-2 justify-center mb-8">
              <button 
                onClick={toggleTimer}
                className={`flex-1 py-4 rounded-xl font-black text-[11px] tracking-widest flex items-center justify-center gap-2 transition-all ${isActive ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/30'}`}
              >
                {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isActive ? 'PAUSE' : timeLeft === (settings.mode === 'stopwatch' ? 0 : (settings.mode === 'pomodoro' ? (mode === 'focus' ? settings.focusTime * 60 : settings.restTime * 60) : settings.customTimerMinutes * 60)) ? 'START' : 'RESUME'}
              </button>
              <button onClick={resetTimer} className="p-4 bg-slate-900 border border-slate-800 text-slate-500 rounded-xl hover:text-slate-300 transition-colors" title="Reset Timer">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {settings.mode === 'pomodoro' && (
              <div className="flex items-center justify-between text-[8px] font-black text-slate-600 uppercase tracking-widest p-4 border-t border-slate-800/50">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-3 h-3" />
                  CYCLES: {cycles}
                </div>
                <div className="flex items-center gap-2">
                  <Gift className="w-3 h-3" />
                  REWARD: IN {settings.rewardFrequency - (cycles % settings.rewardFrequency)}
                </div>
              </div>
            )}

            {settings.mode === 'timer' && (
              <div className="text-[8px] font-black text-slate-600 uppercase tracking-widest p-4 border-t border-slate-800/50 text-center">
                <Gift className="w-3 h-3 inline mr-2" />
                REWARD ON COMPLETION
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {reward && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.5 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="absolute inset-0 bg-[#0a0d14]/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-yellow-500/40 mb-6 animate-bounce border border-white/20">
              <Gift className="w-12 h-12 text-black" />
            </div>
            <h4 className="text-2xl font-serif italic text-white mb-2">MYSTIC REWARD!</h4>
            <p className="text-slate-400 text-sm mb-4">You acquired the <span className="text-yellow-500 font-bold uppercase tracking-wider">{reward.name}</span></p>
            <div className="text-3xl font-mono text-cyan-400 mb-8">+{reward.xp} XP</div>
            <button 
              onClick={() => setReward(null)}
              className="w-full max-w-[200px] py-4 bg-cyan-600 text-white rounded-xl font-black text-[10px] tracking-widest uppercase shadow-xl hover:bg-cyan-500 transition-colors"
            >
              CLAIM & SEAL
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WorldPathMapView({ world, onSelectDungeon, onSelectLevel }: {
  world: World | undefined;
  onSelectDungeon: (id: string) => void;
  onSelectLevel: (dId: string, lId: string) => void;
}) {
  if (!world) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-slate-500 uppercase tracking-widest font-black text-xs space-y-4">
        <div className="w-24 h-24 rounded-full border-4 border-dashed border-slate-800 flex items-center justify-center">
          <MapIcon className="w-10 h-10 opacity-20" />
        </div>
        <div className="text-center space-y-1">
          <p>No Realm Selected</p>
          <p className="text-[10px] text-slate-700">Choose a world from the sidebar to view its map</p>
        </div>
      </div>
    );
  }

  // Calculate high-fidelity stats for the visual progression summary
  const totalDungeons = world.dungeons.length;
  const completedDungeons = world.dungeons.filter(dungeon => {
    const totalQ = dungeon.levels.reduce((acc, l) => acc + l.quests.length, 0);
    const compQ = dungeon.levels.reduce((acc, l) => acc + l.quests.filter(q => q.isCompleted).length, 0);
    return totalQ > 0 && compQ === totalQ;
  }).length;

  const totalLevels = world.dungeons.reduce((acc, d) => acc + d.levels.length, 0);
  const completedLevels = world.dungeons.reduce((acc, d) => acc + d.levels.filter(l => l.quests.length > 0 && l.quests.every(q => q.isCompleted)).length, 0);

  const totalQuests = world.dungeons.reduce((acc, d) => acc + d.levels.reduce((sum, l) => sum + l.quests.length, 0), 0);
  const completedQuests = world.dungeons.reduce((acc, d) => acc + d.levels.reduce((sum, l) => sum + l.quests.filter(q => q.isCompleted).length, 0), 0);
  const worldProgressPercent = totalQuests > 0 ? Math.round((completedQuests / totalQuests) * 100) : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-6xl mx-auto space-y-12 pb-24 px-4"
    >
      <div className="text-center space-y-3 relative">
        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-slate-800 to-transparent -z-10" />
        <span className="bg-[#05070a] px-4 text-[9px] font-black text-cyan-500 uppercase tracking-[0.4em]">Cartographer's Vision</span>
        <h2 className="text-4xl font-serif italic text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">{world.name}</h2>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] max-w-xs mx-auto">Navigate the realms of knowledge and conquer the depths of {world.name}.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Interactive Path Column */}
        <div className="lg:col-span-7 relative space-y-24 bg-[#070a13]/30 border border-slate-900/40 p-4 sm:p-8 rounded-[32px] pt-12">
          {/* Central Vertical Path */}
          <div className="absolute left-1/2 top-0 bottom-0 w-1.5 bg-[#0a0d14] border-x border-slate-800/50 -translate-x-1/2 pointer-events-none rounded-full" />
          <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-cyan-900/20 -translate-x-1/2 pointer-events-none" />

          {world.dungeons.map((dungeon, dIndex) => {
            const dungeonCompletedQuests = dungeon.levels.reduce((acc, l) => acc + l.quests.filter(q => q.isCompleted).length, 0);
            const dungeonTotalQuests = dungeon.levels.reduce((acc, l) => acc + l.quests.length, 0);
            const isDungeonFullCompleted = dungeonTotalQuests > 0 && dungeonCompletedQuests === dungeonTotalQuests && (!dungeon.bossQuest || dungeon.bossQuest.isCompleted);
            const progress = dungeonTotalQuests > 0 ? (dungeonCompletedQuests / dungeonTotalQuests) * 100 : 0;
            
            return (
              <div key={dungeon.id} className="relative">
                {/* Branch Connecting Lines (Visual Only) */}
                <div className={`absolute top-10 left-1/2 w-32 h-[2px] bg-gradient-to-r from-transparent to-slate-800 hidden md:block ${dIndex % 2 === 0 ? '-translate-x-[100%]' : 'translate-x-0'}`} />

                <div className="flex flex-col items-center relative z-10">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: dIndex * 0.1 }}
                  >
                    <button
                      onClick={() => onSelectDungeon(dungeon.id)}
                      className={`relative p-1 rounded-3xl group transition-all duration-500 ${isDungeonFullCompleted ? 'bg-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.5)]' : 'bg-slate-700 hover:bg-cyan-600/50'}`}
                    >
                      <div className={`w-48 sm:w-56 p-6 rounded-[22px] border flex flex-col items-center gap-3 transition-all duration-500 ${isDungeonFullCompleted ? 'bg-[#0a0d14] border-cyan-400 text-white' : 'bg-[#0a0d14] border-slate-700 text-slate-400'}`}>
                        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-lg ${isDungeonFullCompleted ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700'}`}>
                          <Sword className="w-6 h-6 sm:w-7 sm:h-7" />
                        </div>
                        
                        <div className="text-center">
                          <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mb-1">{dungeon.name}</h3>
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 sm:w-20 h-1 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                className={`h-full ${isDungeonFullCompleted ? 'bg-cyan-400' : 'bg-cyan-600/50'}`} 
                              />
                            </div>
                            <span className="text-[8px] font-black text-slate-600">{Math.round(progress)}%</span>
                          </div>
                        </div>

                        {isDungeonFullCompleted && (
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 rounded-full border border-cyan-500/20">
                            <Star className="w-2.5 h-2.5 text-yellow-500 fill-yellow-500" />
                            <span className="text-[8px] font-black text-white uppercase tracking-widest">Mastery</span>
                          </div>
                        )}
                      </div>
                    </button>
                  </motion.div>

                  {/* Level Nodes */}
                  <div className="mt-10 grid grid-cols-4 sm:grid-cols-5 gap-y-10 gap-x-4 max-w-xl">
                    {dungeon.levels.map((level, lIndex) => {
                      const isLevelCompleted = level.quests.length > 0 && level.quests.every(q => q.isCompleted);
                      return (
                        <div key={level.id} className="flex flex-col items-center gap-2 group/level">
                          <motion.button
                            initial={{ opacity: 0, scale: 0 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            whileHover={{ scale: 1.1, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            viewport={{ once: true }}
                            transition={{ delay: (dIndex * 0.1) + (lIndex * 0.05), type: "spring", stiffness: 200 }}
                            onClick={() => onSelectLevel(dungeon.id, level.id)}
                            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-[10px] font-black transition-all relative z-10 ${isLevelCompleted ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-900/40 border-b-2 border-cyan-700' : 'bg-[#111622] border border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-300'}`}
                            title={level.name}
                          >
                             {lIndex + 1}
                             {isLevelCompleted && (
                               <motion.div 
                                 initial={{ scale: 0 }}
                                 animate={{ scale: 1 }}
                                 className="absolute -top-1 -right-1 bg-white text-cyan-600 rounded-full shadow-md p-x-0.5"
                               >
                                 <CheckCircle2 className="w-3 h-3" />
                               </motion.div>
                             )}
                          </motion.button>
                          <motion.span 
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            className="text-[7px] sm:text-[9px] font-bold text-slate-500 group-hover/level:text-slate-300 uppercase tracking-tighter text-center line-clamp-2 max-w-[60px] leading-tight transition-colors"
                          >
                            {level.name}
                          </motion.span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          {world.dungeons.length === 0 && (
            <div className="text-center py-24 bg-[#0a101a] rounded-[40px] border-2 border-dashed border-slate-800/50 flex flex-col items-center gap-4">
               <div className="p-5 bg-slate-900 rounded-full">
                 <Zap className="w-8 h-8 text-slate-700" />
               </div>
               <div className="space-y-1">
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Uncharted Territory</p>
                 <p className="text-[10px] text-slate-600 italic">Add your first dungeon to begin the world map visualization.</p>
               </div>
            </div>
          )}

          <div className="flex justify-center pt-12">
            <div className="px-6 py-3 bg-[#111622] border border-slate-800 rounded-2xl flex items-center gap-3">
               <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.5)]" />
               <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Terminal Objective reached upon complete world mastery</span>
            </div>
          </div>
        </div>

        {/* Right List Summary Overview Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card: High Fidelity Progression Numbers */}
          <div className="bg-[#0a0d14]/85 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 p-8 opacity-5 text-cyan-500 pointer-events-none">
              <Scroll className="w-24 h-24 rotate-12" />
            </div>
            
            <h3 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.25em] mb-4 flex items-center gap-2">
              <Scroll className="w-4 h-4 text-cyan-400" /> Chronological Index
            </h3>

            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-serif text-white font-bold">{worldProgressPercent}%</span>
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">World Compendium completed</span>
              </div>

              {/* Progress bar */}
              <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-900">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${worldProgressPercent}%` }}
                  className="h-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.6)]"
                />
              </div>

              {/* Stats bento points */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900">
                <div className="text-center p-2 rounded-xl bg-[#080b12] border border-slate-950">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">DUNGEONS</p>
                  <p className="text-xs font-bold text-slate-200 mt-1">{completedDungeons} / {totalDungeons}</p>
                </div>
                <div className="text-center p-2 rounded-xl bg-[#080b12] border border-slate-950">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">LEVELS</p>
                  <p className="text-xs font-bold text-slate-200 mt-1">{completedLevels} / {totalLevels}</p>
                </div>
                <div className="text-center p-2 rounded-xl bg-[#080b12] border border-slate-950">
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest font-mono">QUESTS</p>
                  <p className="text-xs font-bold text-slate-200 mt-1">{completedQuests} / {totalQuests}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Detailed Quest Summary Checklist (The requested visual summary list-like view) */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] pl-1 flex items-center gap-2">
              <MapIcon className="w-3.5 h-3.5 text-slate-600" /> Realms & Challenges List
            </h4>

            <div className="space-y-4 max-h-[550px] overflow-y-auto custom-scrollbar pr-1">
              {world.dungeons.map((dungeon) => {
                const dungeonCompQ = dungeon.levels.reduce((acc, l) => acc + l.quests.filter(q => q.isCompleted).length, 0);
                const dungeonTotalQ = dungeon.levels.reduce((acc, l) => acc + l.quests.length, 0);
                const dungeonProgress = dungeonTotalQ > 0 ? (dungeonCompQ / dungeonTotalQ) * 100 : 0;
                const isDungeonDone = dungeonTotalQ > 0 && dungeonCompQ === dungeonTotalQ;

                return (
                  <div key={dungeon.id} className="bg-[#0b0e17]/90 border border-slate-900 rounded-xl p-4.5 space-y-3.5 hover:border-slate-800 transition-colors shadow-sm">
                    <div className="flex items-center justify-between">
                      <button 
                        onClick={() => onSelectDungeon(dungeon.id)}
                        className="text-left group text-[11px] font-black uppercase tracking-wider text-slate-300 hover:text-cyan-400 transition-colors flex items-center gap-2"
                      >
                        <Sword className={`w-3.5 h-3.5 ${isDungeonDone ? 'text-cyan-400' : 'text-slate-600'}`} />
                        <span>{dungeon.name}</span>
                      </button>
                      <span className="text-[9px] font-mono font-bold text-slate-500">
                        {dungeonCompQ}/{dungeonTotalQ} Quests
                      </span>
                    </div>

                    {/* Progress slider for this dungeon */}
                    <div className="h-1 bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${isDungeonDone ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.4)]' : 'bg-cyan-600/40'}`} 
                        style={{ width: `${dungeonProgress}%` }}
                      />
                    </div>

                    {/* Levels list styled elegantly */}
                    <div className="space-y-2 pl-3 border-l border-slate-800/60">
                      {dungeon.levels.map((level, lIndex) => {
                        const lvlCompQ = level.quests.filter(q => q.isCompleted).length;
                        const lvlTotalQ = level.quests.length;
                        const isLvlDone = lvlTotalQ > 0 && lvlCompQ === lvlTotalQ;

                        return (
                          <button
                            key={level.id}
                            onClick={() => onSelectLevel(dungeon.id, level.id)}
                            className="w-full flex items-center justify-between text-left py-1 text-[10px] text-slate-400 hover:text-slate-200 transition-colors group/level"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isLvlDone ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                              )}
                              <span className="font-bold truncate uppercase tracking-wide group-hover/level:text-white">
                                {lIndex + 1}. {level.name}
                              </span>
                            </div>
                            <span className="text-[8px] font-mono text-slate-600 group-hover/level:text-cyan-500 shrink-0 font-bold ml-2">
                              {lvlCompQ}/{lvlTotalQ} Done
                            </span>
                          </button>
                        );
                      })}

                      {dungeon.levels.length === 0 && (
                        <p className="text-[8px] text-slate-600 uppercase tracking-widest italic pl-2">No levels added yet</p>
                      )}
                    </div>
                  </div>
                );
              })}

              {world.dungeons.length === 0 && (
                <div className="text-center p-6 border border-dashed border-slate-800 rounded-xl bg-slate-950/20">
                  <p className="text-[10px] text-slate-600 uppercase font-bold tracking-wider">No dungeons created on this realm</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

