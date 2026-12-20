import { PAINTED_VFX_SRC, type PaintedVfxId } from '../combatVfx';

export interface SignatureSkillVfxProps {
  painted: PaintedVfxId;
  side: 'left' | 'right';
  skillName: string;
}

export function SignatureSkillVfx({ painted, side, skillName }: SignatureSkillVfxProps) {
  return (
    <div
      className={`sig-vfx painted-${painted} from-${side}`}
      data-vfx={painted}
      data-skill-vfx={skillName}
      aria-hidden="true"
    >
      <img className="vfx-sprite" src={PAINTED_VFX_SRC[painted]} alt="" />
      <i className="vfx-flash" />
      <i className="vfx-shockwave" />
    </div>
  );
}
