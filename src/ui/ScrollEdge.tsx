import type { CSSProperties } from 'react';
import './ScrollEdge.scss';

type ScrollEdgeProps = {
	edge: 'top' | 'bottom';
	/** Size of the effect zone, including the controls that overlap the scroll surface. */
	size?: string;
};

/** One fixed, non-interactive compositing surface per edge. */
export function ScrollEdge({ edge, size }: ScrollEdgeProps) {
	return <div aria-hidden="true" className={`ui-scroll-edge ui-scroll-edge--${edge}`}
		style={size ? { '--scroll-edge-size': size } as CSSProperties : undefined} />;
}
