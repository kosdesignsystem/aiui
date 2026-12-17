import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { StatusBar } from '../../system/StatusBar';
import { smsPaths } from './model';
import './blur.scss';

export function useMessagesVariant() {
	const location = useLocation();
	const routerNavigate = useNavigate();
	const blur = location.pathname.startsWith('/app/MessagesBlur/');
	const lite = blur && new URLSearchParams(location.search).get('effects') === 'lite';
	const paths = blur ? {
		inbox: '/app/MessagesBlur/inbox',
		selection: '/app/MessagesBlur/selection',
		conversation: '/app/MessagesBlur/conversation',
		menu: '/app/MessagesBlur/menu',
		compose: '/app/MessagesBlur/compose',
	} : smsPaths;
	return {
		blur, paths, lite,
		navigate: (to: string, options?: NavigateOptions) => routerNavigate(lite ? to + (to.includes('?') ? '&' : '?') + 'effects=lite' : to, options),
		className: blur ? ' sms-app--blur' : '',
		effects: lite ? 'lite' : undefined,
	};
}

/** DeviceFrame already supplies the desktop status bar. */
export function MobileStatusBar() {
	return <div className="sms-mobile-status"><StatusBar /></div>;
}
