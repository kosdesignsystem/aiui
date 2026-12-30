import { defineApp, defineFlow, defineScreen } from '../definition';
import AlertPlaygroundPage from './playground';
import AlertAnimationsPage from './animations';

export const alertAppDefinition = defineApp({
	id: 'Alert',
	title: 'Alert',
	businessGoal: 'Проверять варианты, состояния и поведение модальных алертов.',
	flows: [
		defineFlow({
			id: 'alert-component',
			title: 'Компонент Alert',
			businessGoal: 'Настроить алерт и проверить его в живом контексте.',
			screens: [
				defineScreen({
					id: 'playground',
					title: 'Playground',
					scenario: 'preview',
					businessGoal: 'Переключать варианты Alert и проверять их состояния.',
					Component: AlertPlaygroundPage,
				}),
				defineScreen({
					id: 'animations',
					title: 'Анимации',
					scenario: 'preview',
					businessGoal: 'Сравнить четыре вида появления и закрытия Alert, посмотреть и передать параметры анимаций.',
					Component: AlertAnimationsPage,
				}),
			],
		}),
	],
});
