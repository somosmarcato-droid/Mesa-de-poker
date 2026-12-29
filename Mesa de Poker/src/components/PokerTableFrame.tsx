import React, { useMemo } from 'react';
import { getTableTextures } from '../game/tableTextures';

interface PokerTableFrameProps {
  city: string;
  feltCenter: string;
  feltEdge: string;
  focusTarget: 'player' | 'opponent' | 'board' | 'pot' | 'showdown';
  cameraTransform: string;
  spotlightTransform: string;
  onFeltDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Pure angled 3D perspective poker table surface (seated player view looking across toward opponent).
 * Keeps leather bolster, fine stitching, satin dark walnut racetrack, procedural wool baize maps,
 * warm overhead lighting & worn "LONDRES" watermark (8% opacity, positioned below community cards).
 * All interactive cards, avatars, buttons, and free chips live in unclipped HUD layers above this frame.
 */
export function PokerTableFrame({
  city,
  feltCenter,
  feltEdge,
  focusTarget,
  cameraTransform,
  spotlightTransform,
  onFeltDoubleClick,
}: PokerTableFrameProps) {
  const textures = useMemo(() => getTableTextures(), []);

  return (
    <div className="table-perspective-viewport absolute inset-0 z-10 flex items-center justify-center px-3 sm:px-6 pt-5 pb-[82px] sm:pb-[88px] md:pr-20 lg:pr-24 pointer-events-none">
      {/* Angled casino table rotated ~26° in true 3D perspective (wider at bottom, narrower toward opponent) */}
      <div
        className="table-camera-stage relative w-full max-w-[1200px] rounded-[9999px] flex items-center justify-center pointer-events-auto"
        style={{
          aspectRatio: '1.94 / 1',
          maxHeight: '100%',
          padding: 'clamp(16px, 2.5vw, 34px)',
          backgroundColor: '#191411',
          backgroundImage: textures?.leatherAlbedoUrl
            ? `linear-gradient(180deg, rgba(255,228,196,0.09) 0%, rgba(255,222,184,0.02) 18%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.44) 84%, rgba(0,0,0,0.72) 100%), url("${textures.leatherAlbedoUrl}")`
            : 'linear-gradient(180deg, #27201b 0%, #191411 48%, #0e0b09 100%)',
          backgroundSize: textures?.leatherAlbedoUrl ? '100% 100%, 190px 190px' : '100% 100%',
          // Thick curved front rail drop skirt + grounded floor shadow (zero neon halo)
          boxShadow:
            '0 18px 0 #0a0806, 0 26px 38px rgba(0, 0, 0, 0.82), 0 46px 68px rgba(0, 0, 0, 0.56), inset 0 3px 5px rgba(255, 224, 186, 0.16), inset 0 14px 26px rgba(255, 220, 178, 0.05), inset 0 -14px 22px rgba(0, 0, 0, 0.84), inset 0 0 0 1px rgba(255, 228, 194, 0.07)',
          transform: cameraTransform,
        }}
      >
        {/* Leather bump/grain relief */}
        {textures?.leatherBumpUrl && (
          <div
            className="pointer-events-none absolute inset-0 rounded-[9999px]"
            style={{
              backgroundImage: `url("${textures.leatherBumpUrl}")`,
              backgroundSize: '190px 190px',
              opacity: 0.9,
            }}
            aria-hidden="true"
          />
        )}

        {/* Fine stitched bolster seam */}
        <div
          className="pointer-events-none absolute rounded-[9999px]"
          style={{
            inset: 'clamp(7px, 1.05vw, 14px)',
            border: '1.25px dashed rgba(114, 88, 66, 0.44)',
            boxShadow: '0 1px 0 rgba(0,0,0,0.7), inset 0 1px 0 rgba(0,0,0,0.55)',
          }}
          aria-hidden="true"
        />

        {/* Recessed shadow groove separating leather bolster from walnut racetrack */}
        <div
          className="relative w-full h-full rounded-[9999px]"
          style={{
            padding: '5px',
            background: 'linear-gradient(180deg, #090705 0%, #040302 100%)',
            boxShadow:
              '0 1px 0 rgba(255, 224, 186, 0.06), inset 0 9px 15px rgba(0, 0, 0, 0.92), inset 0 -3px 6px rgba(0, 0, 0, 0.78)',
          }}
        >
          {/* Satin Dark Walnut / Ebony Racetrack Molding */}
          <div
            className="relative w-full h-full rounded-[9999px]"
            style={{
              padding: 'clamp(14px, 2.2vw, 28px)',
              backgroundColor: '#2c1c12',
              backgroundImage: textures?.walnutAlbedoUrl
                ? `linear-gradient(180deg, rgba(255, 218, 174, 0.14) 0%, rgba(255, 214, 164, 0.03) 24%, rgba(0, 0, 0, 0.08) 66%, rgba(0, 0, 0, 0.48) 100%), url("${textures.walnutAlbedoUrl}")`
                : 'linear-gradient(180deg, #473022 0%, #2a1a11 52%, #180f0a 100%)',
              backgroundSize: textures?.walnutAlbedoUrl ? '100% 100%, 380px 190px' : '100% 100%',
              boxShadow:
                'inset 0 10px 16px rgba(0, 0, 0, 0.65), inset 0 2px 2px rgba(255, 224, 182, 0.19), inset 0 -3px 5px rgba(0, 0, 0, 0.72)',
            }}
          >
            {/* Satin walnut roughness streaks */}
            {textures?.walnutRoughnessUrl && (
              <div
                className="pointer-events-none absolute inset-0 rounded-[9999px]"
                style={{
                  backgroundImage: `url("${textures.walnutRoughnessUrl}")`,
                  backgroundSize: '380px 190px',
                  opacity: 0.92,
                }}
                aria-hidden="true"
              />
            )}

            {/* Inner hardwood bevel catchlight */}
            <div
              className="pointer-events-none absolute rounded-[9999px]"
              style={{
                inset: 'calc(clamp(14px, 2.2vw, 28px) - 1.5px)',
                boxShadow:
                  '0 -1px 0 rgba(255, 222, 182, 0.2), 0 1px 0 rgba(0, 0, 0, 0.88)',
              }}
              aria-hidden="true"
            />

            {/* Sunken Wool Baize Playing Surface with deep recessed perimeter AO */}
            <div
              onDoubleClick={onFeltDoubleClick}
              className="relative w-full h-full rounded-[9999px] overflow-hidden"
              style={{
                backgroundColor: feltEdge,
                backgroundImage: `radial-gradient(ellipse 68% 64% at 50% 42%, ${feltCenter} 0%, ${feltEdge} 72%, #06140e 100%)`,
                boxShadow:
                  'inset 0 34px 48px rgba(0, 0, 0, 0.86), inset 0 14px 22px rgba(0, 0, 0, 0.90), inset 0 3px 6px rgba(0, 0, 0, 0.96), inset 0 -22px 34px rgba(0, 0, 0, 0.78), inset 0 -6px 12px rgba(0, 0, 0, 0.88), inset 24px 0 36px rgba(0, 0, 0, 0.62), inset -24px 0 36px rgba(0, 0, 0, 0.62)',
              }}
            >
              {/* Baize Albedo */}
              {textures?.feltAlbedoUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage: `url("${textures.feltAlbedoUrl}")`,
                    backgroundSize: '180px 180px',
                    opacity: 0.95,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Baize Bump */}
              {textures?.feltBumpUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage: `url("${textures.feltBumpUrl}")`,
                    backgroundSize: '165px 165px',
                    opacity: 0.9,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Baize Roughness / brushed wear */}
              {textures?.feltRoughnessUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage: `url("${textures.feltRoughnessUrl}")`,
                    backgroundSize: '420px 420px',
                    opacity: 0.92,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Mild center brushed wear */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 48% 42% at 50% 48%, rgba(212, 224, 198, 0.055) 0%, rgba(16, 26, 20, 0) 64%)',
                }}
                aria-hidden="true"
              />

