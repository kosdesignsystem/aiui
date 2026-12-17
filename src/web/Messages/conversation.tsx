import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { App } from '../../ui/App';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Fonts';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Search } from '../../ui/Search';
import { useSystemBarIcons } from '../Security/systemBars';
import { BottomSheet, MenuAction, SelectionActions, SelectionBar, useLongPress } from './components';
import { deleteMessages, deleteThreads, matchesQuery, saveContact, sendMessage, smsPaths, threadPath, toggleBlocked, useThreads, type Sms } from './model';
import './messages.scss';

function MessageBubble({ item, selecting, selected, onToggle }: {
	item: Sms; selecting: boolean; selected: boolean; onToggle: () => void;
}) {
	const events = useLongPress(() => { if (selecting) onToggle(); }, onToggle);
	return (
		<div className={'sms-message sms-message--' + item.direction + (selected ? ' sms-message--selected' : '')}>
			<button type="button" {...events} className="sms-message__bubble" aria-label={item.text}
				aria-pressed={selecting ? selected : undefined}>
				<Text variant="regular-16">{item.text}</Text>
			</button>
			{item.time ? <Text variant="regular-14" color="secondary" className="sms-message__time">{item.time}</Text> : null}
		</div>
	);
}

type Sheet = 'menu' | 'contact' | 'delete-thread' | 'delete-messages' | 'block' | null;

