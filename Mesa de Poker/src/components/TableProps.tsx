import { ClassicCardBackPattern } from './PlayingCard';

/**
 * Straightened physical casino deck shoe & recessed muck footprint aligned
 * cleanly with the 5 community cards axis (0deg square alignment, zero tilt).
 */
export function DeckShoe({ accentColor = '#122921' }: { accentColor?: string }) {
  return (
    <div className="hidden md:flex flex-col items-center gap-1.5 select-none pointer-events-none shrink-0" aria-hidden="true">
      <div className="relative w-[56px] h-[78px] sm:w-[66px] sm:h-[92px] lg:w-[68px] lg:h-[96px]">
        {/* Soft ambient shadow cast straight down beneath the deck block */}
        <div
          style={{ transform: 'translate3d(2px, 12px, 0) scale(1.03)' }}
          className="absolute inset-0 rounded-[7px] bg-black/48 blur-[8px]"
        />
        {/* Crisp dark grounded contact shadow hugging the lower edge */}
        <div
          style={{ transform: 'translate3d(1px, 7px, 0)' }}
          className="absolute inset-0 rounded-[7px] bg-black/84 blur-[2.5px]"
        />

        {/* Visible 52-card lateral & bottom paper-block thickness wall (straight, aligned to board) */}
        <div
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, #e7e0d0 0px, #e7e0d0 1.2px, #a59c89 1.2px, #a59c89 2.4px)',
            boxShadow:
              'inset -2px 0 3px rgba(0,0,0,0.34), inset 2px 0 2px rgba(0,0,0,0.22), 0 1px 0 rgba(0,0,0,0.72)',
          }}
          className="absolute left-[1px] right-[-2px] top-[5px] bottom-[-7px] rounded-[7px] border border-[#968e7c]"
        />

        {/* Right lateral card-edge bevel strip emphasizing solid deck volume */}
        <div
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, #dfd8c8 0px, #dfd8c8 1.2px, #8e8675 1.2px, #8e8675 2.4px)',
          }}
          className="absolute top-[2px] bottom-[-5px] right-[-3px] w-[4px] rounded-r-[4px] border-r border-[#7c7464]"
        />

        {/* Stepped upper card layers for authentic stacked feel */}
        {[2, 1].map((layer) => (
          <div
            key={layer}
            style={{
              transform: `translate3d(0px, ${-layer * 2.2}px, 0)`,
              backgroundColor: '#e9e2d2',
              boxShadow: '0 1px 0 rgba(36,30,22,0.48)',
            }}
            className="absolute inset-0 rounded-[7px] border border-[#c5bdaa]"
          />
        ))}

        {/* Top card resting square and straight on the deck */}
        <div
          style={{
            transform: 'translate3d(0px, -6px, 0)',
            backgroundColor: '#efe9dc',
            boxShadow: '0 1.5px 0 #b8b09d, inset 0 1px 0 rgba(255,255,255,0.52)',
          }}
          className="absolute inset-0 rounded-[7px] p-[3px] border border-[#d6cfc0]"
        >
          <ClassicCardBackPattern color={accentColor} compact className="rounded-[4px]" />
        </div>
      </div>

      <span
        className="text-[9px] font-mono uppercase tracking-[0.26em] text-[#ded6c0]/38"
        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}
      >
        Mazo
      </span>
    </div>
  );
}

export function MuckPile({
  count = 0,
  isDropTarget = false,
  accentColor = '#122921',
}: {
  count: number;
  isDropTarget?: boolean;
  accentColor?: string;
}) {
  return (
    <div
      className={`hidden md:flex flex-col items-center gap-1.5 select-none pointer-events-none shrink-0 transition-transform duration-300 ${
        isDropTarget ? 'scale-105' : 'scale-100'
      }`}
      aria-hidden="true"
    >
      <div
        className="relative w-[56px] h-[78px] sm:w-[66px] sm:h-[92px] lg:w-[68px] lg:h-[96px] rounded-[7px] flex items-center justify-center transition-colors duration-200"
        style={{
          border: isDropTarget
            ? '1.5px solid rgba(214, 118, 124, 0.78)'
            : '1px solid rgba(239, 233, 220, 0.12)',
          backgroundColor: isDropTarget ? 'rgba(110, 36, 44, 0.25)' : 'rgba(0, 0, 0, 0.14)',
          boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.42), 0 1px 0 rgba(239,233,220,0.08)',
        }}
      >
        {count > 0 ? (
          Array.from({ length: Math.min(6, count) }).map((_, idx) => {
            const rot = (idx % 2 === 0 ? 1 : -1) * (2 + ((idx * 5) % 6));
            const dx = ((idx * 7) % 5) - 2;
            const dy = -idx * 1.4;
            return (
              <div
                key={idx}
                style={{
                  transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`,
                  backgroundColor: '#efe9dc',
                  boxShadow:
                    idx === 0
                      ? '0 2px 0 #a8a08e, 0 5px 10px rgba(0,0,0,0.68)'
                      : '0 1px 0 #b0a896, 0 3px 6px rgba(0,0,0,0.48)',
                  filter: `brightness(${Math.max(0.82, 1 - (Math.min(6, count) - 1 - idx) * 0.045)})`,
                }}
                className="w-[52px] h-[72px] sm:w-[62px] sm:h-[86px] rounded-[6px] p-[2.5px] border border-[#c7c0b0] absolute"
              >
                <ClassicCardBackPattern color={accentColor} compact className="rounded-[3px]" />
              </div>
            );
          })
        ) : (
          <span
            className={`text-[9px] font-mono uppercase tracking-[0.2em] text-center px-1 ${
              isDropTarget ? 'text-rose-200 font-bold' : 'text-[#ded6c0]/28'
            }`}
          >
            {isDropTarget ? 'Soltar' : 'Muck'}
          </span>
        )}
      </div>
      <span
        className={`text-[9px] font-mono uppercase tracking-[0.26em] ${
          isDropTarget ? 'text-rose-300 font-bold' : 'text-[#ded6c0]/38'
        }`}
        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}
      >
        Descarte
      </span>
    </div>
  );
}
