import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  HelpCircle,
  Lock,
  Plus,
  Settings,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Bot,
  X,
} from 'lucide-react';
import { HAND_RANKING_GUIDE } from '../game/pokerEngine';
import { ROOMS, formatChips, formatShortChips, xpNeededForLevel } from '../game/rooms';
import { GameMode, PlayerProfile, RoomConfig } from '../game/types';
import { CityEmblem, CoinIcon, PlayerAvatar } from './CityArt';

interface LobbyProps {
  profile: PlayerProfile;
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  onSelectRoom: (room: RoomConfig) => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onFreeReload: () => void;
  onDownloadStandalone: () => void;
}

export function Lobby({
  profile,
  mode,
  onModeChange,
  onSelectRoom,
  onToggleSound,
  onOpenSettings,
  onFreeReload,
  onDownloadStandalone,
}: LobbyProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [showRules, setShowRules] = useState(false);

  const xpNeeded = xpNeededForLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / xpNeeded) * 100));
  const isLowCoins = profile.coins < ROOMS[0].buyIn;

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0B1220] text-slate-100 overflow-hidden relative">
      {/* Subtle arena geometric background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.14), transparent 55%), radial-gradient(circle at 85% 95%, rgba(245, 158, 11, 0.08), transparent 45%)',
        }}
      />

      {/* TOP BAR (8 Ball Pool Fixed Header) */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-[#0F1829]/95 border-b border-white/10 shrink-0">
        {/* Left: Player Avatar, Name, Level & XP */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-3 text-left group min-w-0"
          title="Editar perfil"
        >
          <div className="relative shrink-0">
            <PlayerAvatar avatarId={profile.avatarId} size={44} />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-display font-extrabold text-xs flex items-center justify-center border-2 border-[#0F1829] tabular-nums">
              {profile.level}
            </span>
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-lg leading-none text-white truncate max-w-[140px] sm:max-w-[180px] group-hover:text-amber-300 transition-colors">
              {profile.name}
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="relative w-24 sm:w-32 h-2 rounded-full bg-slate-800 overflow-hidden xp-sheen">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-[width] duration-300"
                  style={{ width: `${Math.max(4, xpPct)}%` }}
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap hidden sm:inline">
                {profile.xp}/{xpNeeded} XP
              </span>
            </div>
          </div>
        </button>

        {/* Center: Brand Wordmark */}
        <div className="hidden lg:flex items-center gap-2 select-none shrink-0">
          <span className="font-display font-extrabold text-2xl tracking-wide text-white uppercase whitespace-nowrap">
            Mesa Real
          </span>
          <span className="font-display font-bold text-2xl tracking-wide text-amber-400 uppercase whitespace-nowrap">
            Hold&apos;em
          </span>
        </div>

        {/* Right: Coins + Reload + Audio + Settings */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2 bg-slate-900/90 border border-amber-400/30 rounded-full pl-2 pr-3 py-1.5 shadow-inner">
            <CoinIcon size={20} />
            <span className="font-display font-extrabold text-lg sm:text-xl text-amber-300 tabular-nums leading-none whitespace-nowrap">
              {formatChips(profile.coins)}
            </span>
            <button
              type="button"
              onClick={onFreeReload}
              title={isLowCoins ? 'Recargar monedas gratis' : 'Añadir +2.000 monedas gratis'}
              className={`ml-1 w-6 h-6 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                isLowCoins
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                  : 'bg-amber-400/20 hover:bg-amber-400 text-amber-300 hover:text-slate-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={profile.soundEnabled ? 'Silenciar audio' : 'Activar audio'}
            className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-white/10 flex items-center justify-center text-slate-200 transition-colors shrink-0"
          >
            {profile.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ajustes"
            className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-white/10 flex items-center justify-center text-slate-200 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN LOBBY CONTENT */}
      <main className="relative z-10 flex-1 flex flex-col justify-center min-h-0 px-4 sm:px-8 py-4 sm:py-6 gap-5 sm:gap-6">
        {/* Sub-header controls: Mode selector & free reload banner */}
        <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white uppercase leading-none">
              Elige tu sala 1 vs 1
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Gana el duelo Heads-Up y duplica tu entrada · Progreso guardado automáticamente
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mode segmented toggle */}
            <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-white/10">
              <button
                type="button"
                onClick={() => onModeChange('ai')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'ai'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                1 vs 1 IA
              </button>
              <button
                type="button"
                onClick={() => onModeChange('local2p')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'local2p'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                2 Jugadores
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Jugadas
            </button>
          </div>
        </div>

        {/* Low balance helper */}
        {isLowCoins && (
          <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35">
            <span className="text-sm text-amber-100">
              Te quedaste con pocas monedas para entrar a la mesa básica. Recarga gratis para seguir jugando.
            </span>
            <button
              type="button"
              onClick={onFreeReload}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm uppercase tracking-wide transition-colors whitespace-nowrap shrink-0"
            >
              Recargar +2.000 monedas
            </button>
          </div>
        )}

        {/* Horizontal Room Carousel (8 Ball Pool style city cards) */}
        <div className="relative max-w-6xl w-full mx-auto">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            aria-label="Salas anteriores"
            className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-white/15 items-center justify-center text-white shadow-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            ref={carouselRef}
            className="lobby-scroll flex gap-4 sm:gap-5 overflow-x-auto pb-4 pt-2 px-1 snap-x snap-mandatory"
          >
            {ROOMS.map((room) => {
              const unlocked = profile.level >= room.minLevel;
              const canAfford = profile.coins >= room.buyIn;
              const playable = unlocked && canAfford;

              return (
                <div
                  key={room.id}
                  style={{
                    background: `linear-gradient(170deg, ${room.theme.cardBgTop} 0%, ${room.theme.cardBgBottom} 100%)`,
                  }}
                  className={`snap-center shrink-0 w-[236px] sm:w-[258px] rounded-2xl border border-white/15 overflow-hidden flex flex-col shadow-[0_14px_32px_rgba(0,0,0,0.42)] transition-transform duration-200 ${
                    playable ? 'hover:-translate-y-1.5' : 'opacity-80'
                  }`}
                >
                  {/* City Skyline Banner */}
                  <div className="relative h-[108px] border-b border-white/10 overflow-hidden bg-black/20">
                    <CityEmblem roomId={room.id} accent={room.theme.accent} />
                    <div className="absolute top-3 left-3.5 right-3.5 flex items-start justify-between">
                      <div>
                        <div className="font-display font-extrabold text-2xl text-white uppercase tracking-wide leading-none drop-shadow">
                          {room.city}
                        </div>
                        <div className="text-[11px] font-medium text-white/75 mt-1">
                          {room.subtitle}
                        </div>
                      </div>
                      {!unlocked && (
                        <div className="flex items-center gap-1 bg-black/55 text-slate-200 px-2 py-1 rounded-md text-[11px] font-semibold">
                          <Lock className="w-3 h-3" />
                          Nv. {room.minLevel}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Prize Pot Highlight */}
                  <div className="flex flex-col items-center px-4 py-4 flex-1 justify-between gap-3.5">
                    <div className="text-center w-full">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                        Premio Total (Bote)
                      </div>
                      <div className="flex items-center justify-center gap-1.5 mt-1">
                        <CoinIcon size={22} />
                        <span className="font-display font-extrabold text-4xl text-amber-300 tabular-nums leading-none">
                          {formatChips(room.prizePot)}
                        </span>
                      </div>
                    </div>

                    {/* Clean table metadata strip */}
                    <div className="w-full pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/80">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-white/55">Entrada</span>
                        <span className="font-mono font-semibold tabular-nums">{formatShortChips(room.buyIn)}</span>
                      </div>
                      <div className="w-px h-6 bg-white/12" />
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] uppercase tracking-wider text-white/55">Ciegas</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatShortChips(room.sb)}/{formatShortChips(room.bb)}
                        </span>
                      </div>
                      <div className="w-px h-6 bg-white/12" />
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] uppercase tracking-wider text-white/55">Rival</span>
                        <span className="font-semibold text-white/95 truncate max-w-[66px]">
                          {mode === 'local2p' ? 'Local' : room.aiName}
                        </span>
                      </div>
                    </div>

                    {/* Felt preview + Play Button */}
                    <button
                      type="button"
                      disabled={!playable}
                      onClick={() => onSelectRoom(room)}
                      className={`w-full py-2.5 rounded-xl font-display font-extrabold text-lg uppercase tracking-wider transition-all shadow-md ${
                        playable
                          ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950'
                          : 'bg-black/40 text-white/45 border border-white/10'
                      }`}
                    >
                      {!unlocked
                        ? `Requiere Nivel ${room.minLevel}`
                        : !canAfford
                        ? 'Monedas insuficientes'
                        : 'Jugar ahora'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            aria-label="Siguientes salas"
            className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-white/15 items-center justify-center text-white shadow-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </main>

      {/* BOTTOM QUIET STATS & SINGLE-FILE HTML EXPORT FOOTER */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-3 bg-[#0F1829]/90 border-t border-white/10 text-xs text-slate-400 shrink-0">
        <div className="flex flex-wrap items-center gap-4 tabular-nums">
          <span className="flex items-center gap-1.5 text-slate-200 font-medium">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            {profile.wins} victorias · {profile.losses} derrotas
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline">
            Manos ganadas: <strong className="text-slate-200">{profile.handsWon}</strong>
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline">
            Mejor jugada: <strong className="text-slate-200">{profile.bestHandName}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={onDownloadStandalone}
          className="flex items-center gap-1.5 text-slate-300 hover:text-amber-300 font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Descargar HTML único
        </button>
      </footer>

      {/* HAND RANKINGS MODAL */}
      {showRules && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowRules(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-2xl bg-[#111B2E] border border-white/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <h2 className="font-display font-extrabold text-2xl uppercase tracking-wide text-white">
                Jerarquía de Jugadas
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-y-auto divide-y divide-white/8">
              {HAND_RANKING_GUIDE.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-amber-400 w-5 tabular-nums">
                      {10 - idx}.
                    </span>
                    <span className="font-semibold text-white">{item.name}</span>
                  </div>
                  <span className="text-xs text-slate-400 text-right">{item.example}</span>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-black/20 text-[11px] text-slate-400 border-t border-white/10">
              En 1 vs 1 (Heads-Up), la ficha de Repartidor (D) es Ciega Pequeña y actúa primero antes del Flop.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
