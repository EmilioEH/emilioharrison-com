
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	type MatcherParam<M> = M extends (param : string) => param is (infer U extends string) ? U : string;

	export interface AppTypes {
		RouteId(): "/" | "/ai-test" | "/amounts" | "/api" | "/api/ai-test" | "/api/amounts" | "/api/amounts/photo" | "/api/auth" | "/api/auth/firebase-token" | "/api/auth/login" | "/api/auth/logout" | "/api/grocery" | "/api/grocery/generate" | "/api/import-url" | "/api/read-photos" | "/api/recipes" | "/api/recipes/[id]" | "/api/recipes/[id]/normalize" | "/api/recipes/[id]/verdict" | "/api/sync-index" | "/api/uploads" | "/api/uploads/[key]" | "/plan" | "/recipes" | "/recipes/[id]" | "/recipes/[id]/edit" | "/shop";
		RouteParams(): {
			"/api/recipes/[id]": { id: string };
			"/api/recipes/[id]/normalize": { id: string };
			"/api/recipes/[id]/verdict": { id: string };
			"/api/uploads/[key]": { key: string };
			"/recipes/[id]": { id: string };
			"/recipes/[id]/edit": { id: string }
		};
		LayoutParams(): {
			"/": { id?: string | undefined; key?: string | undefined };
			"/ai-test": Record<string, never>;
			"/amounts": Record<string, never>;
			"/api": { id?: string | undefined; key?: string | undefined };
			"/api/ai-test": Record<string, never>;
			"/api/amounts": Record<string, never>;
			"/api/amounts/photo": Record<string, never>;
			"/api/auth": Record<string, never>;
			"/api/auth/firebase-token": Record<string, never>;
			"/api/auth/login": Record<string, never>;
			"/api/auth/logout": Record<string, never>;
			"/api/grocery": Record<string, never>;
			"/api/grocery/generate": Record<string, never>;
			"/api/import-url": Record<string, never>;
			"/api/read-photos": Record<string, never>;
			"/api/recipes": { id?: string | undefined };
			"/api/recipes/[id]": { id: string };
			"/api/recipes/[id]/normalize": { id: string };
			"/api/recipes/[id]/verdict": { id: string };
			"/api/sync-index": Record<string, never>;
			"/api/uploads": { key?: string | undefined };
			"/api/uploads/[key]": { key: string };
			"/plan": Record<string, never>;
			"/recipes": { id?: string | undefined };
			"/recipes/[id]": { id: string };
			"/recipes/[id]/edit": { id: string };
			"/shop": Record<string, never>
		};
		Pathname(): "/" | "/ai-test" | "/amounts" | "/api/ai-test" | "/api/amounts" | "/api/amounts/photo" | "/api/auth/firebase-token" | "/api/auth/login" | "/api/auth/logout" | "/api/grocery/generate" | "/api/import-url" | "/api/read-photos" | `/api/recipes/${string}/normalize` & {} | `/api/recipes/${string}/verdict` & {} | "/api/sync-index" | "/api/uploads" | `/api/uploads/${string}` & {} | "/plan" | `/recipes/${string}` & {} | `/recipes/${string}/edit` & {} | "/shop";
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/apple-touch-icon.png" | "/art-cover.webp" | "/art-herbs.webp" | "/favicon.png" | "/icon-192.png" | "/icon-512.png" | "/manifest.webmanifest" | string & {};
	}
}