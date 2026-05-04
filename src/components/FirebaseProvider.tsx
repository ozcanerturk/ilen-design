import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { ensureAppCheck } from '../services/firebaseAppCheck';
import { auth } from '../services/firebaseAuth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  // isAdmin: custom claim'den güvenli şekilde okunan admin durumu.
  // Client-side UI kontrolü için kullanılır.
  // Gerçek yetkilendirme güvencesi her zaman Firestore Security Rules'da kalır.
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setLoading(true);
      setUser(u);

      if (u) {
        try {
          const tokenResult = await u.getIdTokenResult(false);
          const isAdminUser = tokenResult.claims['admin'] === true;

          if (isAdminUser) {
            try {
              await ensureAppCheck();
            } catch (err) {
              console.warn('App Check admin oturumu için başlatılamadı:', err);
            }
          }

          setIsAdmin(isAdminUser);
        } catch {
          // Token alınamazsa güvenli taraf: admin değil (false)
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }

      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}
