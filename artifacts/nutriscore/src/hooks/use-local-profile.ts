import { useState, useEffect } from 'react';

const PROFILE_KEY = 'nutriscore_profile_id';

export function useLocalProfile() {
  const [profileId, setProfileId] = useState<number | null>(() => {
    const saved = localStorage.getItem(PROFILE_KEY);
    return saved ? parseInt(saved, 10) : null;
  });

  const saveProfileId = (id: number) => {
    localStorage.setItem(PROFILE_KEY, id.toString());
    setProfileId(id);
  };

  const clearProfileId = () => {
    localStorage.removeItem(PROFILE_KEY);
    setProfileId(null);
  };

  return { profileId, saveProfileId, clearProfileId };
}
