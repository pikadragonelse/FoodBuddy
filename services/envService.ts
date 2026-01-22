/**
 * Environment Validation Service
 * 
 * Centralized check for required API keys to prevent silent failures.
 */

const REQUIRED_KEYS = [
    'EXPO_PUBLIC_GEMINI_API_KEY',
    'EXPO_PUBLIC_GOOGLE_MAPS_API_KEY'
];

/**
 * Validates that all critical environment variables are set.
 * Returns true if valid, or logs warnings and returns false if keys are missing.
 */
export const validateEnvironment = (): boolean => {
    const missingKeys = REQUIRED_KEYS.filter(key => !process.env[key]);

    if (missingKeys.length > 0) {
        console.group('⚠️ [ENV] Missing Critical API Keys');
        missingKeys.forEach(key => {
            console.warn(`❌ ${key} is NOT set in .env`);
        });
        console.info('💡 Please check your .env file or environment configuration.');
        console.groupEnd();
        return false;
    }

    console.log('✅ [ENV] All critical API keys are configured.');
    return true;
};
