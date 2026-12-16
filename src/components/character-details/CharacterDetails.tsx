import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { MessageMoreIcon } from '@/assets/icons';
import airIcon from '@/assets/mini/air.png';
import { type ICharacter, type IScenario, STAGE_TO_INDEX } from '@/common/types';
import { cn } from '@/common/utils';
import { openGirlfriendChat } from '@/common/utils/scenario-chat';
import { Card } from '@/components/card';
import { INTIMACY_SEGMENTS, IntimacyScale } from '@/components/intimacy-scale';
import { PremiumBadge } from '@/components/premium-badge';
import { Typography } from '@/components/text';

import s from './CharacterDetails.module.scss';

type ScenarioLockState =
  | {
      kind: 'prerequisite';
      text: string;
    }
  | {
      kind: 'timer';
      text: string;
    }
  | null;

type CreateScenarioCard = {
  imageUrl: string;
  title: string;
  description: string;
  priceAir?: number;
  onClick: () => void;
};

type CharacterDetailsProps = {
  character: ICharacter;
  heroImageUrl: string;
  description?: string;
  getScenarioImageUrl: (scenario: IScenario) => string | undefined;
  createScenarioCard?: CreateScenarioCard;
  scenarioComparator?: (a: IScenario, b: IScenario) => number;
  className?: string;
};

function getScenarioLockState(
  scenario: IScenario,
  scenarioNameById: Map<string, string>,
  now: number,
  t: (key: string, options?: Record<string, unknown>) => string,
): ScenarioLockState {
  if (scenario.level <= 1) {
    return null;
  }

  const timeUntilOpen = scenario.scenarioProgress
    ? formatTimeUntilOpen(scenario.scenarioProgress.opensAt, now)
    : null;

  if (timeUntilOpen) {
    return {
      kind: 'timer',
      text: t('scenario.opensIn', { time: timeUntilOpen }),
    };
  }

  if (!scenario.scenarioProgress) {
    const prerequisiteName = scenario.opensAfterId
      ? scenarioNameById.get(scenario.opensAfterId)
      : null;

    return {
      kind: 'prerequisite',
      text: prerequisiteName
        ? t('scenario.finishScenario', { name: prerequisiteName })
        : t('scenario.finishPrevious'),
    };
  }

  return null;
}

