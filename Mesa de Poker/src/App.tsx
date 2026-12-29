import { useCallback, useEffect, useState } from 'react';
import { Lobby } from './components/Lobby';
import { PokerTable } from './components/PokerTable';
import { SettingsModal } from './components/SettingsModal';
import { pokerAudio } from './game/audio';
import { applyXpGain, formatChips } from './game/rooms';
import { downloadStandaloneHtml } from './game/singleFileExport';
import { clearProfile, loadProfile, saveProfile } from './game/storage';
import { GameMode, MatchSummary, PlayerProfile, RoomConfig } from './game/types';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<'lobby' | 'table'>('lobby');
  const [activeRoom, setActiveRoom] = useState<RoomConfig | null>(null);
  const [mode, setMode] = useState<GameMode>('ai');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Sync audio preference & auto-save to localStorage
  useEffect(() => {
    pokerAudio.setEnabled(profile.soundEnabled);
    saveProfile(profile);
  }, [profile]);

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    window.setTimeout(() => {
      setNotice((prev) => (prev === text ? null : prev));
    }, 2400);
  }, []);

  const handleUpdateProfile = useCallback((partial: Partial<PlayerProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...partial,
      name: partial.name !== undefined ? partial.name.slice(0, 18) : prev.name,
      player2Name:
        partial.player2Name !== undefined ? partial.player2Name.slice(0, 18) : prev.player2Name,
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setProfile((prev) => {
      const next = !prev.soundEnabled;
      pokerAudio.setEnabled(next);
      if (next) pokerAudio.uiClick();
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const handleFreeReload = useCallback(() => {
    pokerAudio.winHand();
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins + 2000,
      freeReloadCount: prev.freeReloadCount + 1,
    }));
    showNotice('+2.000 monedas añadidas gratis');
  }, [showNotice]);

  const handleSelectRoom = useCallback(
    (room: RoomConfig) => {
      if (profile.level < room.minLevel || profile.coins < room.buyIn) return;
      pokerAudio.uiClick();
      setProfile((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - room.buyIn),
      }));
      setActiveRoom(room);
      setScreen('table');
    },
    [profile.coins, profile.level]
  );

  const handleStakeRematch = useCallback((): boolean => {
    if (!activeRoom) return false;
    if (profile.coins < activeRoom.buyIn) return false;
    setProfile((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - activeRoom.buyIn),
    }));
    return true;
  }, [activeRoom, profile.coins]);

  const handleHandWonByPlayer = useCallback(
    (bestHandName: string, bestHandCategory: number, xpEarned: number) => {
      setProfile((prev) => {
        const gained = applyXpGain(prev.level, prev.xp, xpEarned);
        const improvedBest = bestHandCategory > prev.bestHandCategory;
        return {
          ...prev,
          handsWon: prev.handsWon + 1,
          xp: gained.xp,
          level: gained.level,
          bestHandName: improvedBest ? bestHandName : prev.bestHandName,
          bestHandCategory: improvedBest ? bestHandCategory : prev.bestHandCategory,
        };
      });
    },
    []
  );

  const handleMatchFinished = useCallback(
    (winnerIndex: 0 | 1, handsPlayed: number, forfeited: boolean): MatchSummary => {
      const room = activeRoom!;
      const playerWon = winnerIndex === 0;
      const xpEarned = playerWon ? room.xpWinMatch : room.xpLoseMatch;
      const coinsAwarded = playerWon ? room.prizePot : 0;
      const coinsDelta = playerWon ? room.buyIn : -room.buyIn;

      const gained = applyXpGain(profile.level, profile.xp, xpEarned);

      setProfile((prev) => {
        const nextXp = applyXpGain(prev.level, prev.xp, xpEarned);
        return {
          ...prev,
          coins: prev.coins + coinsAwarded,
          xp: nextXp.xp,
          level: nextXp.level,
          wins: prev.wins + (playerWon ? 1 : 0),
          losses: prev.losses + (playerWon ? 0 : 1),
        };
      });

      return {
        winnerIndex,
        winnerName:
          winnerIndex === 0
            ? profile.name
            : mode === 'local2p'
            ? profile.player2Name
            : room.aiName,
        room,
        coinsDelta,
        xpEarned,
        leveledUp: gained.leveledUp,
        newLevel: gained.level,
        handsPlayed,
        forfeited,
      };
    },
    [activeRoom, mode, profile.level, profile.name, profile.player2Name, profile.xp]
  );

  const handleLeaveTable = useCallback(
    (forfeited: boolean) => {
      if (forfeited && activeRoom) {
        setProfile((prev) => ({
          ...prev,
          losses: prev.losses + 1,
        }));
        showNotice(`Saliste de ${activeRoom.city} (-${formatChips(activeRoom.buyIn)})`);
      }
      setScreen('lobby');
      setActiveRoom(null);
    },
    [activeRoom, showNotice]
  );

  const handleResetProgress = useCallback(() => {
    const fresh = clearProfile();
    setProfile(fresh);
    setScreen('lobby');
    setActiveRoom(null);
    showNotice('Progreso reiniciado');
  }, [showNotice]);

  const handleDownloadStandalone = useCallback(() => {
    downloadStandaloneHtml();
    showNotice('Descargando mesa-real-holdem.html');
  }, [showNotice]);

  return (
    <div className="h-full w-full overflow-hidden relative bg-[#0B1220]">
      {screen === 'lobby' || !activeRoom ? (
        <Lobby
          profile={profile}
          mode={mode}
          onModeChange={(m) => {
            pokerAudio.uiClick();
            setMode(m);
          }}
          onSelectRoom={handleSelectRoom}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => {
            pokerAudio.uiClick();
            setSettingsOpen(true);
          }}
          onFreeReload={handleFreeReload}
          onDownloadStandalone={handleDownloadStandalone}
        />
      ) : (
        <PokerTable
          key={`${activeRoom.id}-${mode}`}
          room={activeRoom}
          profile={profile}
          mode={mode}
          onLeave={handleLeaveTable}
          onHandWonByPlayer={handleHandWonByPlayer}
          onMatchFinished={handleMatchFinished}
          onStakeRematch={handleStakeRematch}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => {
            pokerAudio.uiClick();
            setSettingsOpen(true);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          profile={profile}
          onUpdate={handleUpdateProfile}
          onResetProgress={handleResetProgress}
          onDownloadStandalone={handleDownloadStandalone}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {notice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-slate-900/95 border border-amber-400/45 text-amber-200 text-sm font-semibold shadow-2xl pointer-events-none animate-modal-in whitespace-nowrap">
          {notice}
        </div>
      )}
    </div>
  );
}
