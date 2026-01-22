import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';
import * as schema from './schema';

// Tên database file sẽ được lưu trong thư mục data của app
const DATABASE_NAME = 'foodbuddy.db';

// Mở database synchronously
// Helper to safely open DB (prevents SSR crashes on web)
const getDb = () => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
        return {
            transaction: async (cb: any) => cb({
                execute: async () => [],
                executeSql: async () => [],
            }),
            execAsync: async () => [],
            runAsync: async () => ({ lastInsertRowId: 0, changes: 0 }),
            getFirstAsync: async () => null,
            getAllAsync: async () => [],
            close: async () => { },
        } as any;
    }
    try {
        return openDatabaseSync(DATABASE_NAME);
    } catch (error) {
        console.warn("Error opening database (likely SSR/Web issue):", error);
        // Return a dummy object or null? drizzle will fail.
        // If on web, we might need to handle this differently.
        // For now, let's catch the crash.
        return {
            transaction: async (cb: any) => cb({
                execute: async () => [],
                executeSql: async () => [],
            }),
            execAsync: async () => [],
            runAsync: async () => ({ lastInsertRowId: 0, changes: 0 }),
            getFirstAsync: async () => null,
            getAllAsync: async () => [],
            close: async () => { },
        } as any;
    }
}

export const expoDb = getDb();

// Khởi tạo Drizzle ORM với expo-sqlite
export const db = drizzle(expoDb, { schema });

// Export DATABASE_NAME để có thể dùng ở nơi khác nếu cần
export { DATABASE_NAME };
