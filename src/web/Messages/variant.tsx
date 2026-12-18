import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { StatusBar } from '../../system/StatusBar';
import { smsPaths } from './model';
import { getMessagesVariant, withMessagesVariant } from './variantConfig';
import './blur.scss';

export function useMessagesVariant() {
	const location = useLocation();
	const routerNavigate = useNavigate();
	const variant = getMessagesVariant(location.pathname, location.search);
	const blur = variant !== 'gray';
	const lite = variant === 'gradient';
	return {
		variant, blur, paths: smsPaths, lite,
		navigate: (to: string, options?: NavigateOptions) => routerNavigate(withMessagesVariant(to, variant), options),
		className: blur ? ' sms-app--blur' : '',
		effects: lite ? 'lite' : undefined,
	};
}

/** DeviceFrame already supplies the desktop status bar. */
export function MobileStatusBar() {
	return <div className="sms-mobile-status"><StatusBar /></div>;
}
