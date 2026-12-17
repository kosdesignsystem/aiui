import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { StatusBar } from '../../system/StatusBar';
import { smsPaths } from './model';
import './blur.scss';

export function useMessagesVariant() {
	const location = useLocation();
	const routerNavigate = useNavigate();
	const liteRoute = location.pathname.startsWith('/app/MessagesLite/');
	const blur = liteRoute || location.pathname.startsWith('/app/MessagesBlur/');
	const lite = liteRoute || (blur && new URLSearchParams(location.search).get('effects') === 'lite');
	const base = liteRoute ? '/app/MessagesLite' : '/app/MessagesBlur';
	const paths = blur ? {
		inbox: base + '/inbox',
		selection: base + '/selection',
		conversation: base + '/conversation',
		menu: base + '/menu',
		compose: base + '/compose',
	} : smsPaths;
	return {
		blur, paths, lite,
		navigate: (to: string, options?: NavigateOptions) => routerNavigate(lite && !liteRoute ? to + (to.includes('?') ? '&' : '?') + 'effects=lite' : to, options),
		className: blur ? ' sms-app--blur' : '',
		effects: lite ? 'lite' : undefined,
	};
}

/** DeviceFrame already supplies the desktop status bar. */
export function MobileStatusBar() {
	return <div className="sms-mobile-status"><StatusBar /></div>;
}
