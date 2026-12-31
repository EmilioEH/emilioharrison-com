
// this file is generated — do not edit it


/// <reference types="@sveltejs/kit" />

/**
 * This module provides access to environment variables that are injected _statically_ into your bundle at build time and are limited to _private_ access.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Static environment variables are [loaded by Vite](https://vitejs.dev/guide/env-and-mode.html#env-files) from `.env` files and `process.env` at build time and then statically injected into your bundle at build time, enabling optimisations like dead code elimination.
 * 
 * **_Private_ access:**
 * 
 * - This module cannot be imported into client-side code
 * - This module only includes variables that _do not_ begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) _and do_ start with [`config.kit.env.privatePrefix`](https://svelte.dev/docs/kit/configuration#env) (if configured)
 * 
 * For example, given the following build time environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { ENVIRONMENT, PUBLIC_BASE_URL } from '$env/static/private';
 * 
 * console.log(ENVIRONMENT); // => "production"
 * console.log(PUBLIC_BASE_URL); // => throws error during build
 * ```
 * 
 * The above values will be the same _even if_ different values for `ENVIRONMENT` or `PUBLIC_BASE_URL` are set at runtime, as they are statically replaced in your code with their build time values.
 */
declare module '$env/static/private' {
	export const SVELTEKIT_FORK: string;
	export const NODE_ENV: string;
	export const CLAUDE_CODE_SUPPRESS_SESSION_ATTRIBUTION: string;
	export const CARGO_HTTP_CAINFO: string;
	export const BUN_TLS_EXTRA_DISTRUSTED_KEYS: string;
	export const CCR_REPLY_STOP_HOOK_HOLDING_TOOL: string;
	export const npm_command: string;
	export const CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH: string;
	export const MCP_TIMEOUT: string;
	export const MATPLOTLIBRC: string;
	export const USE_SHTTP_MCP: string;
	export const ANGLE_FEATURE_OVERRIDES_DISABLED: string;
	export const npm_config_global_prefix: string;
	export const CLAUDE_CODE_EXECPATH: string;
	export const DISABLE_AUTOUPDATER: string;
	export const CLAUDE_CODE_STARTER_READS_FOLDER_SETTINGS: string;
	export const JAVA_HOME: string;
	export const npm_config_globalconfig: string;
	export const RUSTUP_DOWNLOAD_TIMEOUT: string;
	export const CLOUDSDK_PROXY_PORT: string;
	export const CLAUDE_CODE_HIDE_REPLY_SERVER_NAME: string;
	export const CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS: string;
	export const CLOUDSDK_PROXY_ADDRESS: string;
	export const CLAUDECODE: string;
	export const GIT_CONFIG_KEY_1: string;
	export const AWS_SECRET_ACCESS_KEY: string;
	export const CLAUDE_CODE_SESSION_ID: string;
	export const CLAUDE_CODE_CCR_SURFACE: string;
	export const CLAUDE_CODE_PERSONS_COREDUMP_FILTER: string;
	export const AWS_ACCESS_KEY_ID: string;
	export const GIT_TERMINAL_PROMPT: string;
	export const NODE_PATH: string;
	export const XDG_DATA_DIRS: string;
	export const CLAUDE_CHROME_PERMISSION_MODE: string;
	export const CLAUDE_CODE_RETRY_WATCHDOG: string;
	export const CLAUDE_CODE_REQUIRED_PLUGINS_HOLD: string;
	export const CLAUDE_CODE_MESSAGING_SOCKET: string;
	export const HTTPLIB2_CA_CERTS: string;
	export const CCR_UPSTREAM_PROXY_ENABLED: string;
	export const CLAUDE_CODE_AUTOMODE_PLUS_PLUS: string;
	export const TMP: string;
	export const ELECTRON_GET_USE_PROXY: string;
	export const SBX_TELEMETRY_SOCKET: string;
	export const CLAUDE_CODE_BG_TASKS_REPORT_RUNNING: string;
	export const CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: string;
	export const CLAUDE_PID: string;
	export const CLAUDE_CODE_AUTO_MODE_HARDENED_MODELS: string;
	export const CLAUDE_CODE_DIAGNOSTICS_FILE: string;
	export const CLAUDE_CODE_PROXY_RESOLVES_HOSTS: string;
	export const CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST: string;
	export const TRACEPARENT: string;
	export const CLAUDE_EFFORT: string;
	export const GIT_CONFIG_VALUE_2: string;
	export const npm_config_init_module: string;
	export const CCR_AUTO_MODE_ENVIRONMENT: string;
	export const YARN_NETWORK_CONCURRENCY: string;
	export const NIX_PROFILES: string;
	export const CLAUDE_CODE_JIT_POLICY_AFTER_STARTUP: string;
	export const JAVA_TOOL_OPTIONS: string;
	export const npm_config_user_agent: string;
	export const NODE_OPTIONS: string;
	export const CCR_REPLY_STOP_HOOK_LOCAL_CAP: string;
	export const CLAUDE_CODE_SYNC_PLUGINS: string;
	export const npm_lifecycle_event: string;
	export const PLAYWRIGHT_DOWNLOAD_HOST: string;
	export const PYTHONUNBUFFERED: string;
	export const CLAUDE_CODE_CHROME_SIDE_PANEL: string;
	export const CLAUDE_CODE_CONTAINER_ID: string;
	export const ANGLE_FEATURE_OVERRIDES_ENABLED: string;
	export const AI_AGENT: string;
	export const PIP_CERT: string;
	export const npm_lifecycle_script: string;
	export const CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK: string;
	export const CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE: string;
	export const npm_package_json: string;
	export const CLAUDE_CODE_POST_FOR_SESSION_INGRESS_V2: string;
	export const HOME: string;
	export const CLAUDE_ADDITIONAL_DIRECTORIES: string;
	export const CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: string;
	export const CLAUDE_CODE_CHILD_SESSION: string;
	export const CCR_AGENT_PROXY_CA_WATCH_ENABLED: string;
	export const GIT_CONFIG_COUNT: string;
	export const CLAUDE_CODE_ENABLE_REMOTE_RECAP: string;
	export const PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: string;
	export const SHLVL: string;
	export const GH_TOKEN: string;
	export const EDITOR: string;
	export const CLAUDE_CODE_ELEGANT_MEADOW: string;
	export const CLOUDSDK_CORE_CUSTOM_CA_CERTS_FILE: string;
	export const DEBIAN_FRONTEND: string;
	export const npm_node_execpath: string;
	export const PWD: string;
	export const CLAUDE_CODE_SESSION_OWNER: string;
	export const NODE_EXTRA_CA_CERTS: string;
	export const CLAUDE_CODE_MESSAGING_TOKEN: string;
	export const GIT_ASKPASS: string;
	export const CLAUDE_CODE_TERMINAL_MCP_TOOLS: string;
	export const CCR_REPLY_STOP_HOOK_REASON: string;
	export const OLDPWD: string;
	export const GLOBAL_AGENT_NO_PROXY: string;
	export const CURL_CA_BUNDLE: string;
	export const IS_SANDBOX: string;
	export const SESSION_INGRESS_URL: string;
	export const PLAYWRIGHT_FIREFOX_POLICIES_JSON: string;
	export const CLAUDE_CODE_MCP_SERVE_TOOL_OUTPUT: string;
	export const CLAUDE_CODE_REMOTE_SEND_KEEPALIVES: string;
	export const NO_PROXY: string;
	export const CLAUDE_CODE_ENABLE_CFC: string;
	export const CLAUDE_CODE_DEBUG: string;
	export const npm_config_prefix: string;
	export const AUTOPATCH_ENABLE_ASIMOV: string;
	export const UV_NATIVE_TLS: string;
	export const GRPC_DEFAULT_SSL_ROOTS_FILE_PATH: string;
	export const ANTHROPIC_BASE_URL: string;
	export const NPM_CONFIG_USERCONFIG: string;
	export const SHELL: string;
	export const CLAUDE_CODE_COORDINATOR_EXTRA_TOOLS: string;
	export const GLOBAL_AGENT_HTTPS_PROXY: string;
	export const no_proxy: string;
	export const CLAUDE_CODE_SILENT_TURN_REMINDER: string;
	export const BUN_FEATURE_FLAG_DISABLE_STANDALONE_MADVISE: string;
	export const PATH: string;
	export const HTTPS_PROXY: string;
	export const CLAUDE_CODE_SUBAGENT_NO_SMALL_MODELS: string;
	export const CCR_AGENT_PROXY_ENABLED: string;
	export const PIP_CONFIG_FILE: string;
	export const CLAUDE_CODE_GZIP_REQUEST_BODIES: string;
	export const CCR_AUTO_MODE_ALLOW: string;
	export const CLAUDE_CODE_SYNC_SKILLS: string;
	export const CLAUDE_CODE_ORGANIZATION_UUID: string;
	export const CLAUDE_AFTER_LAST_COMPACT: string;
	export const GITHUB_TOKEN: string;
	export const CCR_AUTO_MODE_USER_ENV_KEYS_FACT: string;
	export const ENVRUNNER_SKIP_ACK: string;
	export const CLAUDE_CODE_ENTRYPOINT: string;
	export const ENV_MANAGER_ENABLE_DIAG_LOGS: string;
	export const __ETC_PROFILE_NIX_SOURCED: string;
	export const NIX_SSL_CERT_FILE: string;
	export const _: string;
	export const CLAUDE_CODE_REMOTE: string;
	export const CCR_OPUS_REMINDER_HOOK_BODY: string;
	export const CLAUDE_CODE_NONSTREAMING_TIMEOUT_RETRIES: string;
	export const CLOUDSDK_AUTH_ACCESS_TOKEN: string;
	export const DOCKER_HTTPS_PROXY: string;
	export const BUN_INSTALL: string;
	export const npm_execpath: string;
	export const CLAUDE_AUTO_BACKGROUND_TASKS: string;
	export const SSL_CERT_FILE: string;
	export const HEX_CACERTS_PATH: string;
	export const SKIP_PLUGIN_MARKETPLACE: string;
	export const GH_NO_UPDATE_NOTIFIER: string;
	export const CLAUDE_CODE_AUTO_MODE_EXTERNAL_PERMISSIONS: string;
	export const RBENV_ROOT: string;
	export const CLAUDE_CODE_IGNORE_PERSISTED_TRUST: string;
	export const CLAUDE_CODE_AUTO_MODE_TIER: string;
	export const DOCUMENTS_MCP_SCRATCH_ROOT: string;
	export const CLAUDE_CODE_CHILD_NOTES_DIR: string;
	export const CLAUDE_CODE_AUTO_COMPACT_WINDOW: string;
	export const npm_config_https_proxy: string;
	export const AWS_CA_BUNDLE: string;
	export const CLAUDE_CODE_RETRY_WATCHDOG_END_AT_ADMIN_LIMIT: string;
	export const DENO_CERT: string;
	export const CLAUDE_CODE_DISABLE_BUILTIN_ANTMCP: string;
	export const ORT_DISABLE_TELEMETRY: string;
	export const CLAUDE_CODE_REMOTE_SESSION_ID: string;
	export const USE_BUILTIN_RIPGREP: string;
	export const CCR_REPLY_STOP_HOOK_TERMINAL_TOOLS: string;
	export const COLOR: string;
	export const CLOUDSDK_PROXY_TYPE: string;
	export const CLAUDE_CODE_SYNC_PLUGIN_INSTALL_TIMEOUT_MS: string;
	export const GIT_SSL_CAINFO: string;
	export const CLAUDE_CODE_SYNC_PLUGINS_DOWNLOAD_CONCURRENCY: string;
	export const SYSTEM_REMINDER_MEMORY_CONTEXT: string;
	export const RUSTUP_HOME: string;
	export const CLAUDE_CODE_MCP_SERVE_CHILD: string;
	export const npm_config_noproxy: string;
	export const PLAYWRIGHT_BROWSERS_PATH: string;
	export const MAX_MCP_OUTPUT_TOKENS: string;
	export const TMPDIR: string;
	export const API_TIMEOUT_MS: string;
	export const CLAUDE_CODE_REMOTE_HERMETIC_MODE: string;
	export const GIT_CONFIG_VALUE_0: string;
	export const https_proxy: string;
	export const GCM_INTERACTIVE: string;
	export const CCR_SETTINGS_JSON_OVERLAY: string;
	export const CCR_BRANCH_FETCH_LIMIT: string;
	export const INIT_CWD: string;
	export const CLAUDE_CODE_HIDE_SETTINGS_HINT: string;
	export const CCR_PERMISSION_ASK_TOOLS: string;
	export const TEMP: string;
	export const FSSPEC_GCS: string;
	export const GIT_EDITOR: string;
	export const CCR_SESSION_PROFILE: string;
	export const npm_config_npm_version: string;
	export const npm_config_cache: string;
	export const NODE: string;
	export const TERM: string;
	export const CCR_UNFINISHED_SETUP_REDO: string;
	export const NoDefaultCurrentDirectoryInExePath: string;
	export const CLAUDE_CODE_DISABLE_AUTO_MEMORY: string;
	export const NVM_INSTALL_LOCK_STALE: string;
	export const CLAUDE_CODE_SYNC_SESSION_REFS: string;
	export const CLAUDE_CODE_VERSION: string;
	export const YARN_HTTPS_PROXY: string;
	export const CLAUDE_CODE_ACCOUNT_UUID: string;
	export const CLAUDE_CODE_DISABLE_FAST_MODE: string;
	export const CCR_OTLP_METRICS_INTERVAL_S: string;
	export const CLAUDE_ENABLE_STREAM_WATCHDOG: string;
	export const CCR_EGRESS_GATEWAY_ENABLED: string;
	export const CLAUDE_CODE_PLUGIN_SEED_DIR: string;
	export const CLAUDE_CODE_SESSION_ATTENDED: string;
	export const MCP_TOOL_TIMEOUT: string;
	export const MCP_CONNECTION_NONBLOCKING: string;
	export const npm_config_node_gyp: string;
	export const DENO_TLS_CA_STORE: string;
	export const CLAUDE_CODE_INCLUDE_PARTIAL_MESSAGES: string;
	export const CCR_AUTO_MODE_SOFT_DENY: string;
	export const GIT_CONFIG_VALUE_1: string;
	export const GIT_CONFIG_KEY_0: string;
	export const BUN_OPTIONS: string;
	export const CLAUDE_CODE_HOST_AUTO_COMPACT_WINDOW: string;
	export const CCR_ENABLE_TRACING: string;
	export const REQUESTS_CA_BUNDLE: string;
	export const npm_config_local_prefix: string;
	export const npm_package_name: string;
	export const GIT_CONFIG_KEY_2: string;
	export const COREPACK_ENABLE_AUTO_PIN: string;
}

