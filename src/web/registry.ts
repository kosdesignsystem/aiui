import { callsAppDefinition } from './Calls';
import { componentsAppDefinition } from './Components';
import { alertAppDefinition } from './Alert';
import { securityAppDefinition } from './Security';
import { statusBarAppDefinition } from './StatusBar';
import { messagesAppDefinition } from './Messages';
import { messagesBlurAppDefinition } from './MessagesBlur';
import { messagesLiteAppDefinition } from './MessagesLite';

export {
	createAppScreenPath,
	findAppScreen,
	flattenAppScreens,
	getDefaultAppScreenPath,
	type AppDefinition,
	type AppFlowDefinition,
	type AppScreenDefinition,
	type AppScreenEntry,
	type ScreenScenario,
} from './definition';

export const appRegistry = [
	componentsAppDefinition,
	callsAppDefinition,
	messagesAppDefinition,
	messagesBlurAppDefinition,
	messagesLiteAppDefinition,
	alertAppDefinition,
	securityAppDefinition,
	statusBarAppDefinition,
];
