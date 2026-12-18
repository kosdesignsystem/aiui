import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DeviceFrame } from '../../system/DeviceFrame';
import { Button } from '../../ui/Button';
import { getMessagesVariant, messagesVariants, withMessagesVariant } from './variantConfig';
import './preview.scss';

/** Prototype-only controls are siblings of the screen, never part of the app UI. */
export function MessagesPreview({ isMobile, children }: { isMobile: boolean; children: ReactNode }) {
	const location = useLocation();
	const navigate = useNavigate();
	const variant = getMessagesVariant(location.pathname, location.search);

	return (
		<div className={`messages-preview${isMobile ? ' messages-preview--mobile' : ''}`}>
			<div className="messages-preview__toolbar" role="group" aria-label="Вариант оформления сообщений">
				{messagesVariants.map((item) => (
					<Button key={item.id} size={44} variant={variant === item.id ? 'accent' : 'secondary'}
						aria-pressed={variant === item.id}
						onClick={() => {
							if (variant !== item.id) navigate(
								withMessagesVariant(location.pathname + location.search, item.id),
								{ replace: true, state: location.state, preventScrollReset: true },
							);
						}}>
						{item.label}
					</Button>
				))}
			</div>
			{isMobile
				? <div className="messages-preview__mobile-screen">{children}</div>
				: <div className="messages-preview__device"><DeviceFrame>{children}</DeviceFrame></div>}
		</div>
	);
}
