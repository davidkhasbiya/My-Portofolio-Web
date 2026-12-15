export interface ProjectItem {
	title: string;
	year: string;
	category: 'software' | 'design';
	stack: string[];
	linkLabel: string;
	href: string;
	external: boolean;
	featured?: boolean;
	featuredOrder?: number;
	featuredDescription?: string;
	featuredHref?: string;
	featuredStack?: string[];
}

export const projects: ProjectItem[] = [
	{
		title: 'Personal Portfolio Web',
		year: '2026',
		category: 'software',
		stack: ['Astro', 'Tailwind CSS', 'TypeScript'],
		linkLabel: 'Live',
		href: '/',
		external: false,
		featured: true,
		featuredOrder: 2,
		featuredDescription:
			'Desain portofolio minimalis yang cepat, dioptimalkan untuk performa tinggi, kedap bising visual, dan mendukung transisi tema otomatis yang mulus.',
		featuredHref: '/projects',
	},
	{
		title: 'KongsiStok',
		year: '2026',
		category: 'software',
		stack: ['React', 'Supabase', 'Gemini AI', 'Serverless', 'AI Studio'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/KongsiStok',
		external: true,
		featured: true,
		featuredOrder: 1,
		featuredDescription:
			'Platform manajemen stok cerdas menggunakan arsitektur serverless, database relasional, dan AI parser terintegrasi untuk otomasi input warung lokal secara real-time.',
		featuredStack: ['React', 'Supabase', 'Gemini AI', 'Serverless'],
	},
	{
		title: 'My Personal Notes',
		year: '2026',
		category: 'software',
		stack: ['React', 'Tailwind CSS', 'JavaScript'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/My-Personal-Notes',
		external: true,
	},
	{
		title: 'SIGAP',
		year: '2026',
		category: 'design',
		stack: ['Figma', 'Wireframing', 'Design System', 'User Research'],
		linkLabel: 'Figma',
		href: 'https://www.figma.com/design/Lf6gdhq682agnXVTzZBWTw/SIGAP?node-id=188-285&t=YSbcMAf7keB9lPk5-1',
		external: true,
	},
	{
		title: 'My Landing Page',
		year: '2026',
		category: 'software',
		stack: ['HTML', 'CSS'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/My-Landing-Page',
		external: true,
	},
	{
		title: 'Todo Apps',
		year: '2026',
		category: 'software',
		stack: ['JavaScript', 'CSS', 'HTML'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/Todo-Apps',
		external: true,
	},
	{
		title: 'Bookshelf App',
		year: '2026',
		category: 'software',
		stack: ['JavaScript', 'CSS', 'HTML'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/Bookshelf-App',
		external: true,
	},
	{
		title: 'Contact Apps',
		year: '2026',
		category: 'software',
		stack: ['JavaScript', 'CSS', 'HTML'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/Contact-Apps',
		external: true,
	},
	{
		title: 'Grosir Cabe',
		year: '2026',
		category: 'software',
		stack: ['React', 'Tailwind CSS', 'TypeScript', 'Gemini AI', 'Firebase', 'Grok'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/grosir-Cabe',
		external: true,
	},
	{
		title: 'Web Ramadhan 2026',
		year: '2026',
		category: 'software',
		stack: ['JavaScript', 'CSS', 'HTML'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/Web-Ramadan',
		external: true,
	},
	{
		title: 'My Todo List',
		year: '2026',
		category: 'software',
		stack: ['React', 'Tailwind CSS', 'TypeScript'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/Freepass-FE-2026/tree/main',
		external: true,
	},
	{
		title: 'Meta Bisnis',
		year: '2025',
		category: 'software',
		stack: ['React', 'Tailwind CSS', 'Express.js', 'Firebase', 'Groq AI', 'Tavily API'],
		linkLabel: 'GitHub',
		href: 'https://github.com/7FIl/Meta-Bisnis',
		external: true,
	},
	{
		title: 'Kasir.id',
		year: '2025',
		category: 'design',
		stack: ['Figma', 'Wireframing', 'Design System', 'User Research'],
		linkLabel: 'Figma',
		href: 'https://www.figma.com/design/m02NuAXGZCF1wugfUSBE0L/aplikasi-kasir?node-id=0-1&t=Zx0ALsCN1sm5t7Cj-1',
		external: true,
	},
	{
		title: 'Web Pertama',
		year: '2025',
		category: 'software',
		stack: ['HTML', 'CSS'],
		linkLabel: 'GitHub',
		href: 'https://github.com/davidkhasbiya/tutorial-web-1-da',
		external: true,
	},
];