              {/* Warm overhead zenith lamp centered on the felt */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 58% 54% at 50% 42%, rgba(255, 224, 174, 0.14) 0%, rgba(220, 186, 134, 0.03) 40%, rgba(8, 12, 10, 0.24) 72%, rgba(3, 6, 5, 0.56) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Dynamic subtle spotlight following active focus */}
              <div
                className="focus-spotlight pointer-events-none absolute inset-0"
                style={{
                  transform: spotlightTransform,
                  background:
                    focusTarget === 'pot' || focusTarget === 'showdown'
                      ? 'radial-gradient(ellipse 38% 34% at 50% 48%, rgba(255,216,158,0.095), transparent 72%)'
                      : 'radial-gradient(ellipse 40% 34% at 50% 48%, rgba(255,226,182,0.055), transparent 72%)',
                }}
                aria-hidden="true"
              />

              {/* Subtle worn silkscreen betting track */}
              <div
                className="pointer-events-none absolute rounded-[9999px]"
                style={{
                  inset: 'clamp(16px, 2.2vw, 28px)',
                  border: '1px solid rgba(226, 218, 196, 0.11)',
                  boxShadow: 'inset 0 0 0 3px rgba(0, 0, 0, 0.06)',
                }}
                aria-hidden="true"
              />

              {/* Subtle "LONDRES" silkscreen watermark — centered in open gap between community cards and player front bet */}
              <div className="pointer-events-none absolute inset-x-0 top-[61%] flex justify-center select-none">
                <div className="text-center">
                  <div
                    className="font-display font-extrabold uppercase leading-none"
                    style={{
                      fontSize: 'clamp(24px, 3.8vw, 52px)',
                      letterSpacing: '0.26em',
                      color: 'rgba(226, 218, 196, 0.085)',
                      textShadow: '0 1px 0 rgba(0, 0, 0, 0.25)',
                    }}
                  >
                    {city}
                  </div>
                  <div className="w-20 sm:w-28 h-[1px] bg-[#e2dac4]/[0.08] mx-auto my-1" />
                  <div
                    className="font-mono uppercase"
                    style={{
                      fontSize: 'clamp(7.5px, 0.68vw, 9.5px)',
                      letterSpacing: '0.42em',
                      color: 'rgba(226, 218, 196, 0.075)',
                    }}
                  >
                    Heads-Up · Hold&apos;em
                  </div>
                </div>
              </div>

              {/* Translucent baize fiber veil crossing naturally over the worn ink */}
              {textures?.feltAlbedoUrl && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage: `url("${textures.feltAlbedoUrl}")`,
                    backgroundSize: '180px 180px',
                    opacity: 0.26,
                  }}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
