import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from './lib/cn';
import './View.scss';

export type ViewProps = HTMLAttributes<HTMLElement> & {
	children: ReactNode;
};

export const View = forwardRef<HTMLElement, ViewProps>(function View({ children, className, ...props }, ref) {
	return (
		<main {...props} ref={ref} className={cn('ui-view', className)}>
			{children}
		</main>
	);
});