/**
 * This module provides access to environment variables that are injected _statically_ into your bundle at build time and are _publicly_ accessible.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Static environment variables are [loaded by Vite](https://vitejs.dev/guide/env-and-mode.html#env-files) from `.env` files and `process.env` at build time and then statically injected into your bundle at build time, enabling optimisations like dead code elimination.
 * 
 * **_Public_ access:**
 * 
 * - This module _can_ be imported into client-side code
 * - **Only** variables that begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) (which defaults to `PUBLIC_`) are included
 * 
 * For example, given the following build time environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { ENVIRONMENT, PUBLIC_BASE_URL } from '$env/static/public';
 * 
 * console.log(ENVIRONMENT); // => throws error during build
 * console.log(PUBLIC_BASE_URL); // => "http://site.com"
 * ```
 * 
 * The above values will be the same _even if_ different values for `ENVIRONMENT` or `PUBLIC_BASE_URL` are set at runtime, as they are statically replaced in your code with their build time values.
 */
declare module '$env/static/public' {
	
}

/**
 * This module provides access to environment variables set _dynamically_ at runtime and that are limited to _private_ access.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Dynamic environment variables are defined by the platform you're running on. For example if you're using [`adapter-node`](https://github.com/sveltejs/kit/tree/main/packages/adapter-node) (or running [`vite preview`](https://svelte.dev/docs/kit/cli)), this is equivalent to `process.env`.
 * 
 * **_Private_ access:**
 * 
 * - This module cannot be imported into client-side code
 * - This module includes variables that _do not_ begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) _and do_ start with [`config.kit.env.privatePrefix`](https://svelte.dev/docs/kit/configuration#env) (if configured)
 * 
 * > [!NOTE] In `dev`, `$env/dynamic` includes environment variables from `.env`. In `prod`, this behavior will depend on your adapter.
 * 
 * > [!NOTE] To get correct types, environment variables referenced in your code should be declared (for example in an `.env` file), even if they don't have a value until the app is deployed:
 * >
 * > ```env
 * > MY_FEATURE_FLAG=
 * > ```
 * >
 * > You can override `.env` values from the command line like so:
 * >
 * > ```sh
 * > MY_FEATURE_FLAG="enabled" npm run dev
 * > ```
 * 
 * For example, given the following runtime environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://site.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { env } from '$env/dynamic/private';
 * 
 * console.log(env.ENVIRONMENT); // => "production"
 * console.log(env.PUBLIC_BASE_URL); // => undefined
 * ```
 */
