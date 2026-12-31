export const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "protected/meals/_app",
	assets: new Set(["apple-touch-icon.png","art-cover.webp","art-herbs.webp","favicon.png","icon-192.png","icon-512.png","manifest.webmanifest"]),
	mimeTypes: {".png":"image/png",".webp":"image/webp",".webmanifest":"application/manifest+json"},
	_: {
		client: {start:"_app/immutable/entry/start.DXgMW9c6.js",app:"_app/immutable/entry/app.i3kA7waS.js",imports:["_app/immutable/entry/start.DXgMW9c6.js","_app/immutable/chunks/DEyNu6Hp.js","_app/immutable/chunks/Df9Iqsia.js","_app/immutable/chunks/BcqiSkV2.js","_app/immutable/entry/app.i3kA7waS.js","_app/immutable/chunks/Dp1pzeXC.js","_app/immutable/chunks/Df9Iqsia.js","_app/immutable/chunks/DL5ziTYH.js","_app/immutable/chunks/-jVhnCoj.js","_app/immutable/chunks/CG1T5yuk.js","_app/immutable/chunks/DqEC15Ex.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('../output/server/nodes/0.js')),
			__memo(() => import('../output/server/nodes/1.js')),
			__memo(() => import('../output/server/nodes/2.js')),
			__memo(() => import('../output/server/nodes/3.js')),
			__memo(() => import('../output/server/nodes/4.js')),
			__memo(() => import('../output/server/nodes/5.js')),
			__memo(() => import('../output/server/nodes/6.js')),
			__memo(() => import('../output/server/nodes/7.js')),
			__memo(() => import('../output/server/nodes/8.js')),
			__memo(() => import('../output/server/nodes/9.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/ai-test",
				pattern: /^\/ai-test\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/amounts",
				pattern: /^\/amounts\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			},
			{
				id: "/api/ai-test",
				pattern: /^\/api\/ai-test\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/ai-test/_server.ts.js'))
			},
			{
				id: "/api/amounts",
				pattern: /^\/api\/amounts\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/amounts/_server.ts.js'))
			},
			{
				id: "/api/amounts/photo",
				pattern: /^\/api\/amounts\/photo\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/amounts/photo/_server.ts.js'))
			},
			{
				id: "/api/auth/firebase-token",
				pattern: /^\/api\/auth\/firebase-token\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/auth/firebase-token/_server.ts.js'))
			},
			{
				id: "/api/auth/login",
				pattern: /^\/api\/auth\/login\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/auth/login/_server.ts.js'))
			},
			{
				id: "/api/auth/logout",
				pattern: /^\/api\/auth\/logout\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/auth/logout/_server.ts.js'))
			},
			{
				id: "/api/format-test",
				pattern: /^\/api\/format-test\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/format-test/_server.ts.js'))
			},
			{
				id: "/api/grocery/generate",
				pattern: /^\/api\/grocery\/generate\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/grocery/generate/_server.ts.js'))
			},
			{
				id: "/api/import-url",
				pattern: /^\/api\/import-url\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/import-url/_server.ts.js'))
			},
			{
				id: "/api/read-photos",
				pattern: /^\/api\/read-photos\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/read-photos/_server.ts.js'))
			},
			{
				id: "/api/recipes/[id]/normalize",
				pattern: /^\/api\/recipes\/([^/]+?)\/normalize\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/recipes/_id_/normalize/_server.ts.js'))
			},
			{
				id: "/api/recipes/[id]/verdict",
				pattern: /^\/api\/recipes\/([^/]+?)\/verdict\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/recipes/_id_/verdict/_server.ts.js'))
			},
			{
				id: "/api/sync-index",
				pattern: /^\/api\/sync-index\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/sync-index/_server.ts.js'))
			},
			{
				id: "/api/uploads",
				pattern: /^\/api\/uploads\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/uploads/_server.ts.js'))
			},
			{
				id: "/api/uploads/[key]",
				pattern: /^\/api\/uploads\/([^/]+?)\/?$/,
				params: [{"name":"key","optional":false,"rest":false,"chained":false}],
				page: null,
				endpoint: __memo(() => import('../output/server/entries/endpoints/api/uploads/_key_/_server.ts.js'))
			},
			{
				id: "/format-test",
				pattern: /^\/format-test\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 5 },
				endpoint: null
			},
			{
				id: "/plan",
				pattern: /^\/plan\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 6 },
				endpoint: null
			},
			{
				id: "/recipes/[id]",
				pattern: /^\/recipes\/([^/]+?)\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 7 },
				endpoint: null
			},
			{
				id: "/recipes/[id]/edit",
				pattern: /^\/recipes\/([^/]+?)\/edit\/?$/,
				params: [{"name":"id","optional":false,"rest":false,"chained":false}],
				page: { layouts: [0,], errors: [1,], leaf: 8 },
				endpoint: null
			},
			{
				id: "/shop",
				pattern: /^\/shop\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 9 },
				endpoint: null
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

export const prerendered = new Set([]);

export const base_path = "/protected/meals";
