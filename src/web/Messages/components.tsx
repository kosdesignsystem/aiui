import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { AppIcon } from '../../ui/AppIcon';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Cell } from '../../ui/Cell';
import { Text } from '../../ui/Fonts';
import { Icon, type IconName } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import systemBarTokens from '../../../docs/system-bars/system-bars.tokens.json';
import type { Thread } from './model';

export function ContactAvatar({ thread }: { thread: Thread }) {
	return (
		<Avatar size={44} className="sms-avatar">
			{thread.initials ? <Text variant="regular-16">{thread.initials}</Text>
				: <Icon name="persone" width={22} height={22} aria-hidden />}
		</Avatar>
	);
}

export function SelectionBar({ count, allSelected, onToggleAll, onClose }: {
	count: number; allSelected: boolean; onToggleAll: () => void; onClose: () => void;
}) {
	return (
		<div className="sms-selection-bar">
			<Text variant="medium-18">Выбрано: {count}</Text>
			<IconButton variant="secondary" size={44} className="sms-selection-bar__icon"
				aria-label={allSelected ? 'Снять выделение со всех' : 'Выбрать все'} onClick={onToggleAll}>
				<Icon name="done-all" width={24} height={24} aria-hidden />
			</IconButton>
			<button type="button" className="sms-visually-hidden" onClick={onClose}>Выйти из режима выбора</button>
		</div>
	);
}

export function SelectionActions({ count, onDelete, onForward }: {
	count: number; onDelete: () => void; onForward: () => void;
}) {
	return (
		<div className="sms-actions">
			<Button size={52} variant="danger" disabled={!count} onClick={onDelete}>Удалить</Button>
			<Button size={52} variant="accent-soft" disabled={!count} onClick={onForward}>Переслать</Button>
		</div>
	);
}

export function useLongPress(onPress: () => void, onLongPress: () => void) {
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const origin = useRef<{ x: number; y: number } | null>(null);
	const didLongPress = useRef(false);
	const clear = () => {
		if (timer.current !== null) clearTimeout(timer.current);
		timer.current = null;
		origin.current = null;
	};
	useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
	return {
		onPointerDown: (event: PointerEvent<HTMLElement>) => {
			if (event.button !== 0) return;
			clear();
			didLongPress.current = false;
			origin.current = { x: event.clientX, y: event.clientY };
			timer.current = setTimeout(() => {
				didLongPress.current = true;
				clear();
				onLongPress();
			}, 450);
		},
		onPointerMove: (event: PointerEvent<HTMLElement>) => {
			if (origin.current && Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 8) clear();
		},
		onPointerUp: clear,
		onPointerCancel: clear,
		onPointerLeave: clear,
		onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
			event.preventDefault();
			clear();
			if (!didLongPress.current) onLongPress();
			didLongPress.current = true;
		},
		onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
			if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
				event.preventDefault();
				onLongPress();
			}
		},
		onClick: () => {
			if (didLongPress.current) { didLongPress.current = false; return; }
			onPress();
		},
	};
}

export function BottomSheet({ title, children, onClose, appIcon = false }: {
	title: string; children: ReactNode; onClose: () => void; appIcon?: boolean;
}) {
	const panel = useRef<HTMLDivElement>(null);
	const closeRef = useRef(onClose);
	closeRef.current = onClose;
	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		panel.current?.focus({ preventScroll: true });
		return () => { previous?.focus({ preventScroll: true }); };
	}, []);
	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeRef.current(); }
		if (event.key !== 'Tab') return;
		const elements = [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [role="button"][tabindex="0"]') ?? [])];
		if (!elements.length) { event.preventDefault(); return; }
		const first = elements[0];
		const last = elements[elements.length - 1];
		if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
			event.preventDefault(); last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault(); first.focus();
		}
	};
	return (
		<div className="sms-sheet-overlay">
			<button type="button" className="sms-sheet-overlay__scrim" tabIndex={-1} aria-label="Закрыть меню"
				onClick={onClose} style={{ opacity: systemBarTokens.overlay.scrimOpacity }} />
			<div className="sms-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel} onKeyDown={onKeyDown}>
				<div className="sms-sheet__header">
					{appIcon ? <AppIcon name="sms" width={44} height={44} aria-hidden /> : null}
					<Text variant="medium-20">{title}</Text>
				</div>
				{children}
			</div>
		</div>
	);
}

export function MenuAction({ title, icon, danger, onClick }: {
	title: string; icon: IconName; danger?: boolean; onClick: () => void;
}) {
	return (
		<Cell className={'sms-menu-action' + (danger ? ' sms-menu-action--danger' : '')}
			leading={<Avatar size={44}><Icon name={icon} width={24} height={24} aria-hidden /></Avatar>}
			title={<Text variant="regular-18">{title}</Text>} onClick={onClick} />
	);
}
