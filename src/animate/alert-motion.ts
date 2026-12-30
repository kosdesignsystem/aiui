// Shared profile values for the Alert motion comparison and developer handoff.
// Timing is in milliseconds, translation in dp (CSS px in the preview).
export type AlertMotionId = 'scale' | 'fade' | 'slide' | 'spring';

export const alertEnterCurve = 'cubic-bezier(0, 0, 0.2, 1)';
export const alertExitCurve = 'cubic-bezier(0.4, 0, 1, 1)';
export const alertSpringSettleCurve = 'cubic-bezier(0.4, 0, 0.2, 1)';
export const alertMotionHoldMs = 750;
export const alertExitLeadMs = 350;
export const alertReducedMotionMs = 100;

export interface AlertMotionProfile {
	id: AlertMotionId;
	label: string;
	description: string;
	enterMs: number;
	exitMs: number;
	enterTransform: string;
	exitTransform: string;
	enterCurve: string;
	exitCurve: string;
	enterAnimation: string;
	exitAnimation: string;
}

export const alertMotionProfiles: readonly AlertMotionProfile[] = [
	{
		id: 'scale',
		label: 'Масштаб',
		description: 'Рекомендуемый: мягкая смена слоя без лишнего движения.',
		enterMs: 220,
		exitMs: 150,
		enterTransform: 'Scale 0.96 → 1.00',
		exitTransform: 'Scale 1.00 → 0.96',
		enterCurve: alertEnterCurve,
		exitCurve: alertExitCurve,
		enterAnimation: 'aiui-alert-scale-in',
		exitAnimation: 'aiui-alert-scale-out',
	},
	{
		id: 'fade',
		label: 'Прозрачность',
		description: 'Минимальная анимация без смещения и масштаба.',
		enterMs: 160,
		exitMs: 120,
		enterTransform: 'Без Transform',
		exitTransform: 'Без Transform',
		enterCurve: alertEnterCurve,
		exitCurve: alertExitCurve,
		enterAnimation: 'aiui-alert-fade-in',
		exitAnimation: 'aiui-alert-fade-out',
	},
	{
		id: 'slide',
		label: 'Подъём',
		description: 'Небольшой сдвиг снизу вверх при появлении.',
		enterMs: 240,
		exitMs: 170,
		enterTransform: 'Translate Y +16 → 0 dp',
		exitTransform: 'Translate Y 0 → +12 dp',
		enterCurve: alertEnterCurve,
		exitCurve: alertExitCurve,
		enterAnimation: 'aiui-alert-slide-in',
		exitAnimation: 'aiui-alert-slide-out',
	},
	{
		id: 'spring',
		label: 'Пружина',
		description: 'Мягкий акцент с небольшим overshoot для некритичных подтверждений.',
		enterMs: 280,
		exitMs: 160,
		enterTransform: 'Scale 0.94 → 1.015 → 1.00',
		exitTransform: 'Scale 1.00 → 0.96',
		enterCurve: 'linear',
		exitCurve: alertExitCurve,
		enterAnimation: 'aiui-alert-spring-in',
		exitAnimation: 'aiui-alert-scale-out',
	},
];

export function getAlertMotionProfile(id: AlertMotionId) {
	return alertMotionProfiles.find((profile) => profile.id === id) ?? alertMotionProfiles[0];
}

export function getAlertMotionDuration(profile: AlertMotionProfile, phase: 'enter' | 'exit', halfSpeed: boolean, reducedMotion: boolean) {
	return (reducedMotion ? alertReducedMotionMs : phase === 'enter' ? profile.enterMs : profile.exitMs) * (halfSpeed ? 2 : 1);
}

export function formatFlutterCurve(curve: string) {
	return curve.replace('cubic-bezier', 'Cubic');
}

export function getAlertMotionEnterCurve(profile: AlertMotionProfile) {
	return profile.id === 'spring'
		? `0–210 ms: ${formatFlutterCurve(alertEnterCurve)}; 210–280 ms: ${formatFlutterCurve(alertSpringSettleCurve)}`
		: formatFlutterCurve(profile.enterCurve);
}

export function getAlertMotionSpec(profile: AlertMotionProfile) {
	return [
		`Alert — ${profile.label}`,
		`Появление: ${profile.enterMs} ms; Opacity 0 → 1; ${profile.enterTransform}; ${getAlertMotionEnterCurve(profile)}`,
		`Исчезновение: ${profile.exitMs} ms; Opacity 1 → 0; ${profile.exitTransform}; ${formatFlutterCurve(profile.exitCurve)}`,
		'Transform origin: center; delay 0 ms; scrim: opacity 0 ↔ 1 на токене --overlay-dark, linear, длительность как у алерта.',
		'Reduce motion: только opacity 100 ms. Без blur, анимации размеров и layout.',
	].join('\n');
}