declare module '$env/dynamic/private' {
	export const env: {
		SVELTEKIT_FORK: string;
		NODE_ENV: string;
		CLAUDE_CODE_SUPPRESS_SESSION_ATTRIBUTION: string;
		CARGO_HTTP_CAINFO: string;
		BUN_TLS_EXTRA_DISTRUSTED_KEYS: string;
		CCR_REPLY_STOP_HOOK_HOLDING_TOOL: string;
		npm_command: string;
		CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH: string;
		MCP_TIMEOUT: string;
		MATPLOTLIBRC: string;
		USE_SHTTP_MCP: string;
		ANGLE_FEATURE_OVERRIDES_DISABLED: string;
		npm_config_global_prefix: string;
		CLAUDE_CODE_EXECPATH: string;
		DISABLE_AUTOUPDATER: string;
		CLAUDE_CODE_STARTER_READS_FOLDER_SETTINGS: string;
		JAVA_HOME: string;
		npm_config_globalconfig: string;
		RUSTUP_DOWNLOAD_TIMEOUT: string;
		CLOUDSDK_PROXY_PORT: string;
		CLAUDE_CODE_HIDE_REPLY_SERVER_NAME: string;
		CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS: string;
		CLOUDSDK_PROXY_ADDRESS: string;
		CLAUDECODE: string;
		GIT_CONFIG_KEY_1: string;
		AWS_SECRET_ACCESS_KEY: string;
		CLAUDE_CODE_SESSION_ID: string;
		CLAUDE_CODE_CCR_SURFACE: string;
		CLAUDE_CODE_PERSONS_COREDUMP_FILTER: string;
		AWS_ACCESS_KEY_ID: string;
		GIT_TERMINAL_PROMPT: string;
		NODE_PATH: string;
		XDG_DATA_DIRS: string;
		CLAUDE_CHROME_PERMISSION_MODE: string;
		CLAUDE_CODE_RETRY_WATCHDOG: string;
		CLAUDE_CODE_REQUIRED_PLUGINS_HOLD: string;
		CLAUDE_CODE_MESSAGING_SOCKET: string;
		HTTPLIB2_CA_CERTS: string;
		CCR_UPSTREAM_PROXY_ENABLED: string;
		CLAUDE_CODE_AUTOMODE_PLUS_PLUS: string;
		TMP: string;
		ELECTRON_GET_USE_PROXY: string;
		SBX_TELEMETRY_SOCKET: string;
		CLAUDE_CODE_BG_TASKS_REPORT_RUNNING: string;
		CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: string;
		CLAUDE_PID: string;
		CLAUDE_CODE_AUTO_MODE_HARDENED_MODELS: string;
		CLAUDE_CODE_DIAGNOSTICS_FILE: string;
		CLAUDE_CODE_PROXY_RESOLVES_HOSTS: string;
		CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST: string;
		TRACEPARENT: string;
		CLAUDE_EFFORT: string;
		GIT_CONFIG_VALUE_2: string;
		npm_config_init_module: string;
		CCR_AUTO_MODE_ENVIRONMENT: string;
		YARN_NETWORK_CONCURRENCY: string;
		NIX_PROFILES: string;
		CLAUDE_CODE_JIT_POLICY_AFTER_STARTUP: string;
		JAVA_TOOL_OPTIONS: string;
		npm_config_user_agent: string;
		NODE_OPTIONS: string;
		CCR_REPLY_STOP_HOOK_LOCAL_CAP: string;
		CLAUDE_CODE_SYNC_PLUGINS: string;
		npm_lifecycle_event: string;
		PLAYWRIGHT_DOWNLOAD_HOST: string;
		PYTHONUNBUFFERED: string;
		CLAUDE_CODE_CHROME_SIDE_PANEL: string;
		CLAUDE_CODE_CONTAINER_ID: string;
		ANGLE_FEATURE_OVERRIDES_ENABLED: string;
		AI_AGENT: string;
		PIP_CERT: string;
		npm_lifecycle_script: string;
		CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK: string;
		CLAUDE_CODE_REMOTE_ENVIRONMENT_TYPE: string;
		npm_package_json: string;
		CLAUDE_CODE_POST_FOR_SESSION_INGRESS_V2: string;
		HOME: string;
		CLAUDE_ADDITIONAL_DIRECTORIES: string;
		CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: string;
		CLAUDE_CODE_CHILD_SESSION: string;
		CCR_AGENT_PROXY_CA_WATCH_ENABLED: string;
		GIT_CONFIG_COUNT: string;
		CLAUDE_CODE_ENABLE_REMOTE_RECAP: string;
		PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: string;
		SHLVL: string;
		GH_TOKEN: string;
		EDITOR: string;
		CLAUDE_CODE_ELEGANT_MEADOW: string;
		CLOUDSDK_CORE_CUSTOM_CA_CERTS_FILE: string;
		DEBIAN_FRONTEND: string;
		npm_node_execpath: string;
		PWD: string;
		CLAUDE_CODE_SESSION_OWNER: string;
		NODE_EXTRA_CA_CERTS: string;
		CLAUDE_CODE_MESSAGING_TOKEN: string;
		GIT_ASKPASS: string;
		CLAUDE_CODE_TERMINAL_MCP_TOOLS: string;
		CCR_REPLY_STOP_HOOK_REASON: string;
		OLDPWD: string;
		GLOBAL_AGENT_NO_PROXY: string;
		CURL_CA_BUNDLE: string;
		IS_SANDBOX: string;
		SESSION_INGRESS_URL: string;
		PLAYWRIGHT_FIREFOX_POLICIES_JSON: string;
		CLAUDE_CODE_MCP_SERVE_TOOL_OUTPUT: string;
		CLAUDE_CODE_REMOTE_SEND_KEEPALIVES: string;
		NO_PROXY: string;
		CLAUDE_CODE_ENABLE_CFC: string;
		CLAUDE_CODE_DEBUG: string;
		npm_config_prefix: string;
		AUTOPATCH_ENABLE_ASIMOV: string;
		UV_NATIVE_TLS: string;
		GRPC_DEFAULT_SSL_ROOTS_FILE_PATH: string;
		ANTHROPIC_BASE_URL: string;
		NPM_CONFIG_USERCONFIG: string;
		SHELL: string;
		CLAUDE_CODE_COORDINATOR_EXTRA_TOOLS: string;
		GLOBAL_AGENT_HTTPS_PROXY: string;
		no_proxy: string;
		CLAUDE_CODE_SILENT_TURN_REMINDER: string;
		BUN_FEATURE_FLAG_DISABLE_STANDALONE_MADVISE: string;
		PATH: string;
		HTTPS_PROXY: string;
		CLAUDE_CODE_SUBAGENT_NO_SMALL_MODELS: string;
		CCR_AGENT_PROXY_ENABLED: string;
		PIP_CONFIG_FILE: string;
		CLAUDE_CODE_GZIP_REQUEST_BODIES: string;
		CCR_AUTO_MODE_ALLOW: string;
		CLAUDE_CODE_SYNC_SKILLS: string;
		CLAUDE_CODE_ORGANIZATION_UUID: string;
		CLAUDE_AFTER_LAST_COMPACT: string;
		GITHUB_TOKEN: string;
		CCR_AUTO_MODE_USER_ENV_KEYS_FACT: string;
		ENVRUNNER_SKIP_ACK: string;
		CLAUDE_CODE_ENTRYPOINT: string;
		ENV_MANAGER_ENABLE_DIAG_LOGS: string;
		__ETC_PROFILE_NIX_SOURCED: string;
		NIX_SSL_CERT_FILE: string;
		_: string;
		CLAUDE_CODE_REMOTE: string;
		CCR_OPUS_REMINDER_HOOK_BODY: string;
		CLAUDE_CODE_NONSTREAMING_TIMEOUT_RETRIES: string;
		CLOUDSDK_AUTH_ACCESS_TOKEN: string;
		DOCKER_HTTPS_PROXY: string;
		BUN_INSTALL: string;
		npm_execpath: string;
		CLAUDE_AUTO_BACKGROUND_TASKS: string;
		SSL_CERT_FILE: string;
		HEX_CACERTS_PATH: string;
		SKIP_PLUGIN_MARKETPLACE: string;
		GH_NO_UPDATE_NOTIFIER: string;
		CLAUDE_CODE_AUTO_MODE_EXTERNAL_PERMISSIONS: string;
		RBENV_ROOT: string;
		CLAUDE_CODE_IGNORE_PERSISTED_TRUST: string;
		CLAUDE_CODE_AUTO_MODE_TIER: string;
		DOCUMENTS_MCP_SCRATCH_ROOT: string;
		CLAUDE_CODE_CHILD_NOTES_DIR: string;
		CLAUDE_CODE_AUTO_COMPACT_WINDOW: string;
		npm_config_https_proxy: string;
		AWS_CA_BUNDLE: string;
		CLAUDE_CODE_RETRY_WATCHDOG_END_AT_ADMIN_LIMIT: string;
		DENO_CERT: string;
		CLAUDE_CODE_DISABLE_BUILTIN_ANTMCP: string;
		ORT_DISABLE_TELEMETRY: string;
		CLAUDE_CODE_REMOTE_SESSION_ID: string;
		USE_BUILTIN_RIPGREP: string;
		CCR_REPLY_STOP_HOOK_TERMINAL_TOOLS: string;
		COLOR: string;
		CLOUDSDK_PROXY_TYPE: string;
		CLAUDE_CODE_SYNC_PLUGIN_INSTALL_TIMEOUT_MS: string;
		GIT_SSL_CAINFO: string;
		CLAUDE_CODE_SYNC_PLUGINS_DOWNLOAD_CONCURRENCY: string;
		SYSTEM_REMINDER_MEMORY_CONTEXT: string;
		RUSTUP_HOME: string;
		CLAUDE_CODE_MCP_SERVE_CHILD: string;
		npm_config_noproxy: string;
		PLAYWRIGHT_BROWSERS_PATH: string;
		MAX_MCP_OUTPUT_TOKENS: string;
		TMPDIR: string;
		API_TIMEOUT_MS: string;
		CLAUDE_CODE_REMOTE_HERMETIC_MODE: string;
		GIT_CONFIG_VALUE_0: string;
		https_proxy: string;
		GCM_INTERACTIVE: string;
		CCR_SETTINGS_JSON_OVERLAY: string;
		CCR_BRANCH_FETCH_LIMIT: string;
		INIT_CWD: string;
		CLAUDE_CODE_HIDE_SETTINGS_HINT: string;
		CCR_PERMISSION_ASK_TOOLS: string;
		TEMP: string;
		FSSPEC_GCS: string;
		GIT_EDITOR: string;
		CCR_SESSION_PROFILE: string;
		npm_config_npm_version: string;
		npm_config_cache: string;
		NODE: string;
		TERM: string;
		CCR_UNFINISHED_SETUP_REDO: string;
		NoDefaultCurrentDirectoryInExePath: string;
		CLAUDE_CODE_DISABLE_AUTO_MEMORY: string;
		NVM_INSTALL_LOCK_STALE: string;
		CLAUDE_CODE_SYNC_SESSION_REFS: string;
		CLAUDE_CODE_VERSION: string;
		YARN_HTTPS_PROXY: string;
		CLAUDE_CODE_ACCOUNT_UUID: string;
		CLAUDE_CODE_DISABLE_FAST_MODE: string;
		CCR_OTLP_METRICS_INTERVAL_S: string;
		CLAUDE_ENABLE_STREAM_WATCHDOG: string;
		CCR_EGRESS_GATEWAY_ENABLED: string;
		CLAUDE_CODE_PLUGIN_SEED_DIR: string;
		CLAUDE_CODE_SESSION_ATTENDED: string;
		MCP_TOOL_TIMEOUT: string;
		MCP_CONNECTION_NONBLOCKING: string;
		npm_config_node_gyp: string;
		DENO_TLS_CA_STORE: string;
		CLAUDE_CODE_INCLUDE_PARTIAL_MESSAGES: string;
		CCR_AUTO_MODE_SOFT_DENY: string;
		GIT_CONFIG_VALUE_1: string;
		GIT_CONFIG_KEY_0: string;
		BUN_OPTIONS: string;
		CLAUDE_CODE_HOST_AUTO_COMPACT_WINDOW: string;
		CCR_ENABLE_TRACING: string;
		REQUESTS_CA_BUNDLE: string;
		npm_config_local_prefix: string;
		npm_package_name: string;
		GIT_CONFIG_KEY_2: string;
		COREPACK_ENABLE_AUTO_PIN: string;
		[key: `PUBLIC_${string}`]: undefined;
		[key: `${string}`]: string | undefined;
	}
}

