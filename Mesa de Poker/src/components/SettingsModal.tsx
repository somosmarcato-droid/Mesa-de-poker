import { useState } from 'react';
import { Download, RotateCcw, X } from 'lucide-react';
import { AVATAR_OPTIONS } from '../game/rooms';
import { PlayerProfile } from '../game/types';
import { PlayerAvatar } from './CityArt';

interface SettingsModalProps {
  profile: PlayerProfile;
  onUpdate: (partial: Partial<PlayerProfile>) => void;
  onResetProgress: () => void;
  onDownloadStandalone: () => void;
  onClose: () => void;
}

export function SettingsModal({
  profile,
  onUpdate,
  onResetProgress,
  onDownloadStandalone,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#111B2E] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="font-display font-extrabold text-2xl uppercase tracking-wide text-white">
            Ajustes y Perfil
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Player Name & P2 Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="p1-name" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Tu nombre
              </label>
              <input
                id="p1-name"
                type="text"
                maxLength={18}
                value={profile.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label htmlFor="p2-name" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Jugador 2 (Local)
              </label>
              <input
                id="p2-name"
                type="text"
                maxLength={18}
                value={profile.player2Name}
                onChange={(e) => onUpdate({ player2Name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Avatar Picker */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Avatar
            </div>
            <div className="flex items-center justify-between gap-2">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => onUpdate({ avatarId: opt.id })}
                  className={`p-1 rounded-full transition-transform ${
                    profile.avatarId === opt.id
                      ? 'ring-2 ring-amber-400 scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar avatarId={opt.id} size={40} />
                </button>
              ))}
            </div>
          </div>

          {/* Audio & 4-Color Deck Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-sm text-slate-200 font-medium">Efectos de sonido (Web Audio)</span>
              <input
                type="checkbox"
                checked={profile.soundEnabled}
                onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
                className="w-4 h-4 accent-amber-400"
              />
            </label>
            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-sm text-slate-200 font-medium">Baraja de 4 colores (♦ azul, ♣ verde)</span>
              <input
                type="checkbox"
                checked={profile.fourColorDeck}
                onChange={(e) => onUpdate({ fourColorDeck: e.target.checked })}
                className="w-4 h-4 accent-amber-400"
              />
            </label>
          </div>

          {/* Turn Timer Selector */}
          <div className="pt-2 border-t border-white/10">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Tiempo por turno
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: 15, label: '15s' },
                { val: 25, label: '25s' },
                { val: 40, label: '40s' },
                { val: 0, label: 'Libre' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onUpdate({ turnSeconds: opt.val })}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                    profile.turnSeconds === opt.val
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Standalone Single-File HTML Export */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <button
              type="button"
              onClick={onDownloadStandalone}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              Descargar juego en un solo HTML
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-800/80 hover:bg-rose-600/25 text-slate-300 hover:text-rose-200 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar progreso y monedas
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                >
                  Confirmar reinicio
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