function formatTimeUntilOpen(opensAt: string, now: number): string | null {
  const opensAtTimestamp = Date.parse(opensAt);

  if (Number.isNaN(opensAtTimestamp)) {
    return null;
  }

  const diffMs = opensAtTimestamp - now;

  if (diffMs <= 0) {
    return null;
  }

  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (totalDays >= 1) {
    const hours = totalHours % 24;

    return hours > 0 ? `${totalDays}d ${hours}h` : `${totalDays}d`;
  }

  if (totalHours >= 1) {
    const minutes = totalMinutes % 60;

    return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`;
  }

  return `${Math.max(totalMinutes, 1)}m`;
}

function LockIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7.75 10V8.25C7.75 5.9 9.65 4 12 4C14.35 4 16.25 5.9 16.25 8.25V10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect
        x="5"
        y="10"
        width="14"
        height="10"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 14.2V15.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 8.8 6c1.3 0 2.5.6 3.2 1.6A4 4 0 0 1 15.200 6a4.3 4.3 0 0 1 4.3 4.3c0 5.600-7.500 10.200-7.500 10.200Z" />
    </svg>
  );
}

export function CharacterDetails({
  character,
  heroImageUrl,
  description = character.description,
  getScenarioImageUrl,
  createScenarioCard,
  scenarioComparator,
  className,
}: CharacterDetailsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const now = Date.now();

  const relationshipsScale = useMemo(() => {
    const scenarios = character.scenarios ?? [];
    const totalSegments = INTIMACY_SEGMENTS * scenarios.length;

    if (!totalSegments) {
      return null;
    }

    const filledSegments = scenarios.reduce((sum, scenario) => {
      const maxStage = scenario.scenarioProgress?.maxStage;

      if (!maxStage) {
        return sum;
      }

      return sum + STAGE_TO_INDEX[maxStage] + 1;
    }, 0);

    return {
      totalSegments,
      filledSegments,
    };
  }, [character.scenarios]);

  const scenarioNameById = useMemo(
    () =>
      new Map((character.scenarios ?? []).map((scenario) => [scenario.id, scenario.name])),
    [character.scenarios],
  );

  const scenarioLockStateById = useMemo(
    () =>
      new Map(
        (character.scenarios ?? []).map((scenario) => [
          scenario.id,
          getScenarioLockState(scenario, scenarioNameById, now, t),
        ]),
      ),
    [character.scenarios, now, scenarioNameById, t],
  );

  const sortedScenarios = useMemo(() => {
    if (!character.scenarios?.length) return [];

    return [...character.scenarios].sort((a, b) => {
      const leftLockState = scenarioLockStateById.get(a.id) ?? null;
      const rightLockState = scenarioLockStateById.get(b.id) ?? null;
      const leftIsOpen = a.isActive && !leftLockState;
      const rightIsOpen = b.isActive && !rightLockState;

      if (leftIsOpen !== rightIsOpen) {
        return leftIsOpen ? -1 : 1;
      }

      if (scenarioComparator) {
        return scenarioComparator(a, b);
      }

      if (a.isActive !== b.isActive) {
        return a.isActive ? -1 : 1;
      }

      const leftCreatedAt = Date.parse(a.createdAt);
      const rightCreatedAt = Date.parse(b.createdAt);
      const leftTimestamp = Number.isNaN(leftCreatedAt) ? 0 : leftCreatedAt;
      const rightTimestamp = Number.isNaN(rightCreatedAt) ? 0 : rightCreatedAt;

      return rightTimestamp - leftTimestamp;
    });
  }, [character.scenarios, scenarioComparator, scenarioLockStateById]);

  const hasNewScenario = (character.scenarios ?? []).some(
    (scenario) => scenario.isNew && scenario.isActive,
  );

  const scenarioIntimacyIndexById = useMemo(
    () =>
      new Map(
        sortedScenarios.map((scenario) => [
          scenario.id,
          scenario.scenarioProgress?.maxStage
            ? STAGE_TO_INDEX[scenario.scenarioProgress.maxStage]
            : null,
        ]),
      ),
    [sortedScenarios],
  );

  const handleOpenScenarioDetails = (scenario: IScenario) => {
    navigate(`/scenarios/${scenario.id}`);
  };

  return (
    <div className={cn(s.page, [className])}>
      <section className={s.hero}>
        <img
          src={heroImageUrl}
          alt={character.name}
          className={s.heroImage}
          draggable={false}
        />
        <div className={s.heroContent}>
          <div className={s.titleRow}>
            <Typography
              as="span"
              variant="heading-lg"
              family="brand"
              weight={600}
              className={s.name}
            >
              {character.name}
            </Typography>
            {hasNewScenario ? (
              <span className={s.badge}>
                <Typography
                  as="span"
                  variant="body-sm"
                  family="brand"
                  weight={500}
                  className={s.badgeText}
                >
                  {t('girls.newScenario')}
                </Typography>
              </span>
            ) : null}
          </div>
          <Typography
            as="p"
            variant="body-md"
            family="system"
            weight={400}
            className={s.description}
          >
            {description}
          </Typography>
          {relationshipsScale ? (
            <div className={s.relationshipsBlock}>
              <Typography
                as="span"
                variant="body-sm"
                family="brand"
                weight={500}
                className={s.relationshipsLabel}
              >
                {t('scenario.intimacyLevel')}
              </Typography>
              <div className={s.relationshipsScale} aria-hidden>
                {Array.from(
                  { length: relationshipsScale.totalSegments },
                  (_, index) => (
                    <span
                      key={`relationship-${character.id}-${index}`}
                      className={cn(s.relationshipsSegment, [
                        index < relationshipsScale.filledSegments
                          ? s.relationshipsSegmentActive
                          : null,
                      ])}
                    />
                  ),
                )}
              </div>
            </div>
          ) : null}
        </div>
        <div className={s.container}>
          <section className={s.scenariosSection}>
            <div className={s.scenariosList}>
              {character.girlfriend ? (
                // The girlfriend mode: not one more scenario — no picture, a
                // card of its own kind above them. It opens her chat in the
                // bot.
                <button
                  type="button"
                  className={s.girlfriendCard}
                  onClick={() => openGirlfriendChat(character.id)}
                >
                  <span className={s.girlfriendIcon} aria-hidden>
                    <HeartIcon />
                  </span>
                  <span className={s.girlfriendTextBlock}>
                    <Typography
                      as="span"
                      variant="heading-lg"
                      family="brand"
                      weight={600}
                      className={s.girlfriendTitle}
                    >
                      {character.girlfriend.hasChat
                        ? t('girls.girlfriendContinueTitle')
                        : t('girls.girlfriendTitle')}
                    </Typography>
                    <Typography
                      as="span"
                      variant="body-md"
                      family="system"
                      weight={400}
                      className={s.girlfriendSubtitle}
                    >
                      {character.girlfriend.hasChat
                        ? t('girls.girlfriendContinueSubtitle', {
                            name: character.name,
                          })
                        : t('girls.girlfriendSubtitle')}
                    </Typography>
                  </span>
                  <span className={s.girlfriendButton}>
                    <MessageMoreIcon width={16} height={16} />
                    <Typography
                      as="span"
                      variant="body-sm"
                      family="brand"
                      weight={500}
                      color="black"
                      className={s.girlfriendButtonText}
                    >
                      {character.girlfriend.hasChat
                        ? t('girls.girlfriendContinue')
                        : t('girls.girlfriendStart')}
                    </Typography>
                  </span>
                </button>
              ) : null}
              {sortedScenarios.map((scenario) => {
                const lockState = scenarioLockStateById.get(scenario.id) ?? null;
                const intimacyIndex = scenarioIntimacyIndexById.get(scenario.id) ?? null;
                const shouldShowIntimacy = scenario.isActive && !lockState;

                return (
                  <Card
                    key={scenario.id}
                    className={cn(s.scenarioCard, [
                      scenario.isActive && !lockState ? s.scenarioCardInteractive : null,
                    ])}
                    variant="neutral"
                    backgroundImage={getScenarioImageUrl(scenario)}
                    onClick={
                      scenario.isActive && !lockState
                        ? () => handleOpenScenarioDetails(scenario)
                        : undefined
                    }
                  >
                    {scenario.isPremium ? (
                      <PremiumBadge className={s.premiumBadge} />
                    ) : null}
                    <div
                      className={cn(s.scenarioCardBody, [
                        lockState ? s.scenarioCardBodyLocked : null,
                      ])}
                    >
                      <div className={s.scenarioRow}>
                        <div className={s.scenarioTextBlock}>
                          <Typography
                            as="span"
                            variant="heading-lg"
                            family="brand"
                            weight={600}
                            className={s.scenarioName}
                          >
                            {scenario.name}
                          </Typography>
                          <Typography
                            as="span"
                            variant="body-md"
                            family="system"
                            weight={400}
                            className={s.scenarioDescription}
                          >
                            {scenario.shortDescription}
                          </Typography>
                          {shouldShowIntimacy ? (
                            <IntimacyScale
                              stageIndex={intimacyIndex}
                              className={s.intimacyScale}
                            />
                          ) : null}
                        </div>
                        {lockState ? null : scenario.isActive ? (
                          <button
                            type="button"
                            className={s.startChatButton}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleOpenScenarioDetails(scenario);
                            }}
                          >
                            <MessageMoreIcon width={20} height={20} />
                            <Typography
                              as="span"
                              variant="body-sm"
                              family="brand"
                              weight={500}
                              color="black"
                              className={s.startChatButtonText}
                            >
                              {t('scenario.open')}
                            </Typography>
                          </button>
                        ) : (
                          <span className={s.comingSoonBadge}>
                            <Typography
                              as="span"
                              variant="body-sm"
                              family="brand"
                              weight={500}
                              className={s.comingSoonBadgeText}
                            >
                              {t('girls.comingSoon')}
                            </Typography>
                          </span>
                        )}
                      </div>
                    </div>
                    {lockState ? (
                      <div
                        className={cn(s.scenarioLockOverlay, [
                          lockState.kind === 'timer' ? s.scenarioLockOverlayTimer : null,
                        ])}
                      >
                        {lockState.kind === 'prerequisite' ? (
                          <div className={s.scenarioLockTopText}>
                            <Typography
                              as="span"
                              variant="body-sm"
                              family="brand"
                              weight={500}
                              className={cn(s.scenarioLockText, [s.scenarioLockPrerequisiteTopText])}
                            >
                              {lockState.text}
                            </Typography>
                          </div>
                        ) : null}
                        <div className={s.scenarioLockBadge}>
                          <LockIcon />
                        </div>
                        {lockState.kind === 'timer' ? (
                          <div className={cn(s.scenarioLockStatusBadge, [s.scenarioLockStatusBadgeTimer])}>
                            <Typography
                              as="span"
                              variant="body-sm"
                              family="brand"
                              weight={500}
                              className={cn(s.scenarioLockText, [s.scenarioLockTimerText])}
                            >
                              {lockState.text}
                            </Typography>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </Card>
                );
              })}
              {createScenarioCard ? (
                <Card
                  className={s.scenarioCard}
                  variant="neutral"
                  backgroundImage={createScenarioCard.imageUrl}
                >
                  {typeof createScenarioCard.priceAir === 'number' ? (
                    <div className={s.airPriceBadge}>
                      <img
                        src={airIcon}
                        alt="air"
                        className={s.airPriceIcon}
                        draggable={false}
                      />
                      <Typography
                        as="span"
                        variant="body-sm"
                        family="brand"
                        weight={500}
                        className={s.airPriceText}
                      >
                        {createScenarioCard.priceAir} AIR
                      </Typography>
                    </div>
                  ) : null}
                  <div className={s.scenarioCardBody}>
                    <div className={s.scenarioRow}>
                      <div className={s.scenarioTextBlock}>
                        <Typography
                          as="span"
                          variant="heading-lg"
                          family="brand"
                          weight={600}
                          className={s.scenarioName}
                        >
                          {createScenarioCard.title}
                        </Typography>
                        <Typography
                          as="span"
                          variant="body-md"
                          family="system"
                          weight={400}
                          className={s.scenarioDescription}
                        >
                          {createScenarioCard.description}
                        </Typography>
                      </div>
                      <button
                        type="button"
                        className={s.createScenarioButton}
                        onClick={createScenarioCard.onClick}
                      >
                        <Typography
                          as="span"
                          variant="body-sm"
                          family="brand"
                          weight={500}
                          className={s.createScenarioButtonText}
                        >
                          {t('common.create')}
                        </Typography>
                      </button>
                    </div>
                  </div>
                </Card>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
