import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Button } from '../../ui/Button';
import { Cell } from '../../ui/Cell';
import { Text } from '../../ui/Fonts';
import { List, ListContainer } from '../../ui/List';
import { FlowPage } from '../FlowPage';
import { AlertCard, Metric, SelectControl, ToggleControl } from './playground';
import {
	alertMotionProfiles,
	alertMotionHoldMs,
	alertExitLeadMs,
	getAlertMotionProfile,
	getAlertMotionDuration,
	getAlertMotionEnterCurve,
	getAlertMotionSpec,
	formatFlutterCurve,
	type AlertMotionId,
	type AlertMotionProfile,
} from '../../animate/alert-motion';
import '../../animate/alert-transitions.scss';

type Playback = 'enter' | 'exit' | 'cycle';
type Phase = 'enter' | 'hold' | 'exit';

type MotionPreviewProps = {
	profile: AlertMotionProfile;
	playback: Playback;
	halfSpeed: boolean;
	reducedMotion: boolean;
	onClose: () => void;
};

/** Same DS AlertCard and overlay position as Playground, with demo-only playback. */
function MotionPreview({ profile, playback, halfSpeed, reducedMotion, onClose }: MotionPreviewProps) {
	const [phase, setPhase] = useState<Phase>(playback === 'exit' ? 'hold' : 'enter');
	const dialogRef = useRef<HTMLDivElement>(null);
	const enterMs = getAlertMotionDuration(profile, 'enter', halfSpeed, reducedMotion);
	const exitMs = getAlertMotionDuration(profile, 'exit', halfSpeed, reducedMotion);

	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		dialogRef.current?.querySelector<HTMLElement>('.alert-card__title')?.focus({ preventScroll: true });
		return () => previous?.focus({ preventScroll: true });
	}, []);

	useEffect(() => {
		// Entrance/exit advance after animationend. This timeout is a fallback
		// for browsers that suppress animations or interrupt animation events.
		let timer: number | undefined;
		if (phase === 'enter') timer = window.setTimeout(() => setPhase('hold'), enterMs + 50);
		else if (phase === 'exit') timer = window.setTimeout(onClose, exitMs + 50);
		else if (playback !== 'enter') {
			timer = window.setTimeout(() => setPhase('exit'), playback === 'cycle' ? alertMotionHoldMs : alertExitLeadMs);
		}
		return () => window.clearTimeout(timer);
	}, [phase, playback, enterMs, exitMs, onClose]);

	const close = () => {
		if (phase === 'hold') setPhase('exit');
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
			return;
		}
		if (event.key !== 'Tab') return;
		const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
		if (!buttons.length || phase === 'exit') {
			event.preventDefault();
			return;
		}
		const first = buttons[0];
		const last = buttons[buttons.length - 1];
		const active = document.activeElement;
		if (!active || !buttons.includes(active as HTMLButtonElement) || (event.shiftKey && active === first) || (!event.shiftKey && active === last)) {
			event.preventDefault();
			(event.shiftKey ? last : first).focus();
		}
	};

	const enterName = reducedMotion ? 'aiui-alert-fade-in' : profile.enterAnimation;
	const exitName = reducedMotion ? 'aiui-alert-fade-out' : profile.exitAnimation;
	const motionStyle = {
		'--alert-motion-enter-ms': `${enterMs}ms`,
		'--alert-motion-exit-ms': `${exitMs}ms`,
		'--alert-motion-enter-name': enterName,
		'--alert-motion-exit-name': exitName,
		'--alert-motion-enter-curve': reducedMotion ? 'linear' : profile.enterCurve,
		'--alert-motion-exit-curve': reducedMotion ? 'linear' : profile.exitCurve,
	} as CSSProperties;

	return (
		<div
			className="alert-live"
			data-alert-motion={profile.id}
			data-motion-phase={phase}
			style={motionStyle}
			onKeyDown={handleKeyDown}
		>
			<div className="alert-live__scrim" aria-hidden="true" />
			<div
				ref={dialogRef}
				className="alert-live__dialog"
				role="alertdialog"
				aria-modal="true"
				aria-label="Удалить копию «Телефон»?"
				onAnimationEnd={(event) => {
					if (event.target !== event.currentTarget) return;
					if (phase === 'enter' && event.animationName === enterName) setPhase('hold');
					else if (phase === 'exit' && event.animationName === exitName) onClose();
				}}
			>
				<AlertCard
					variant="destructive"
					state="idle"
					actionCount="2"
					showDescription
					showAttachments={false}
					showHelp={false}
					interactive
					onAction={close}
					onDismiss={close}
				/>
			</div>
		</div>
	);
}

