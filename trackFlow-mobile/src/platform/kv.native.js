// Text storage by key. On Android: a small SQLite database in the app's private folder.
// It's synchronous like localStorage, so nothing typed can be lost between a change and its save.
import Storage from 'expo-sqlite/kv-store';

export const getItem = (key) => Storage.getItemSync(key);
export const setItem = (key, value) => Storage.setItemSync(key, value);
