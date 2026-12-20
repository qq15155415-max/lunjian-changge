import type { VfxMotif } from '../combatVfx';

export interface SignatureSkillVfxProps {
  motif: VfxMotif;
  side: 'left' | 'right';
  skillName: string;
}

function Rays({ count, className }: { count: number; className: string }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ ['--i' as string]: String(i) }} />
      ))}
    </div>
  );
}

export function SignatureSkillVfx({ motif, side, skillName }: SignatureSkillVfxProps) {
  return (
    <div className={`sig-vfx motif-${motif} from-${side}`} data-vfx={motif} data-skill-vfx={skillName} aria-hidden="true">
      <svg className="sig-svg" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="goldInk" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff4c4" />
            <stop offset="0.5" stopColor="#f0c14b" />
            <stop offset="1" stopColor="#8a4b12" />
          </linearGradient>
          <radialGradient id="goldCore" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff8dc" stopOpacity="0.95" />
            <stop offset="1" stopColor="#f0c14b" stopOpacity="0" />
          </radialGradient>
        </defs>
        {motif === 'dragon_palm' && (
          <g className="vfx-dragon">
            <path d="M18 128 C70 40, 150 40, 196 96 C230 138, 268 118, 302 86" fill="none" stroke="url(#goldInk)" strokeWidth="10" strokeLinecap="round" />
            <path d="M28 142 C86 70, 156 78, 210 118" fill="none" stroke="#fff6d0" strokeWidth="3" opacity="0.8" />
            <circle cx="292" cy="84" r="10" fill="#ffe9a0" />
          </g>
        )}
        {motif === 'buddha_palm' && (
          <g className="vfx-palm">
            <ellipse cx="160" cy="78" rx="46" ry="58" fill="url(#goldInk)" opacity="0.88" />
            <rect x="146" y="118" width="28" height="36" rx="8" fill="#e8b84a" />
          </g>
        )}
        {motif === 'taiji_array' && (
          <g className="vfx-taiji">
            <circle cx="160" cy="168" r="54" fill="#1a120e" stroke="#f0c14b" strokeWidth="3" />
            <path d="M160 114 A54 54 0 0 1 160 222 A27 27 0 0 1 160 168 A27 27 0 0 0 160 114" fill="#f6ead2" />
            <circle cx="160" cy="141" r="7" fill="#1a120e" />
            <circle cx="160" cy="195" r="7" fill="#f6ead2" />
          </g>
        )}
        {motif === 'star_vortex' && (
          <g className="vfx-vortex">
            <circle cx="160" cy="110" r="46" fill="none" stroke="#7c5cff" strokeWidth="6" />
            <circle cx="160" cy="110" r="28" fill="none" stroke="#c4b5fd" strokeWidth="3" />
            <circle cx="160" cy="110" r="12" fill="#4c1d95" />
          </g>
        )}
        {motif === 'golden_bell' && (
          <g className="vfx-bell">
            <path d="M160 48 C196 48 214 86 214 118 L214 142 L106 142 L106 118 C106 86 124 48 160 48 Z" fill="url(#goldInk)" />
            <rect x="150" y="142" width="20" height="16" rx="4" fill="#f6d98a" />
          </g>
        )}
        {motif === 'bagua_reflect' && (
          <g className="vfx-bagua">
            <circle cx="160" cy="112" r="58" fill="none" stroke="#f0c14b" strokeWidth="3" />
            <circle cx="160" cy="112" r="34" fill="none" stroke="#efe2c6" strokeWidth="2" />
            <path d="M160 54 L160 170 M102 112 L218 112 M118 70 L202 154 M202 70 L118 154" stroke="#d6b885" strokeWidth="2" />
          </g>
        )}
      </svg>
      {motif === 'nine_swords' && <Rays count={9} className="vfx-rays nine" />}
      {motif === 'six_meridians' && <Rays count={6} className="vfx-rays six" />}
      {motif === 'needle_rain' && <Rays count={18} className="vfx-needles" />}
      {(motif === 'crimson_slash' || motif === 'crimson_phantom_thrust' || motif === 'blade_arc' || motif === 'hu_blade' || motif === 'flame_blade' || motif === 'wind_blade') && (
        <Rays count={motif === 'crimson_phantom_thrust' ? 3 : 4} className="vfx-crescents" />
      )}
      {(motif === 'ink_afterimage' || motif === 'snow_step' || motif === 'phantom_steps' || motif === 'wind_step') && (
        <Rays count={4} className="vfx-afterimages" />
      )}
      {(motif === 'bamboo_staff_ring' || motif === 'iron_shirt' || motif === 'guard_shell' || motif === 'marrow_wash') && (
        <div className="vfx-rings"><i /><i /><i /></div>
      )}
      {(motif === 'purple_aura' || motif === 'nine_yang' || motif === 'qi_pulse' || motif === 'frost_qi' || motif === 'lion_roar' || motif === 'sunflower_canon' || motif === 'ultimate_burst') && (
        <div className="vfx-aura"><i /><i /></div>
      )}
      {(motif === 'frost_plum_blossom' || motif === 'jade_sword' || motif === 'dual_sword' || motif === 'sword_arc') && (
        <Rays count={motif === 'dual_sword' ? 2 : 5} className="vfx-blossoms" />
      )}
      {(motif === 'iron_palm_burst' || motif === 'soul_palm' || motif === 'seven_wound' || motif === 'arhat_fist' || motif === 'poison_palm' || motif === 'yang_finger' || motif === 'qimen_glyph') && (
        <div className="vfx-shock"><i /><i /><i /></div>
      )}
      <div className="vfx-shockwave" />
    </div>
  );
}
