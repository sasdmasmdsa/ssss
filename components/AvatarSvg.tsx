import { AVATAR_OPTIONS } from '../game/data';
import { AvatarConfig } from '../game/types';

interface AvatarSvgProps {
  avatar: AvatarConfig;
  age: number;
  className?: string;
}

export function AvatarSvg({ avatar, age, className = 'h-12 w-12' }: AvatarSvgProps) {
  const skin = AVATAR_OPTIONS.skin[avatar.skin % AVATAR_OPTIONS.skin.length];
  const hair = AVATAR_OPTIONS.hair[avatar.hair % AVATAR_OPTIONS.hair.length];
  const baseColour = AVATAR_OPTIONS.colour[avatar.colour % AVATAR_OPTIONS.colour.length];
  const hairColour = age > 62 ? '#b8bcc6' : age > 50 && avatar.colour !== 4 ? '#7f787d' : baseColour;
  const eyes = AVATAR_OPTIONS.eyes[avatar.eyes % AVATAR_OPTIONS.eyes.length];
  const mouth = AVATAR_OPTIONS.mouth[avatar.mouth % AVATAR_OPTIONS.mouth.length];
  const extra = AVATAR_OPTIONS.extra[avatar.extra % AVATAR_OPTIONS.extra.length];
  const isBaby = age < 3;
  const isChild = age < 13;
  const isElder = age >= 65;

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {hair === 'Long' && !isBaby && (
        <path d="M18 50Q15 8 50 10Q85 8 82 50L86 88H14Z" fill={hairColour} />
      )}
      <circle cx="50" cy="52" r={isBaby ? 33 : 31} fill={skin} />

      {/* Ears */}
      <circle cx="19" cy="52" r="5" fill={skin} />
      <circle cx="81" cy="52" r="5" fill={skin} />

      {/* Hair */}
      {isBaby && (
        <path d="M44 20Q50 8 58 21Q52 17 44 20Z" fill={hairColour} />
      )}
      {!isBaby && (hair === 'Short' || hair === 'Long') && (
        <path d="M19 48Q18 17 50 18Q82 17 81 48Q68 30 50 32Q30 30 19 48Z" fill={hairColour} />
      )}
      {!isBaby && hair === 'Spiky' && (
        <path d="M19 45L22 20L34 27L40 8L52 23L66 9L68 27L82 21L81 45Q50 24 19 45Z" fill={hairColour} />
      )}
      {!isBaby && hair === 'Curly' && (
        <g fill={hairColour}>
          {[
            [24, 38],
            [31, 26],
            [44, 20],
            [58, 20],
            [70, 26],
            [77, 38],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="11" />
          ))}
        </g>
      )}

      {/* Subtle rosy cheeks for kids */}
      {isChild && (
        <g fill="#f08080" opacity="0.28">
          <circle cx="31" cy="60" r="5" />
          <circle cx="69" cy="60" r="5" />
        </g>
      )}

      {/* Eyes */}
      <g fill={eyes}>
        <circle cx="39" cy="52" r={isBaby ? 4.8 : 4} />
        <circle cx="61" cy="52" r={isBaby ? 4.8 : 4} />
      </g>
      <g fill="#ffffff" opacity="0.85">
        <circle cx="37.5" cy="50.5" r="1.4" />
        <circle cx="59.5" cy="50.5" r="1.4" />
      </g>

      {/* Wrinkles for older characters */}
      {isElder && (
        <g stroke="#5a3b2c" strokeWidth="1.5" opacity="0.35" fill="none" strokeLinecap="round">
          <path d="M35 37Q50 35 65 37" />
          <path d="M38 42Q50 40 62 42" />
          <path d="M27 56L24 58" />
          <path d="M73 56L76 58" />
        </g>
      )}

      {/* Beard for adults */}
      {extra === 'Beard' && age >= 18 && (
        <path d="M22 60Q28 90 50 88Q72 90 78 60Q50 76 22 60Z" fill={hairColour} />
      )}

      {/* Mouth */}
      {mouth === 'Grin' ? (
        <path d="M38 65Q50 80 62 65Z" fill="#ffffff" stroke="#6b2b2b" strokeWidth="1.5" />
      ) : mouth === 'Smile' ? (
        <path d="M40 68Q50 76 60 68" stroke="#6b2b2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M41 70H59" stroke="#6b2b2b" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}

      {/* Glasses / Shades */}
      {(extra === 'Glasses' || extra === 'Shades') && !isBaby && (
        <g stroke="#1e1b24" strokeWidth="2.5" fill={extra === 'Shades' ? '#1e1b24' : 'rgba(255,255,255,0.18)'}>
          <circle cx="39" cy="52" r="9.5" />
          <circle cx="61" cy="52" r="9.5" />
          <path d="M48.5 52h3" />
        </g>
      )}

      {/* Earring */}
      {extra === 'Earring' && !isBaby && (
        <circle cx="19" cy="58" r="3" fill="#ffc233" stroke="#9e6d00" strokeWidth="1" />
      )}
    </svg>
  );
}