/**
 * This module provides access to environment variables set _dynamically_ at runtime and that are _publicly_ accessible.
 * 
 * |         | Runtime                                                                    | Build time                                                               |
 * | ------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
 * | Private | [`$env/dynamic/private`](https://svelte.dev/docs/kit/$env-dynamic-private) | [`$env/static/private`](https://svelte.dev/docs/kit/$env-static-private) |
 * | Public  | [`$env/dynamic/public`](https://svelte.dev/docs/kit/$env-dynamic-public)   | [`$env/static/public`](https://svelte.dev/docs/kit/$env-static-public)   |
 * 
 * Dynamic environment variables are defined by the platform you're running on. For example if you're using [`adapter-node`](https://github.com/sveltejs/kit/tree/main/packages/adapter-node) (or running [`vite preview`](https://svelte.dev/docs/kit/cli)), this is equivalent to `process.env`.
 * 
 * **_Public_ access:**
 * 
 * - This module _can_ be imported into client-side code
 * - **Only** variables that begin with [`config.kit.env.publicPrefix`](https://svelte.dev/docs/kit/configuration#env) (which defaults to `PUBLIC_`) are included
 * 
 * > [!NOTE] In `dev`, `$env/dynamic` includes environment variables from `.env`. In `prod`, this behavior will depend on your adapter.
 * 
 * > [!NOTE] To get correct types, environment variables referenced in your code should be declared (for example in an `.env` file), even if they don't have a value until the app is deployed:
 * >
 * > ```env
 * > MY_FEATURE_FLAG=
 * > ```
 * >
 * > You can override `.env` values from the command line like so:
 * >
 * > ```sh
 * > MY_FEATURE_FLAG="enabled" npm run dev
 * > ```
 * 
 * For example, given the following runtime environment:
 * 
 * ```env
 * ENVIRONMENT=production
 * PUBLIC_BASE_URL=http://example.com
 * ```
 * 
 * With the default `publicPrefix` and `privatePrefix`:
 * 
 * ```ts
 * import { env } from '$env/dynamic/public';
 * console.log(env.ENVIRONMENT); // => undefined, not public
 * console.log(env.PUBLIC_BASE_URL); // => "http://example.com"
 * ```
 * 
 * ```
 * 
 * ```
 */
declare module '$env/dynamic/public' {
	export const env: {
		[key: `PUBLIC_${string}`]: string | undefined;
	}
}
