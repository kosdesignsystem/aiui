import { defineApp, defineFlow, defineScreen } from '../definition';
import InboxPage from './inbox';
import ConversationPage from './conversation';
import SelectionPage from './selection';
import MenuPage from './menu';
import ComposePage from './compose';

export const messagesBlurAppDefinition = defineApp({
	id: 'MessagesBlur',
	title: 'Сообщения — вариант 2',
	businessGoal: 'Просмотр и отправка SMS с наложением шапки и поля ввода, прогрессивным размытием и клавиатурой.',
	flows: [defineFlow({
		id: 'sms',
		title: 'Сообщения',
		businessGoal: 'Найти диалог, прочитать сообщение, отправить ответ или управлять перепиской.',
		screens: [
			defineScreen({ id: 'inbox', title: 'Диалоги', scenario: 'browse', businessGoal: 'Найти нужную переписку.', Component: InboxPage }),
			defineScreen({ id: 'conversation', title: 'Переписка', scenario: 'inspect', businessGoal: 'Прочитать и отправить сообщение.', Component: ConversationPage }),
			defineScreen({ id: 'selection', title: 'Выбор диалогов', scenario: 'browse', businessGoal: 'Выбрать диалоги для удаления или пересылки.', Component: SelectionPage }),
			defineScreen({ id: 'menu', title: 'Меню диалога', scenario: 'inspect', businessGoal: 'Управлять контактом и перепиской.', Component: MenuPage }),
			defineScreen({ id: 'compose', title: 'Новое сообщение', scenario: 'browse', businessGoal: 'Выбрать получателя и написать сообщение.', Component: ComposePage }),
		],
	})],
});