export default function AlertAnimationsPage() {
	const [motionId, setMotionId] = useState<AlertMotionId>('scale');
	const [halfSpeed, setHalfSpeed] = useState(false);
	const [playback, setPlayback] = useState<{ mode: Playback; reduced: boolean } | null>(null);
	const [copied, setCopied] = useState(false);
	const profile = getAlertMotionProfile(motionId);
	const dismiss = useCallback(() => setPlayback(null), []);

	const launch = (mode: Playback) => {
		setPlayback({ mode, reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
	};

	const copySpec = async () => {
		const spec = getAlertMotionSpec(profile);
		try {
			await navigator.clipboard.writeText(spec);
			setCopied(true);
		} catch {
			const field = document.createElement('textarea');
			field.value = spec;
			field.style.position = 'fixed';
			field.style.opacity = '0';
			document.body.append(field);
			field.select();
			const success = document.execCommand('copy');
			field.remove();
			setCopied(success);
		}
	};

	return (
		<FlowPage
			title="Анимации"
			overlayClassName="alert-app__overlay"
			overlay={playback ? (
				<MotionPreview
					profile={profile}
					playback={playback.mode}
					halfSpeed={halfSpeed}
					reducedMotion={playback.reduced}
					onClose={dismiss}
				/>
			) : undefined}
		>
			<ListContainer>
				<List title="Вариант">
					<SelectControl
						label="Анимация"
						description="Модальный Alert"
						value={motionId}
						options={alertMotionProfiles.map((item) => ({ value: item.id, label: item.label }))}
						onChange={(id: AlertMotionId) => { setMotionId(id); setCopied(false); }}
					/>
					<Cell title={<Text variant="regular-14" color="secondary">{profile.description}</Text>} />
					<ToggleControl
						label="Замедленное воспроизведение"
						description={halfSpeed ? `0,5× · ${profile.enterMs * 2} / ${profile.exitMs * 2} ms` : '1× · обычная скорость'}
						checked={halfSpeed}
						onChange={setHalfSpeed}
					/>
				</List>
				<List title="Воспроизведение">
					<Button size={52} onClick={() => launch('cycle')}>Весь цикл</Button>
					<Button size={44} variant="primary" onClick={() => launch('enter')}>Появление</Button>
					<Button size={44} variant="primary" onClick={() => launch('exit')}>Исчезновение</Button>
					<Cell title={<Text variant="regular-12" color="secondary">Появление — закройте алерт кнопкой или Esc. Весь цикл и исчезновение воспроизводятся автоматически только в этой демо-сцене.</Text>} />
				</List>
				<List title="Параметры">
					<div className="alert-app__metrics">
						<Metric value={`${profile.enterMs} ms`} label="Появление" />
						<Metric value={`${profile.exitMs} ms`} label="Исчезновение" />
					</div>
					<Cell title={<Text variant="medium-16">Появление</Text>} subtitle={<Text variant="regular-14" color="secondary">Opacity 0 → 1 · {profile.enterTransform}</Text>} />
					<Cell title={<Text family="mono" variant="regular-12" color="secondary">{getAlertMotionEnterCurve(profile)}</Text>} />
					<Cell title={<Text variant="medium-16">Исчезновение</Text>} subtitle={<Text variant="regular-14" color="secondary">Opacity 1 → 0 · {profile.exitTransform}</Text>} />
					<Cell title={<Text family="mono" variant="regular-12" color="secondary">{formatFlutterCurve(profile.exitCurve)}</Text>} />
					<Cell title={<Text variant="medium-16">Scrim</Text>} subtitle={<Text variant="regular-14" color="secondary">Opacity 0 ↔ 1 на токене overlay-dark · Linear · без задержки</Text>} />
					<Button size={44} variant="secondary" onClick={() => void copySpec()}>{copied ? 'Скопировано' : 'Копировать параметры'}</Button>
				</List>
			</ListContainer>
		</FlowPage>
	);
}