export function MessagesConversation({ initialMenu = false }: { initialMenu?: boolean }) {
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const threads = useThreads();
	const explicitThread = params.get('thread');
	const id = explicitThread ?? 'phone86';
	const thread = threads.find((item) => item.id === id);
	const [draft, setDraft] = useState('');
	const [searching, setSearching] = useState(false);
	const [query, setQuery] = useState('');
	const [selecting, setSelecting] = useState(false);
	const [selected, setSelected] = useState<string[]>([]);
	const [sheet, setSheet] = useState<Sheet>(initialMenu ? 'menu' : null);
	const [contactName, setContactName] = useState('');
	const [notice, setNotice] = useState('');
	const scroll = useRef<HTMLDivElement>(null);
	const root = useRef<HTMLDivElement>(null);
	const bars = useSystemBarIcons(root, [sheet]);
	const count = thread?.messages.length ?? 0;

	useEffect(() => {
		if (scroll.current && !searching) {
			const previewOffset = !explicitThread && count === 6 ? 42 : 0;
			scroll.current.scrollTop = initialMenu ? 0 : Math.max(0, scroll.current.scrollHeight - scroll.current.clientHeight - previewOffset);
		}
	}, [id, count, searching, initialMenu, explicitThread]);
	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(''), 2800);
		return () => clearTimeout(timer);
	}, [notice]);
	if (!thread) return <App className="sms-app"><div className="sms-empty"><Text variant="regular-16">Диалог не найден</Text><Button onClick={() => navigate(smsPaths.inbox)}>К сообщениям</Button></div></App>;

	const closeSheet = () => {
		setSheet(null);
		if (initialMenu) navigate(threadPath(smsPaths.conversation, id), { replace: true });
	};
	const back = () => {
		if (sheet) closeSheet();
		else if (selecting) { setSelecting(false); setSelected([]); }
		else if (searching) { setSearching(false); setQuery(''); }
		else navigate(smsPaths.inbox);
	};
	const toggle = (messageId: string) => {
		setSelecting(true);
		setSearching(false);
		setQuery('');
		setSelected((current) => current.includes(messageId) ? current.filter((value) => value !== messageId) : [...current, messageId]);
	};
	const filtered = thread.messages.filter((message) => matchesQuery(message.text, query));
	const allSelected = count > 0 && selected.length === count;
	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		if (draft.trim() && !thread.blocked) { sendMessage(id, draft); setDraft(''); }
	};
	const forward = () => navigate(smsPaths.compose, { state: { text: thread.messages.filter((message) => selected.includes(message.id)).map((message) => message.text).join('\n') } });

	return (
		<App className="sms-app sms-app--conversation" data-status-bar-icons={bars.statusBar} data-nav-bar-icons={bars.navBar ?? 'auto'}
			onKeyDown={(event) => { if (event.key === 'Escape' && !event.defaultPrevented) back(); }}>
			<div className="sms-layout" ref={root}>
				<header className="sms-chat-header">
					<IconButton variant="secondary" size={44} aria-label="Назад" onClick={back}><Icon name="chevron-left" width={24} height={24} aria-hidden /></IconButton>
					{searching ? <Search autoFocus value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Поиск в диалоге" />
						: <button type="button" className="sms-chat-header__contact" onClick={() => setSheet('menu')} aria-label={'Меню диалога: ' + thread.name}>
							<Text variant="medium-20">{thread.name}</Text>
						</button>}
					{!searching && <>
						<IconButton variant="secondary" size={44} aria-label="Позвонить" onClick={() => setNotice('Звонки недоступны в веб-прототипе')}><Icon name="phone-outline" width={24} height={24} aria-hidden /></IconButton>
						<IconButton variant="secondary" size={44} aria-label="Поиск в диалоге" onClick={() => setSearching(true)}><Icon name="search" width={24} height={24} aria-hidden /></IconButton>
					</>}
				</header>
				{selecting ? <SelectionBar count={selected.length} allSelected={allSelected} onToggleAll={() => setSelected(allSelected ? [] : thread.messages.map((message) => message.id))} onClose={back} /> : null}
				<div className="sms-chat-scroll" ref={scroll} aria-label="Сообщения диалога">
					{filtered.map((item, i) => (
						<div key={item.id} className="sms-chat-entry">
							{i === 0 || filtered[i - 1].date !== item.date ? <Text as="p" variant="regular-14" color="secondary" className="sms-chat-date">{item.date}</Text> : null}
							<MessageBubble item={item} selecting={selecting} selected={selected.includes(item.id)} onToggle={() => toggle(item.id)} />
						</div>
					))}
					{!filtered.length ? <Text as="p" variant="regular-16" color="secondary" className="sms-empty">{searching ? 'Ничего не найдено' : 'Нет сообщений'}</Text> : null}
				</div>
				{selecting ? <SelectionActions count={selected.length} onDelete={() => setSheet('delete-messages')} onForward={forward} />
					: thread.blocked ? <div className="sms-blocked"><Text variant="regular-14" color="secondary">Контакт заблокирован</Text><Button variant="accent-soft" onClick={() => toggleBlocked(id)}>Разблокировать</Button></div>
					: <form className="sms-composer" onSubmit={submit}><Field placeholder="Сообщение" aria-label="Сообщение" value={draft} onChange={(event) => setDraft(event.target.value)}
						trailing={draft.trim() ? <IconButton size={32} variant="accent" type="submit" aria-label="Отправить"><Icon name="send" width={20} height={20} aria-hidden /></IconButton> : undefined} /></form>}
				{notice ? <div className="sms-notice" role="status">{notice}</div> : null}
			</div>
			{sheet ? <BottomSheet title={sheet === 'menu' ? thread.name : sheet === 'contact' ? 'Добавить контакт' : sheet === 'block' ? (thread.blocked ? 'Разблокировать контакт?' : 'Заблокировать контакт?') : sheet === 'delete-thread' ? 'Удалить диалог?' : 'Удалить сообщения?'} appIcon={sheet === 'menu'} onClose={closeSheet}>
				{sheet === 'menu' ? <div className="sms-menu">
					<MenuAction title="Добавить контакт" icon="persone-add-outline" onClick={() => { setContactName(thread.initials ? thread.name : ''); setSheet('contact'); }} />
					<MenuAction title="Выбрать сообщение" icon="status-done-outline" onClick={() => { setSheet(null); setSelecting(true); setSelected([]); }} />
					<MenuAction title="Удалить диалог" icon="delete-outline" onClick={() => setSheet('delete-thread')} />
					<MenuAction title={thread.blocked ? 'Разблокировать' : 'Заблокировать'} icon="block" danger={!thread.blocked} onClick={() => setSheet('block')} />
				</div> : sheet === 'contact' ? <form className="sms-sheet__form" onSubmit={(event) => { event.preventDefault(); if (contactName.trim()) { saveContact(id, contactName); closeSheet(); } }}>
					<Field label="Имя" placeholder="Имя контакта" value={contactName} onChange={(event) => setContactName(event.target.value)} aria-label="Имя контакта" />
					<div className="sms-sheet__buttons"><Button size={52} variant="secondary" onClick={closeSheet}>Отмена</Button><Button size={52} type="submit" disabled={!contactName.trim()}>Сохранить</Button></div>
				</form> : <>
					<Text as="p" variant="regular-16" color="secondary" className="sms-sheet__copy">{sheet === 'block' ? (thread.blocked ? 'Вы снова сможете отправлять сообщения.' : 'Отправка сообщений будет недоступна.') : 'Действие нельзя отменить.'}</Text>
					<div className="sms-sheet__buttons"><Button size={52} variant="secondary" onClick={closeSheet}>Отмена</Button>
						<Button size={52} variant="danger" onClick={() => {
							if (sheet === 'delete-thread') { deleteThreads([id]); navigate(smsPaths.inbox); }
							else if (sheet === 'delete-messages') { deleteMessages(id, selected); setSelecting(false); setSelected([]); closeSheet(); }
							else { toggleBlocked(id); closeSheet(); }
						}}>{sheet === 'block' ? (thread.blocked ? 'Разблокировать' : 'Заблокировать') : 'Удалить'}</Button>
					</div>
				</>}
			</BottomSheet> : null}
		</App>
	);
}

export default function ConversationPage() { return <MessagesConversation />; }
