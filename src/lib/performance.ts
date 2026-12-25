type PerformanceDetails = Record<string, number | string>;

const diagnosticsEnabled = import.meta.env.PERFORMANCE_DIAGNOSTICS === 'true';

export function startPerformanceTimer(label: string) {
	if (!diagnosticsEnabled) return (_details?: PerformanceDetails) => {};

	const startedAt = performance.now();
	return (details: PerformanceDetails = {}) => {
		const duration = (performance.now() - startedAt).toFixed(2);
		const suffix = Object.entries(details)
			.map(([key, value]) => `${key}=${value}`)
			.join(' ');
		console.info(`[PERF] ${label} duration_ms=${duration}${suffix ? ` ${suffix}` : ''}`);
	};
}

export async function measurePerformance<T>(label: string, operation: () => Promise<T>, details?: () => PerformanceDetails) {
	const timer = startPerformanceTimer(label);
	try {
		return await operation();
	} finally {
		timer(details?.() ?? {});
	}
}
