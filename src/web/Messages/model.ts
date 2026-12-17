import { useSyncExternalStore } from 'react';

export type Sms = { id: string; text: string; direction: 'in' | 'out'; time: string; date: string };
export type Thread = {
	id: string;
	name: string;
	number?: string;
	initials?: string;
	unread: number;
	time: string;
	messages: Sms[];
	blocked?: boolean;
};

const preview = 'Супер, спасибо за ответ. Давай предварительно завтра';
const charger = 'ну то есть подрубаешь зарядку к выключенному дисплею — экран загорается и показывает этот экран слева';
const message = (id: string, text: string, direction: Sms['direction'], time: string, date = 'Сегодня'): Sms =>
	({ id, text, direction, time, date });
const thread = (id: string, name: string, initials: string | undefined, text: string, time: string, unread = 0): Thread =>
	({ id, name, initials, unread, time, messages: [message(id + '-1', text, 'in', time)] });
const demoNumber = (ending: string) => '+7 900 000-10-' + ending;

const initialThreads: Thread[] = [
	thread('irina', 'Виноградова Ирина', 'ВИ', preview, '12:19', 9),
	thread('alex', 'Петров Алексей', 'ПА', 'Изображения схем будут применяться внутри страниц', '12:00', 2),
	thread('mom', 'Мама', 'М', 'Перезвони', '12:43'),
	thread('pavel', 'Sysoev Pavel', 'PS', 'Ну то есть подрубаешь зарядку к выключенному дисплею', '17.05'),
	thread('phone48', demoNumber('48'), undefined, preview + '.', '17.05'),
	thread('phone55', demoNumber('55'), undefined, 'Спасибо', '17.05'),
	thread('phone12', demoNumber('12'), undefined, 'Спасибо', '17.05'),
	{
		id: 'phone86', name: demoNumber('86'), number: demoNumber('86'), unread: 0, time: '17.05',
		messages: [
			message('86-1', charger, 'in', '09:23', '20 декабря'),
			message('86-2', 'По мне норм', 'in', '', 'Сегодня'),
			message('86-3', 'Давай поресерчу', 'in', '13:45'),
			message('86-4', charger, 'out', '13:50'),
			message('86-5', '))', 'in', '23:55'),
			message('86-6', charger, 'out', '23:56'),
		],
	},
];

const listeners = new Set<() => void>();
let threads = initialThreads;
let serial = 0;
const uid = () => 'sms-' + Date.now() + '-' + ++serial;
const notify = (next: Thread[]) => {
	threads = next;
	listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => { listeners.delete(listener); };
};
export function useThreads() {
	return useSyncExternalStore(subscribe, () => threads, () => initialThreads);
}
export const lastText = (item: Thread) => item.messages[item.messages.length - 1]?.text ?? '';
export const smsPaths = {
	inbox: '/app/Messages/inbox',
	selection: '/app/Messages/selection',
	conversation: '/app/Messages/conversation',
	menu: '/app/Messages/menu',
	compose: '/app/Messages/compose',
};
export const threadPath = (path: string, id: string) => path + '?thread=' + encodeURIComponent(id);
export function markRead(id: string) {
	notify(threads.map((item) => item.id === id ? { ...item, unread: 0 } : item));
}
export function sendMessage(id: string, text: string) {
	const body = text.trim();
	const item = threads.find((entry) => entry.id === id);
	if (!body || !item || item.blocked) return;
	const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
	notify([{ ...item, unread: 0, time, messages: [...item.messages, message(uid(), body, 'out', time)] },
		...threads.filter((entry) => entry.id !== id)]);
}
export function openOrCreateThread(recipient: string) {
	const name = recipient.trim();
	const digits = name.replace(/\D/g, '');
	const existing = threads.find((item) => item.name.toLocaleLowerCase('ru-RU') === name.toLocaleLowerCase('ru-RU')
		|| (digits.length >= 7 && (item.number ?? item.name).replace(/\D/g, '') === digits));
	if (existing) return existing.id;
	const id = uid();
	const isNumber = /^[+\d\s()-]+$/.test(name);
	const initials = isNumber ? undefined : name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
	notify([{ id, name, number: isNumber ? name : undefined, initials, unread: 0, time: '', messages: [] }, ...threads]);
	return id;
}
export function deleteThreads(ids: string[]) {
	notify(threads.filter((item) => !ids.includes(item.id)));
}
export function deleteMessages(id: string, selected: string[]) {
	notify(threads.map((item) => item.id === id ? { ...item, messages: item.messages.filter((entry) => !selected.includes(entry.id)) } : item));
}
export function toggleBlocked(id: string) {
	notify(threads.map((item) => item.id === id ? { ...item, blocked: !item.blocked } : item));
}
export function saveContact(id: string, name: string) {
	const trimmed = name.trim();
	if (!trimmed) return;
	notify(threads.map((item) => item.id === id ? {
		...item, name: trimmed, number: item.number ?? item.name,
		initials: trimmed.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join(''),
	} : item));
}
export function matchesQuery(value: string, query: string) {
	return value.toLocaleLowerCase('ru-RU').includes(query.trim().toLocaleLowerCase('ru-RU'));
}
