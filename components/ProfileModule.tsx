import {
  deriveNpcAvatar,
  estimateNpcFertility,
  estimateNpcStrictness,
  getCountryCode,
  getCountryFlag,
  getMaritalStatus,
  getNpcProfileCategory,
  getNpcRoleSubtitle,
} from '../game/profileSystem';
import { getRelationshipBarTone } from '../game/relationshipSystem';
import { PET_CATALOG } from '../game/data';
import { calcNetWorth } from '../game/engine';
import { talentBadgeEmoji } from '../game/extras';
import { CharacterState, NPC, Pet } from '../game/types';
import { formatMoney, npcAgeOf } from '../game/utils';
import { AvatarSvg } from './AvatarSvg';
import { SheetRow, SheetSection } from './SheetShell';
import { StatBar } from './StatBar';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function MetaCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-2.5 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--bb-soft)]">
        {label}
      </div>
      <div className="mt-0.5 truncate text-xs font-semibold text-[var(--bb-ink)]">
        {value}
      </div>
    </div>
  );
}

interface PlayerProfileViewProps {
  s: CharacterState;
  onEditAvatar: () => void;
  onEditStats: () => void;
  onOpenAssets: () => void;
  onOpenHeirlooms: () => void;
}

export function PlayerProfileView({
  s,
  onEditAvatar,
  onEditStats,
  onOpenAssets,
  onOpenHeirlooms,
}: PlayerProfileViewProps) {
  const netWorth = calcNetWorth(s);
  const heirlooms = s.heirlooms ?? [];
  const talentEmoji = talentBadgeEmoji(s.specialTalent);
  const countryFlag = getCountryFlag(s.country);
  const countryCode = getCountryCode(s.country);
  const genderLabel = s.gender === 'F' ? 'Female' : 'Male';
  const birthGenderLabel = (s.birthGender ?? s.gender) === 'F' ? 'Female' : 'Male';
  const sexualityLabel = s.sexuality ?? 'Straight';
  const maritalLabel = getMaritalStatus(s);
  const roleSubtitle =
    s.jailYears > 0
      ? `Inmate (${s.jailYears}y left)`
      : s.work?.title
        ? s.work.title
        : s.activeFilm
          ? `Actor · ${s.activeFilm.title}`
          : s.education
            ? `Student (${s.education.stage})`
            : s.retired
              ? 'Retired'
              : s.age < 5
                ? 'Child'
                : 'Unemployed';

  const healthSummary = (() => {
    const parts: string[] = [];
    if (s.illnesses.length > 0) parts.push(s.illnesses.map((i) => i.name).join(', '));
    else parts.push('Healthy');
    if (s.formerlySuffered && s.formerlySuffered.length > 0) {
      parts.push(s.formerlySuffered.map((n) => `Formerly suffered ${n}`).join(' · '));
    }
    if (s.infertile) parts.push('Infertile');
    return parts.join(' | ');
  })();

  return (
    <div>
      {/* A. Profile Header */}
      <div className="flex items-center gap-3.5 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-4">
        <button
          type="button"
          onClick={onEditAvatar}
          className="h-20 w-20 shrink-0 rounded-full transition-transform active:scale-95"
          title="Tap to customize appearance"
        >
          <AvatarSvg avatar={s.avatar} age={s.age} className="h-full w-full" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-base leading-none" title={s.country}>
              {countryFlag}
            </span>
            <span className="rounded bg-[var(--bb-surface-alt)] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[var(--bb-soft)]">
              {countryCode}
            </span>
            {talentEmoji && (
              <span title={`Special Talent: ${s.specialTalent}`} className="text-sm">
                {talentEmoji}
              </span>
            )}
            {s.fame >= 40 && (
              <span title="Famous" className="text-sm">
                ⭐
              </span>
            )}
          </div>
          <h3 className="font-display mt-0.5 truncate text-lg font-extrabold text-[#005aa8] dark:text-sky-300">
            {s.name}
          </h3>
          <div className="truncate text-xs font-medium text-[var(--bb-soft)]">
            {roleSubtitle} · Gen {s.generation}
          </div>
        </div>

        {s.godMode && (
          <button
            type="button"
            onClick={onEditStats}
            className="shrink-0 rounded-lg border border-[#005aa8]/30 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-[#005aa8] transition-colors hover:bg-sky-100 dark:border-sky-400/30 dark:bg-sky-900/30 dark:text-sky-300"
          >
            Edit
          </button>
        )}
      </div>

      {/* B. Key-Value Metadata Grid */}
      <SheetSection title="Biography" />
      <div className="grid grid-cols-2 gap-2 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-3">
        <MetaCell label="Gender" value={genderLabel} />
        <MetaCell label="Birth Gender" value={birthGenderLabel} />
        <MetaCell label="Age & Zodiac" value={`${s.age} · ${s.zodiac}`} />
        <MetaCell label="Sexuality" value={sexualityLabel} />
        <MetaCell label="Marital Status" value={maritalLabel} />
        <MetaCell label="Birthday" value={`${MONTHS[s.birthMonth]} ${s.birthDay}`} />
        <MetaCell label="Location" value={`${s.city}, ${countryCode}`} />
        <MetaCell label="Net Worth" value={formatMoney(netWorth)} />
      </div>

      {/* C. Dynamic Stat Bars */}
      <SheetSection title="Vitals & Attributes" />
      <div className="space-y-2.5 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-3.5">
        <StatBar label="😃 Happiness" value={s.happiness} />
        <StatBar label="❤️ Health" value={s.health} />
        <StatBar label="🧠 Smarts" value={s.smarts} />
        <StatBar label="🌤️ Looks" value={s.looks} />
        <StatBar label="☯️ Karma" value={s.karma} />
        <StatBar label="🎭 Talent" value={s.talent} />
        {s.fame > 0 && <StatBar label="⭐ Fame" value={s.fame} />}
        {s.willpower != null && <StatBar label="🛡️ Willpower" value={s.willpower} />}
        {s.education && <StatBar label="📚 Grades" value={s.grades} />}
      </div>

      {/* D. Snapshot & Details */}
      <SheetSection title="Snapshot" />
      <SheetRow
        icon="💵"
        title="Bank Balance"
        subtitle={`Net Worth: ${formatMoney(netWorth)}`}
        rightText={formatMoney(s.cash)}
        onClick={onOpenAssets}
      />
      <SheetRow
        icon="🏺"
        title="Family Heirlooms"
        subtitle={`${heirlooms.length} collected`}
        onClick={onOpenHeirlooms}
      />
      <SheetRow
        icon={talentEmoji ?? '✨'}
        title="Special Talent"
        subtitle={s.specialTalent && s.specialTalent !== 'None' ? s.specialTalent : 'None'}
      />
      <SheetRow
        icon="🎓"
        title="Education"
        subtitle={
          s.degrees.length > 0
            ? s.degrees.join(', ')
            : s.droppedOut
              ? 'Dropped out'
              : s.education
                ? `Enrolled (${s.education.stage})`
                : 'None yet'
        }
      />
      <SheetRow
        icon={s.illnesses.length > 0 ? '🤒' : (s.formerlySuffered?.length ?? 0) > 0 ? '🕊️' : '✅'}
        title="Health Conditions"
        subtitle={healthSummary}
      />
      <SheetRow
        icon="⚖️"
        title="Criminal Record"
        subtitle={
          s.jailYears > 0
            ? `In prison (${s.jailYears}y left)`
            : s.criminalRecord > 0
              ? `${s.criminalRecord} offense(s)`
              : 'Clean'
        }
      />
    </div>
  );
}

