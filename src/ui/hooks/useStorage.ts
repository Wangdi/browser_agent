import { useState, useEffect, useCallback } from 'react';

export function useStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  // Load initial value
  useEffect(() => {
    chrome.storage.local.get(key, (result) => {
      if (result[key] !== undefined) {
        setStoredValue(result[key] as T);
      }
    });

    // Listen for changes
    const listener = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[key] && changes[key].newValue !== undefined) {
        setStoredValue(changes[key].newValue as T);
      }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, [key]);

  const setValue = useCallback(
    (value: T) => {
      setStoredValue(value);
      chrome.storage.local.set({ [key]: value });
    },
    [key]
  );

  return [storedValue, setValue];
}
