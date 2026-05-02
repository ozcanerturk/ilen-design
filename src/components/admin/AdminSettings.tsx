import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Settings } from 'lucide-react';

export default function AdminSettings() {
  const [navbarTheme, setNavbarTheme] = useState<'light' | 'dark' | 'footer'>('light');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'general'));
        if (docSnap.exists()) {
          setNavbarTheme(docSnap.data().navbarTheme || 'light');
        }
      } catch (err) {
        console.error("Ayarlar yüklenemedi", err);
      }
    };
    loadSettings();
  }, []);

  const handleNavbarThemeChange = async (theme: 'light' | 'dark' | 'footer') => {
    try {
      await setDoc(doc(db, 'settings', 'general'), { navbarTheme: theme, updatedAt: serverTimestamp() }, { merge: true });
      setNavbarTheme(theme);
      alert("Navbar teması başarıyla güncellendi.");
    } catch (err: any) {
      alert("Hata: " + err.message);
    }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden p-6 flex flex-wrap gap-4 items-center">
      <div className="flex items-center gap-2 mr-4">
        <Settings className="w-5 h-5 text-stone-600" />
        <span className="text-sm font-medium text-stone-600">Navbar Teması:</span>
      </div>
      <div className="flex-1 min-w-[200px] max-w-xs">
        <select
          value={navbarTheme}
          onChange={(e) => handleNavbarThemeChange(e.target.value as 'light' | 'dark' | 'footer')}
          className="bg-white border border-stone-200 text-stone-900 text-sm rounded-lg focus:ring-[#D4AF37] focus:border-[#D4AF37] block w-full p-2.5 outline-none shadow-sm cursor-pointer hover:bg-stone-50 transition-colors font-medium"
        >
          <option value="light">Açık (Light)</option>
          <option value="dark">Koyu (Dark)</option>
          <option value="footer">Siyah (Footer)</option>
        </select>
      </div>
    </div>
  );
}
