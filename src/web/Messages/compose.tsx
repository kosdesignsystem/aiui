import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App } from '../../ui/App';
import { Button } from '../../ui/Button';
import { Cell } from '../../ui/Cell';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Fonts';
import { Header } from '../../ui/Header';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { List } from '../../ui/List';
import { View } from '../../ui/View';
import { ContactAvatar } from './components';
import { matchesQuery, openOrCreateThread, sendMessage, smsPaths, threadPath, useThreads } from './model';
import './messages.scss';

export default function ComposePage() {
	const navigate = useNavigate();
	const location = useLocation();
	const [recipient, setRecipient] = useState('');
	const [draft, setDraft] = useState<string>(typeof location.state?.text === 'string' ? location.state.text : '');
	const threads = useThreads();
	const contacts = threads.filter((thread) => !thread.blocked && (matchesQuery(thread.name, recipient) || matchesQuery(thread.number ?? '', recipient)));
	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!recipient.trim()) return;
		const id = openOrCreateThread(recipient);
		if (draft.trim()) sendMessage(id, draft);
		navigate(threadPath(smsPaths.conversation, id));
	};
	return (
		<App className="sms-app sms-app--compose">
			<form className="sms-layout" onSubmit={submit}>
				<Header title="Новое сообщение" className="sms-compose-title" action={<IconButton size={44} variant="secondary" aria-label="Назад" onClick={() => navigate(smsPaths.inbox)}><Icon name="close" width={24} height={24} aria-hidden /></IconButton>} />
				<div className="sms-compose-fields">
					<Field label="Кому" value={recipient} placeholder="Имя или номер" aria-label="Получатель" onChange={(event) => setRecipient(event.target.value)} autoFocus />
					<Field value={draft} placeholder="Сообщение" aria-label="Сообщение" onChange={(event) => setDraft(event.target.value)} />
				</div>
				<View className="sms-compose-contacts"><List title="Контакты">{contacts.map((thread) =>
					<Cell key={thread.id} leading={<ContactAvatar thread={thread} />} title={<Text variant="regular-18">{thread.name}</Text>} onClick={() => setRecipient(thread.number ?? thread.name)} />
				)}</List></View>
				<div className="sms-actions"><Button size={52} type="submit" disabled={!recipient.trim()}>{draft.trim() ? 'Отправить' : 'Открыть диалог'}</Button></div>
			</form>
		</App>
	);
}
