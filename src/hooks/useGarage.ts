import { useCallback, useEffect, useState } from 'react';
import type {
  GarageCollection,
  GraphicsQualityMode,
  SavedCarConfiguration,
} from '../types/car';

const STORAGE_KEYS = {
  favorites: 'carverse_favorites_v2',
  collections: 'carverse_collections_v2',
  configs: 'carverse_saved_configs_v2',
  graphicsMode: 'carverse_graphics_mode_v2',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useGarage() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.favorites, ['gt-r8-apex'])
  );
  const [collections, setCollections] = useState<GarageCollection[]>(() =>
    readJson<GarageCollection[]>(STORAGE_KEYS.collections, [
      {
        id: 'col-track-icons',
        name: 'Track Icons',
        vehicleIds: ['gt-r8-apex'],
        createdAt: '2026-12-19',
      },
    ])
  );
  const [savedConfigs, setSavedConfigs] = useState<
    Record<string, SavedCarConfiguration>
  >(() => readJson<Record<string, SavedCarConfiguration>>(STORAGE_KEYS.configs, {}));

  const [graphicsMode, setGraphicsModeState] = useState<GraphicsQualityMode>(() =>
    readJson<GraphicsQualityMode>(STORAGE_KEYS.graphicsMode, 'auto')
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.collections, JSON.stringify(collections));
    } catch {
      // Ignore storage quota errors
    }
  }, [collections]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.configs, JSON.stringify(savedConfigs));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedConfigs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.graphicsMode,
        JSON.stringify(graphicsMode)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [graphicsMode]);

  const toggleFavorite = useCallback((vehicleId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  }, []);

  const isFavorite = useCallback(
    (vehicleId: string) => favoriteIds.includes(vehicleId),
    [favoriteIds]
  );

  const createCollection = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCollections((prev) => [
      {
        id: `col-${Date.now()}`,
        name: trimmed,
        vehicleIds: [],
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
  }, []);

  const deleteCollection = useCallback((collectionId: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== collectionId));
  }, []);

  const toggleVehicleInCollection = useCallback(
    (collectionId: string, vehicleId: string) => {
      setCollections((prev) =>
        prev.map((col) => {
          if (col.id !== collectionId) return col;
          const exists = col.vehicleIds.includes(vehicleId);
          return {
            ...col,
            vehicleIds: exists
              ? col.vehicleIds.filter((id) => id !== vehicleId)
              : [...col.vehicleIds, vehicleId],
          };
        })
      );
    },
    []
  );

  const saveConfig = useCallback(
    (vehicleId: string, config: Omit<SavedCarConfiguration, 'savedAt'>) => {
      setSavedConfigs((prev) => ({
        ...prev,
        [vehicleId]: {
          ...config,
          savedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const clearConfig = useCallback((vehicleId: string) => {
    setSavedConfigs((prev) => {
      const next = { ...prev };
      delete next[vehicleId];
      return next;
    });
  }, []);

  return {
    favoriteIds,
    collections,
    savedConfigs,
    graphicsMode,
    setGraphicsMode: setGraphicsModeState,
    toggleFavorite,
    isFavorite,
    createCollection,
    deleteCollection,
    toggleVehicleInCollection,
    saveConfig,
    clearConfig,
  };
}
