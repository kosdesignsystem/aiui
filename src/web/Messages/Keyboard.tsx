import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { Icon } from '../../ui/Icon';
import './keyboard.scss';

const layouts = {
	ru: ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'],
	en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
	numbers: ['1234567890', '@#₽%&-+()', '!?.,:;/"'],
};

type Target = { input: HTMLInputElement; change: (value: string) => void };

export function usePrototypeKeyboard(enabled: boolean) {
	const [open, setOpen] = useState(false);
	const target = useRef<Target | null>(null);
	const show = (change: (value: string) => void) => (event: FocusEvent<HTMLInputElement>) => {
		if (!enabled) return;
		target.current = { input: event.currentTarget, change };
		setOpen(true);
	};
	const close = () => {
		if (target.current?.input === document.activeElement) target.current.input.blur();
		target.current = null;
		setOpen(false);
	};
	const insert = (value: string, backspace = false) => {
		const current = target.current;
		if (!current) return;
		const { input, change } = current;
		const start = input.selectionStart ?? input.value.length;
		const end = input.selectionEnd ?? start;
		// Delete the whole previous Unicode character rather than half a surrogate pair.
		const from = backspace && start === end ? start - (Array.from(input.value.slice(0, start)).slice(-1)[0]?.length ?? 0) : start;
		const next = input.value.slice(0, from) + value + input.value.slice(end);
		change(next);
		input.focus({ preventScroll: true });
		requestAnimationFrame(() => {
			if (input.isConnected) input.setSelectionRange(from + value.length, from + value.length);
		});
	};
	useEffect(() => {
		if (!enabled) {
			if (open) close();
			return;
		}
		if (!open) return;
		const back = (event: Event) => { event.preventDefault(); close(); };
		window.addEventListener('system:back', back);
		return () => window.removeEventListener('system:back', back);
	}, [open, enabled]);
	return { open: enabled && open, show, close, insert };
}

export function PrototypeKeyboard({ onInsert, onClose, onEnter }: {
	onInsert: (value: string, backspace?: boolean) => void;
	onClose: () => void;
	onEnter: () => void;
}) {
	const [language, setLanguage] = useState<'ru' | 'en'>('ru');
	const [numbers, setNumbers] = useState(false);
	const [shift, setShift] = useState(false);
	const key = (value: string) => {
		onInsert(shift && !numbers ? value.toUpperCase() : value);
		if (shift) setShift(false);
	};
	const rows = layouts[numbers ? 'numbers' : language];
	return (
		<div className="sms-keyboard" role="group" aria-label="Экранная клавиатура" onPointerDown={(event) => event.preventDefault()}>
			<div className="sms-keyboard__toolbar">
				<span>{numbers ? 'Цифры и символы' : language === 'ru' ? 'Русский' : 'English'}</span>
				<button type="button" className="sms-keyboard__hide" aria-label="Скрыть клавиатуру" onClick={onClose}>
					<Icon name="chevron-down" width={20} height={20} aria-hidden />
				</button>
			</div>
			{rows.map((row, i) => <div className={`sms-keyboard__row sms-keyboard__row--${i + 1}`} key={i}>
				{i === 2 && !numbers && <button type="button" className="sms-keyboard__key sms-keyboard__key--action" aria-label="Верхний регистр" aria-pressed={shift} onClick={() => setShift(!shift)}>⇧</button>}
				{Array.from(row).map((letter) => <button type="button" key={letter} className="sms-keyboard__key" onClick={() => key(letter)}>{shift && !numbers ? letter.toUpperCase() : letter}</button>)}
				{i === 2 && <button type="button" className="sms-keyboard__key sms-keyboard__key--action" aria-label="Удалить символ" onClick={() => onInsert('', true)}>⌫</button>}
			</div>)}
			<div className="sms-keyboard__row sms-keyboard__row--bottom">
				<button type="button" className="sms-keyboard__key sms-keyboard__key--action sms-keyboard__key--mode" onClick={() => setNumbers(!numbers)}>{numbers ? 'АБВ' : '123'}</button>
				<button type="button" className="sms-keyboard__key sms-keyboard__key--action" aria-label="Сменить язык" onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')}>{language === 'ru' ? 'RU' : 'EN'}</button>
				<button type="button" className="sms-keyboard__key sms-keyboard__key--space" aria-label="Пробел" onClick={() => onInsert(' ')}>{language === 'ru' ? 'Русский' : 'English'}</button>
				<button type="button" className="sms-keyboard__key" aria-label="Точка" onClick={() => onInsert('.')}>.</button>
				<button type="button" className="sms-keyboard__key sms-keyboard__key--enter" aria-label="Ввод" onClick={onEnter}>↵</button>
			</div>
		</div>
	);
}
