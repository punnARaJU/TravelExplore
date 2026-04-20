const isNode = typeof window === 'undefined';
const windowObj = isNode ? { localStorage: new Map() } : window;
const storage = windowObj.localStorage;
const APP_STORAGE_PREFIX = 'travel_explore';
const LEGACY_PROVIDER_PREFIX = 'base44';

const toSnakeCase = (str) => {
	return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

const getStorageKeyVariants = (paramName) => {
	const key = toSnakeCase(paramName);
	return [
		`${APP_STORAGE_PREFIX}_${key}`,
		`${LEGACY_PROVIDER_PREFIX}_${key}`
	];
};

const setStoredValue = (paramName, value) => {
	const [primaryKey] = getStorageKeyVariants(paramName);
	storage.setItem(primaryKey, value);
};

const getStoredValue = (paramName) => {
	for (const key of getStorageKeyVariants(paramName)) {
		const value = storage.getItem(key);
		if (value) {
			return value;
		}
	}
	return null;
};

const getEnvValue = (...keys) => {
	for (const key of keys) {
		const value = import.meta.env[key];
		if (value) {
			return value;
		}
	}
	return undefined;
};

const getAppParamValue = (paramName, { defaultValue = undefined, removeFromUrl = false } = {}) => {
	if (isNode) {
		return defaultValue;
	}
	const urlParams = new URLSearchParams(window.location.search);
	const searchParam = urlParams.get(paramName);
	if (removeFromUrl) {
		urlParams.delete(paramName);
		const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""
			}${window.location.hash}`;
		window.history.replaceState({}, document.title, newUrl);
	}
	if (searchParam) {
		setStoredValue(paramName, searchParam);
		return searchParam;
	}
	if (defaultValue) {
		setStoredValue(paramName, defaultValue);
		return defaultValue;
	}
	const storedValue = getStoredValue(paramName);
	if (storedValue) {
		return storedValue;
	}
	return null;
}

const getAppParams = () => {
	if (getAppParamValue("clear_access_token") === 'true') {
		storage.removeItem(`${APP_STORAGE_PREFIX}_access_token`);
		storage.removeItem(`${LEGACY_PROVIDER_PREFIX}_access_token`);
		storage.removeItem('token');
	}
	return {
		appId: getAppParamValue("app_id", {
			defaultValue: getEnvValue('VITE_TRAVEL_EXPLORE_APP_ID', 'VITE_BASE44_APP_ID')
		}),
		token: getAppParamValue("access_token", { removeFromUrl: true }),
		fromUrl: getAppParamValue("from_url", { defaultValue: window.location.href }),
		functionsVersion: getAppParamValue("functions_version", {
			defaultValue: getEnvValue('VITE_TRAVEL_EXPLORE_FUNCTIONS_VERSION', 'VITE_BASE44_FUNCTIONS_VERSION')
		}),
		appBaseUrl: getAppParamValue("app_base_url", {
			defaultValue: getEnvValue('VITE_TRAVEL_EXPLORE_APP_BASE_URL', 'VITE_BASE44_APP_BASE_URL')
		}),
	}
}


export const appParams = {
	...getAppParams()
}
