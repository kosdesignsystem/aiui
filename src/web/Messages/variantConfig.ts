export type MessagesVariant = 'gray' | 'blur' | 'gradient';

export const messagesVariants: readonly { id: MessagesVariant; label: string }[] = [
	{ id: 'gray', label: 'Серые плашки' },
	{ id: 'blur', label: 'Блюр' },
	{ id: 'gradient', label: 'Градиент' },
];

export function getMessagesVariant(pathname: string, search: string): MessagesVariant {
	const params = new URLSearchParams(search);
	const variant = params.get('variant');
	if (variant === 'gray' || variant === 'blur' || variant === 'gradient') return variant;
	// Compatibility with previously shared preview links.
	if (pathname.startsWith('/app/MessagesLite/') || params.get('effects') === 'lite') return 'gradient';
	if (pathname.startsWith('/app/MessagesBlur/')) return 'blur';
	return 'gray';
}

export function withMessagesVariant(to: string, variant: MessagesVariant) {
	const [pathname, search = ''] = to.split('?');
	const params = new URLSearchParams(search);
	params.delete('effects');
	params.set('variant', variant);
	return pathname + '?' + params.toString();
}

export function isLegacyMessagesApp(appId?: string) {
	return appId === 'MessagesBlur' || appId === 'MessagesLite';
}
