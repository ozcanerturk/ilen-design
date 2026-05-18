import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ensureAppCheck } from '../services/firebaseAppCheck';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  // isAdmin: custom claim'den guvenli sekilde okunan admin durumu.
  // Client-side UI kontrolu icin kullanilir.
  // Gercek yetkilendirme guvencesi her zaman Firestore Security Rules'da kalir.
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
    let unsubscribe = () => {};
    let isCancelled = false;

    Promise.all([
      import('firebase/auth'),
      import('../services/firebaseAuth'),
    ]).then(([{ onAuthStateChanged }, { auth }]) => {
      if (isCancelled) return;

      unsubscribe = onAuthStateChanged(auth, async (u) => {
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
                console.warn('App Check admin oturumu icin baslatilamadi:', err);
              }
            }

            setIsAdmin(isAdminUser);
          } catch {
            // Token alinamazsa guvenli taraf: admin degil (false)
            setIsAdmin(false);
          }
        } else {
          setIsAdmin(false);
        }

        setLoading(false);
      });
    }).catch((err) => {
      if (!isCancelled) {
        console.error('Firebase auth baslatilamadi:', err);
        setLoading(false);
      }
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}
