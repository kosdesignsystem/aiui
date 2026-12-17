import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { App } from '../../ui/App';
import { Button } from '../../ui/Button';
import { Cell } from '../../ui/Cell';
import { Text } from '../../ui/Fonts';
import { Header } from '../../ui/Header';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { List } from '../../ui/List';
import { ScrollEdge } from '../../ui/ScrollEdge';
import { useMessagesVariant, MobileStatusBar } from './variant';
import { Search } from '../../ui/Search';
import { View } from '../../ui/View';
import { useSystemBarIcons } from '../Security/systemBars';
import { BottomSheet, ContactAvatar, SelectionActions, SelectionBar, useLongPress } from './components';
import { deleteThreads, lastText, markRead, matchesQuery, threadPath, useThreads, type Thread } from './model';
import './messages.scss';

function ThreadRow({ thread, selected, selecting, onOpen, onSelect }: {
	thread: Thread; selected: boolean; selecting: boolean; onOpen: () => void; onSelect: () => void;
}) {
	const events = useLongPress(selecting ? onSelect : onOpen, onSelect);
	return (
		<Cell {...events} className={'sms-thread' + (selected ? ' sms-thread--selected' : '')}
			aria-pressed={selecting ? selected : undefined}
			aria-label={thread.name + (thread.unread ? ', непрочитанных: ' + thread.unread : '')}
			leading={<ContactAvatar thread={thread} />}
			title={<Text variant="regular-18" className="sms-thread__name">{thread.name}</Text>}
			subtitle={<Text variant="regular-14" color="secondary" className="sms-thread__preview">{lastText(thread)}</Text>}
			trailing={<span className="sms-thread__meta">
				<Text variant="regular-14" color="secondary">{thread.time}</Text>
				{thread.unread > 0 ? <span className="sms-thread__badge">{thread.unread}</span> : null}
			</span>}
		/>
	);
}

export function MessagesInbox({ selecting = false }: { selecting?: boolean }) {
	const { blur, paths, className, effects, navigate } = useMessagesVariant();
	const [params] = useSearchParams();
	const threads = useThreads();
	const [query, setQuery] = useState('');
	const [selected, setSelected] = useState<string[]>(() => selecting ? [params.get('selected') ?? 'pavel'] : []);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const bars = useSystemBarIcons(root, [confirmDelete]);
	const filtered = threads.filter((thread) => selecting || [thread.name, thread.number ?? '', lastText(thread)].some((value) => matchesQuery(value, query)));
	const ids = selected.filter((id) => threads.some((thread) => thread.id === id));
	const allSelected = ids.length > 0 && ids.length === threads.length;
	const closeSelection = () => navigate(paths.inbox);
	const toggle = (id: string) => {
		if (!selecting) {
			navigate(paths.selection + '?selected=' + encodeURIComponent(id));
			return;
		}
		setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
	};
	const open = (id: string) => {
		markRead(id);
		navigate(threadPath(paths.conversation, id));
	};
	const forward = () => navigate(paths.compose, { state: { text: threads.filter((thread) => ids.includes(thread.id)).map(lastText).filter(Boolean).join('\n') } });
	const heading = <>
		<Header title="Сообщения" className="sms-title" />
		{selecting
			? <SelectionBar count={ids.length} allSelected={allSelected} onToggleAll={() => setSelected(allSelected ? [] : threads.map((thread) => thread.id))} onClose={closeSelection} />
			: <div className="sms-inbox-search"><Search value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Поиск по сообщениям"
				inputTrailing={query ? <IconButton size={32} variant="secondary" aria-label="Очистить поиск" onClick={() => setQuery('')}><Icon name="close" aria-hidden /></IconButton> : undefined} /></div>}
	</>;
	return (
		<App className={'sms-app sms-app--inbox' + className} data-edge-effects={effects} data-status-bar-icons={blur ? undefined : bars.statusBar} data-nav-bar-icons={blur ? 'auto' : bars.navBar ?? 'auto'}
			onKeyDown={(event) => { if (event.key === 'Escape' && selecting && !confirmDelete && !event.defaultPrevented) closeSelection(); }}>
			{blur && <MobileStatusBar />}
			<div ref={blur ? undefined : root} className="sms-layout">
				{!blur && heading}
				<View className={'sms-inbox-view' + (selecting ? ' sms-inbox-view--selecting' : '')}>
					{blur && heading}
					<List className="sms-thread-list">
						{filtered.map((thread) => <ThreadRow key={thread.id} thread={thread} selected={ids.includes(thread.id)} selecting={selecting} onOpen={() => open(thread.id)} onSelect={() => toggle(thread.id)} />)}
					</List>
					{filtered.length === 0 ? <Text as="p" variant="regular-16" color="secondary" className="sms-empty">{query ? 'Ничего не найдено' : 'Нет сообщений'}</Text> : null}
				</View>
				{blur && <ScrollEdge edge="top" size="82px" />}
				{blur && selecting && <ScrollEdge edge="bottom" size="100px" />}
				{selecting ? <SelectionActions count={ids.length} onDelete={() => setConfirmDelete(true)} onForward={forward} />
					: <IconButton size={52} variant="accent" className="sms-fab" aria-label="Новое сообщение" onClick={() => navigate(paths.compose)}>
						<Icon name="add" width={24} height={24} aria-hidden />
					</IconButton>}
			</div>
			{confirmDelete ? <BottomSheet title="Удалить выбранные диалоги?" onClose={() => setConfirmDelete(false)}>
				<Text as="p" variant="regular-16" color="secondary" className="sms-sheet__copy">Действие нельзя отменить.</Text>
				<div className="sms-sheet__buttons"><Button size={52} variant="secondary" onClick={() => setConfirmDelete(false)}>Отмена</Button><Button size={52} variant="danger" onClick={() => { deleteThreads(ids); closeSelection(); }}>Удалить</Button></div>
			</BottomSheet> : null}
		</App>
	);
}

export default function InboxPage() { return <MessagesInbox />; }