interface NpcProfileHeaderCardProps {
  s: CharacterState;
  npc: NPC;
  onOpenFullProfile?: () => void;
  onEditNpc?: () => void;
}

export function NpcProfileHeaderCard({
  s,
  npc,
  onOpenFullProfile,
  onEditNpc,
}: NpcProfileHeaderCardProps) {
  const age = npcAgeOf(npc, s.age);
  const category = getNpcProfileCategory(npc);
  const subtitle = getNpcRoleSubtitle(npc);
  const avatar = deriveNpcAvatar(npc);
  const showStrictness = category === 'School Faculty' || category === 'Supervisors';
  const showFertility = category === 'Love Interests' && age >= 18;
  const showDiscipline = npc.role === 'Child';

  return (
    <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 rounded-full">
          <AvatarSvg avatar={avatar} age={age} className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-[var(--bb-surface-alt)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--bb-soft)]">
              {category}
            </span>
          </div>
          <h3 className="font-display mt-0.5 truncate text-lg font-extrabold text-[var(--bb-ink)]">
            {npc.name}
          </h3>
          <p className="truncate text-xs text-[var(--bb-soft)]">
            {subtitle} · {npc.gender === 'F' ? 'Female' : 'Male'} · Age {age}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          {onOpenFullProfile && (
            <button
              type="button"
              onClick={onOpenFullProfile}
              className="rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-2.5 py-1 text-[11px] font-bold text-[#005aa8] dark:text-sky-300"
            >
              Profile
            </button>
          )}
          {s.godMode && onEditNpc && (
            <button
              type="button"
              onClick={onEditNpc}
              className="rounded-lg border border-[#005aa8]/30 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#005aa8] dark:border-sky-400/30 dark:bg-sky-900/30 dark:text-sky-300"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <StatBar
          label="Relationship"
          value={npc.rel}
          compact
          toneOverride={getRelationshipBarTone(npc.rel)}
        />
        {showStrictness && (
          <StatBar label="Strictness" value={estimateNpcStrictness(npc)} compact />
        )}
        {showFertility && (
          <StatBar label="Fertility" value={estimateNpcFertility(npc, age)} compact />
        )}
        {showDiscipline && (
          <StatBar label="Discipline" value={npc.discipline ?? 50} compact />
        )}
      </div>
    </div>
  );
}

export function PetProfileHeaderCard({ s, pet }: { s: CharacterState; pet: Pet }) {
  const icon = pet.kind === 'Exotic' ? '🦝' : PET_CATALOG.find((x) => x.kind === pet.kind)?.icon ?? '🐾';
  const rel = pet.rel ?? 75;
  const craziness = pet.craziness ?? (pet.kind === 'Exotic' ? 72 : pet.kind === 'Cat' ? 52 : pet.kind === 'Dog' ? 38 : pet.kind === 'Horse' ? 36 : 30);
  const ownershipLabel = pet.ownership ?? 'Personal';
  const genderLabel = pet.gender ? (pet.gender === 'F' ? 'Female' : 'Male') : 'Unknown';
  const speciesLabel = pet.breed ? `${pet.kind} (${pet.breed})` : pet.kind;
  return (
    <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--bb-surface-alt)] text-3xl">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-[var(--bb-surface-alt)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--bb-soft)]">
              {ownershipLabel} Pet
            </span>
            {pet.isExotic && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                Exotic
              </span>
            )}
          </div>
          <h3 className="font-display mt-0.5 truncate text-lg font-extrabold">{pet.name}</h3>
          <p className="text-xs text-[var(--bb-soft)]">
            {speciesLabel} · {genderLabel} · Age {pet.age} · Owned {Math.max(0, s.age - pet.sinceAge)} yrs
          </p>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <MetaCell label="Species / Breed" value={speciesLabel} />
        <MetaCell label="Gender" value={genderLabel} />
        <MetaCell label="Ownership" value={ownershipLabel} />
        <MetaCell label="Conditions" value={pet.illness ? `🤒 ${pet.illness}` : 'Healthy'} />
      </div>

      <div className="space-y-2">
        <StatBar label="Relationship" value={rel} toneOverride={getRelationshipBarTone(rel)} />
        <StatBar label="Health" value={pet.health} toneOverride={getRelationshipBarTone(pet.health)} />
        <StatBar label="Happiness" value={pet.happiness} toneOverride={getRelationshipBarTone(pet.happiness)} />
        <StatBar label="Craziness" value={craziness} toneOverride={getRelationshipBarTone(craziness)} />
        <StatBar label="Smartness" value={pet.smartness} toneOverride={getRelationshipBarTone(pet.smartness)} />
      </div>
    </div>
  );
}
