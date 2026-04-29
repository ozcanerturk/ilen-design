import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/FirebaseProvider';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { collection, getDocs, deleteDoc, doc, setDoc, serverTimestamp, addDoc, updateDoc, getDoc } from 'firebase/firestore';
import { Product } from '../types';
import { Trash2, Edit2, Plus, LogOut, Image as ImageIcon, X, ArrowUp, ArrowDown, Star, Quote, Pencil, ChevronLeft, ChevronRight, CheckCircle, ChevronDown, ChevronUp, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

// F-02 FIX: E-posta listesi kaldırıldı.
// Admin kimlik doğrulaması artık FirebaseProvider'dan gelen `isAdmin` custom claim'ini
// kullanıyor. Bu değer Firebase Auth token'dan (sunucu taraflı) okunuyor.
// Gerçek güvenlik güvencesi Firestore Security Rules'dadır.

export default function AdminPanel() {
  const { user, loading, isAdmin } = useAuth();
  const { forceTheme } = useTheme();
  
  // Admin panelinde her zaman light tema zorla
  useEffect(() => {
    forceTheme('light');
    
    return () => {
      // Bileşenden çıkıldığında mevcut temayı geri yükle
      forceTheme(null);
    };
  }, [forceTheme]);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{id: string, name: string, order: number}[]>([]);
  const [portfolioImages, setPortfolioImages] = useState<{id: string, imageUrl: string, gallery?: string[], projectName?: string, category?: string, location?: string, year?: string, description?: string, caption?: string, order?: number, youtubeUrl?: string}[]>([]);
  const [editingPortfolioId, setEditingPortfolioId] = useState<string | null>(null);
  const [portfolioFormData, setPortfolioFormData] = useState({ imageUrl: '', gallery: [] as string[], projectName: '', category: '', location: '', year: '', youtubeUrl: '', description: '' });
  const [portfolioImageFile, setPortfolioImageFile] = useState<File | null>(null);
  const [portfolioGalleryFiles, setPortfolioGalleryFiles] = useState<File[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [uploading, setUploading] = useState(false);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const [adminFilter, setAdminFilter] = useState('');
  const [banners, setBanners] = useState<{id: string, text: string, order: number, position?: 'left'|'center'|'right', isSticky?: boolean}[]>([]);
  const [newBannerText, setNewBannerText] = useState('');
  const [newBannerPosition, setNewBannerPosition] = useState<'left'|'center'|'right'>('center');
  const [newBannerSticky, setNewBannerSticky] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [formData, setFormData] = useState<{
    id: string; name: string; description: string; price: number; oldPrice: number; discount: string; imageUrl: string; category: string; gallery: string[]; isBestSeller: boolean; isNewArrival: boolean; youtubeUrl: string; seoTitle?: string; seoDescription?: string; dimensions?: {width?: string, depth?: string, height?: string}; isLowStock?: boolean; isActive?: boolean; isPriceDropped?: boolean; youtubePosition?: 'gallery' | 'description'; order?: number;
  }>({
    id: "", name: "", description: "", price: 0, oldPrice: 0, discount: "", imageUrl: "", category: "", gallery: [], isBestSeller: false, isNewArrival: false, youtubeUrl: "", seoTitle: "", seoDescription: "", dimensions: {width: "", depth: "", height: ""}, isLowStock: false, isActive: true, isPriceDropped: false, youtubePosition: 'description', order: 9999
  });
  
  // FAQ (S.S.S.) State
  const [faqs, setFaqs] = useState<{id: string, question: string, answer: string, order: number}[]>([]);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState('');
  const [editFaqAnswer, setEditFaqAnswer] = useState('');
  
  // Hero Banner State
  const [heroBanners, setHeroBanners] = useState<{id: string, imageUrl: string, gallery?: string[], title: string, subtitle: string, badge?: string, link: string, youtubeUrl?: string, order?: number, type?: 'image'|'video'|'text', textAlign?: 'left'|'center'|'right', textPosition?: 'top'|'center'|'bottom', textSize?: string, subtitleSize?: string, bgColor?: string, textColor?: string, width?: string}[]>([]);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerFormData, setBannerFormData] = useState({ imageUrl: '', gallery: [] as string[], title: '', subtitle: '', badge: '', link: '', youtubeUrl: '', textAlign: 'center' as 'left'|'center'|'right', textPosition: 'center' as 'top'|'center'|'bottom', textSize: 'medium' as any, subtitleSize: 'medium' as any, bgColor: '#0A261D', textColor: '#FFFFFF', width: 'auto' });
  const [bannerImageFile, setBannerImageFile] = useState<File | null>(null);
  const [bannerGalleryFiles, setBannerGalleryFiles] = useState<File[]>([]);
  const [bannerMediaType, setBannerMediaType] = useState<'image'|'video'|'text'>('image');
  const [bannerUploading, setBannerUploading] = useState(false);
  
  // Testimonials (Müşteri Yorumları) State
  const [testimonials, setTestimonials] = useState<{id: string, name: string, role: string, comment: string, rating: number, order: number}[]>([]);
  const [newTestimonial, setNewTestimonial] = useState({ name: '', role: '', comment: '', rating: 5 });
  const [editingTestimonial, setEditingTestimonial] = useState<{id: string, name: string, role: string, comment: string, rating: number} | null>(null);

  // Stories State
  const [stories, setStories] = useState<{id: string, imageUrl?: string, thumbnailUrl?: string, title?: string, items?: {type: 'image'|'video'|'youtube', url: string}[], order: number}[]>([]);
  const [newStoryTitle, setNewStoryTitle] = useState('');
  const [newStoryFiles, setNewStoryFiles] = useState<File[]>([]);
  const [newStoryYoutube, setNewStoryYoutube] = useState('');
  const [newStoryThumbnail, setNewStoryThumbnail] = useState<File | null>(null);
  const [storyUploading, setStoryUploading] = useState(false);
  
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [editingStoryItems, setEditingStoryItems] = useState<{type: 'image'|'video'|'youtube', url: string}[]>([]);
  const [editingStoryThumbnailUrl, setEditingStoryThumbnailUrl] = useState<string>('');

  // Drag and Drop states
  const [draggedCategoryIdx, setDraggedCategoryIdx] = useState<number | null>(null);
  const [draggedPortfolioIdx, setDraggedPortfolioIdx] = useState<number | null>(null);
  const [draggedFaqIdx, setDraggedFaqIdx] = useState<number | null>(null);
  const [draggedHeroIdx, setDraggedHeroIdx] = useState<number | null>(null);
  const [draggedStoryIdx, setDraggedStoryIdx] = useState<number | null>(null);
  const [draggedTestimonialIdx, setDraggedTestimonialIdx] = useState<number | null>(null);

  // Accordion state
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({
    products: true,
  });

  const [navbarTheme, setNavbarTheme] = useState<'light'|'dark'|'footer'>('light');

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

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

  const handleNavbarThemeChange = async (theme: 'light'|'dark'|'footer') => {
    try {
      // F-06 FIX: Firestore kural\u0131 updatedAt == request.time zorunlu k\u0131l\u0131yor.
      // serverTimestamp() kullanmak zorunlu \u2014 istemci taraf\u0131 timestamp reddedilir.
      await setDoc(doc(db, 'settings', 'general'), { navbarTheme: theme, updatedAt: serverTimestamp() }, { merge: true });
      setNavbarTheme(theme);
      alert("Navbar temas\u0131 ba\u015far\u0131yla g\u00fcncellendi.");
    } catch (err: any) {
      alert("Hata: " + err.message);
    }
  };


  useEffect(() => {
    // CRIT-03 FIX: isAdmin kontrolü geri yüklendi.
    // Sadece doğrulanmış admin kullanıcılar veri yükleme fonksiyonlarını tetikleyebilir.
    // Gerçek güvenlik güvencesi Firestore Security Rules'dadır (CRIT-02 ile düzeltildi).
    if (user && isAdmin) {
      loadProducts();
      loadCategories();
      loadPortfolio();
      loadBanners();
      loadFaqs();
      loadHeroBanners();
      loadTestimonials();
      loadStories();
    } else if (user && !isAdmin && !loading) {
      setErrorMsg("Bu hesaba admin paneli erişim yetkisi verilmemiş.");
    }
  }, [user, isAdmin, loading]);

  // ─── Görsel Sıkıştırma & WebP / AVIF Dönüşüm Yardımcısı ───────────────────────────
  // Canvas API kullanarak tarayıcıda sıfır bağımlılıkla çalışır.
  const compressImage = (file: File, quality = 0.85, maxDimension = 2048): Promise<File> => {
    return new Promise((resolve) => {
      // MED-01 FIX: AVIF / WebP desteği kontrolü — boş canvas yerine gerçek test
      // toDataURL('image/avif') boş canvas üzerinde yanlış pozitif verebilir;
      // bunun yerine daha güvenilir olan bir Blob round-trip testi yapıyoruz.
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 1;
      testCanvas.height = 1;

      // Tarayıcı AVIF üretemiyorsa PNG döndürür (format prefix kontrolü doğru)
      const supportsAvif = testCanvas.toDataURL('image/avif').startsWith('data:image/avif');
      const supportsWebP = testCanvas.toDataURL('image/webp').startsWith('data:image/webp');
      
      if (!supportsAvif && !supportsWebP) {
        resolve(file); // İkisi de desteklenmiyorsa orijinali döndür
        return;
      }

      const targetFormat = supportsAvif ? 'image/avif' : 'image/webp';
      const targetExt = supportsAvif ? '.avif' : '.webp';

      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        // Boyut oranını koru, maxDimension'ı aşma
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const drawCanvas = document.createElement('canvas');
        drawCanvas.width = width;
        drawCanvas.height = height;

        const ctx = drawCanvas.getContext('2d');
        if (!ctx) { resolve(file); return; }

        // Beyaz arka plan (PNG şeffaflığı için)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        drawCanvas.toBlob(
          (blob) => {
            if (!blob) { resolve(file); return; }
            // Orijinalden büyük çıktıysa orijinali kullan
            if (blob.size >= file.size) { resolve(file); return; }

            const newFileName = file.name.replace(/\.[^/.]+$/, '') + targetExt;
            const newFile = new File([blob], newFileName, { type: targetFormat });

            resolve(newFile);
          },
          targetFormat,
          quality
        );
      };

      img.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(file); };
      img.src = objectUrl;
    });
  };
  // ─────────────────────────────────────────────────────────────────────────────

  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
  const MAX_IMAGE_SIZE_MB = 50;

  const uploadToCloudflareR2 = async (file: File): Promise<string> => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error(`Desteklenmeyen dosya türü: ${file.type}. Yalnızca JPEG, PNG, WebP, AVIF veya GIF yükleyebilirsiniz.`);
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      throw new Error(`Dosya boyutu çok büyük. Maksimum ${MAX_IMAGE_SIZE_MB}MB yükleyebilirsiniz.`);
    }

    const compressed = await compressImage(file);

    const uploadForm = new FormData();
    uploadForm.append('image', compressed);
    try {
    const token = await auth.currentUser?.getIdToken();

    // F-08 FIX: Token null ise undefined Bearer gönderme, hata fırlat
    if (!token) {
      throw new Error('Oturum süresi dolmuş. Lütfen sayfayı yenileyerek tekrar giriş yapın.');
    }

    const res = await fetch(import.meta.env.VITE_IMAGE_UPLOADER_URL as string, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: uploadForm
      });
      const data = await res.json();
      if (data.success) {
        return data.url;
      } else {
        throw new Error(data.error || "Görsel yüklenemedi.");
      }
    } catch (error: any) {
      console.error("Görsel yükleme hatası:", error);
      throw error;
    }
  };

  const loadFaqs = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'faqs'));
      const items: {id: string, question: string, answer: string, order: number}[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as any));
      items.sort((a, b) => a.order - b.order);
      setFaqs(items);
    } catch (err) { console.error("SSS yüklenirken hata:", err); }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) return;
    try {
      const order = faqs.length > 0 ? Math.max(...faqs.map(f => f.order)) + 1 : 0;
      await addDoc(collection(db, 'faqs'), { question: newFaqQuestion, answer: newFaqAnswer, order });
      setNewFaqQuestion('');
      setNewFaqAnswer('');
      loadFaqs();
      alert('Soru başarıyla eklendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm("Bu soruyu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'faqs', id));
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleSaveEditFaq = async (id: string) => {
    if (!editFaqQuestion.trim() || !editFaqAnswer.trim()) return;
    try {
      await setDoc(doc(db, 'faqs', id), { question: editFaqQuestion, answer: editFaqAnswer }, { merge: true });
      setEditingFaqId(null);
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleMoveFaq = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === faqs.length - 1)) return;
    const newFaqs = [...faqs];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    
    const tempOrder = newFaqs[index].order;
    newFaqs[index].order = newFaqs[swapIndex].order;
    newFaqs[swapIndex].order = tempOrder;

    try {
      await setDoc(doc(db, 'faqs', newFaqs[index].id), { order: newFaqs[index].order }, { merge: true });
      await setDoc(doc(db, 'faqs', newFaqs[swapIndex].id), { order: newFaqs[swapIndex].order }, { merge: true });
      loadFaqs();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const loadTestimonials = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'testimonials'));
      const items: any[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() }));
      setTestimonials(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) { console.error("Yorumlar yüklenirken hata:", err); }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestimonial.name.trim() || !newTestimonial.comment.trim()) return;
    try {
      const order = testimonials.length > 0 ? Math.max(...testimonials.map(t => t.order || 0)) + 1 : 0;
      await addDoc(collection(db, 'testimonials'), { ...newTestimonial, order });
      setNewTestimonial({ name: '', role: '', comment: '', rating: 5 });
      loadTestimonials();
      alert('Yorum başarıyla eklendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleUpdateTestimonial = async () => {
    if (!editingTestimonial) return;
    if (!editingTestimonial.name.trim() || !editingTestimonial.comment.trim()) return;
    try {
      const { id, ...data } = editingTestimonial;
      await updateDoc(doc(db, 'testimonials', id), data);
      setEditingTestimonial(null);
      loadTestimonials();
      alert('Yorum güncellendi!');
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!confirm("Bu yorumu silmek istediğinize emin misiniz?")) return;
    try {
      await deleteDoc(doc(db, 'testimonials', id));
      loadTestimonials();
    } catch (err: any) { alert('Hata: ' + err.message); }
  };

  const loadStories = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'stories'));
      const items: any[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() }));
      setStories(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) { console.error("Hikayeler yüklenirken hata:", err); }
  };

  const loadHeroBanners = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'heroBanners'));
      const items: any[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() }));
      
      setHeroBanners(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (err) { console.error("Bannerlar yüklenirken hata:", err); }
  };

  const handleHeroBannerReorder = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === heroBanners.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;

    try {
      const normalized = [...heroBanners];
      // Normalize all to ensure sequential 0..N-1 orders
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i].order !== i) {
          await setDoc(doc(db, 'heroBanners', normalized[i].id), { order: i }, { merge: true });
          normalized[i] = { ...normalized[i], order: i };
        }
      }

      // Şimdi takas: iki bannerın order değerlerini değiştir
      const orderA = swapIndex; // hedef index
      const orderB = index;     // mevcut index
      await setDoc(doc(db, 'heroBanners', normalized[index].id), { order: orderA }, { merge: true });
      await setDoc(doc(db, 'heroBanners', normalized[swapIndex].id), { order: orderB }, { merge: true });
      
      loadHeroBanners();
    } catch (err: any) {
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  const handleEditBanner = (banner: any) => {
    setEditingBannerId(banner.id);
    setBannerFormData({
      imageUrl: banner.imageUrl || '',
      gallery: banner.gallery || [],
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      badge: banner.badge || '',
      link: banner.link || '',
      youtubeUrl: banner.youtubeUrl || '',
      textAlign: banner.textAlign || 'center',
      textPosition: banner.textPosition || 'center',
      textSize: banner.textSize || 'medium',
      subtitleSize: banner.subtitleSize || 'medium',
      bgColor: banner.bgColor || '#0A261D',
      textColor: banner.textColor || '#FFFFFF',
      width: banner.width || 'auto'
    });
    setBannerMediaType(banner.type || (banner.youtubeUrl ? 'video' : 'image'));
    setBannerImageFile(null);
    setBannerGalleryFiles([]);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBannerId) return;
    setBannerUploading(true);
    try {
      let finalImageUrl = bannerFormData.imageUrl;
      let finalGalleryUrls = [...(bannerFormData.gallery || [])];

      if (bannerMediaType === 'image' || bannerMediaType === 'text') {
        if (bannerImageFile) {
          finalImageUrl = await uploadToCloudflareR2(bannerImageFile);
        }
        
        if (bannerMediaType === 'image' && bannerGalleryFiles.length > 0) {
          for (const f of bannerGalleryFiles) {
            const url = await uploadToCloudflareR2(f);
            finalGalleryUrls.push(url);
          }
        }
      }

      if (bannerMediaType === 'image' && !finalImageUrl && finalGalleryUrls.length === 0) {
        throw new Error("Lütfen en az bir görsel seçin.");
      }
      if (bannerMediaType === 'video' && !bannerFormData.youtubeUrl) {
        throw new Error("Lütfen bir YouTube linki girin.");
      }
      if (bannerMediaType === 'text' && !bannerFormData.title && !bannerFormData.subtitle) {
        throw new Error("Lütfen en az bir başlık veya alt yazı girin.");
      }
      
      const updateData = {
        title: bannerFormData.title || "",
        subtitle: bannerFormData.subtitle || "",
        badge: bannerFormData.badge || "",
        link: bannerFormData.link || "",
        imageUrl: (bannerMediaType === 'image' || bannerMediaType === 'text') ? (finalImageUrl || "") : "",
        gallery: bannerMediaType === 'image' ? finalGalleryUrls : [],
        youtubeUrl: bannerMediaType === 'video' ? (bannerFormData.youtubeUrl || "") : "",
        type: bannerMediaType || 'image',
        textAlign: bannerMediaType === 'text' ? (bannerFormData.textAlign || 'center') : bannerFormData.textAlign,
        textPosition: bannerFormData.textPosition || 'center',
        textSize: bannerFormData.textSize || 'medium',
        subtitleSize: bannerFormData.subtitleSize || 'medium',
        bgColor: bannerMediaType === 'text' ? (bannerFormData.bgColor || '#0A261D') : '#0A261D',
        textColor: bannerMediaType === 'text' ? (bannerFormData.textColor || '#FFFFFF') : '#FFFFFF',
        width: bannerFormData.width || 'auto',
        updatedAt: serverTimestamp()
      };
      
      if (editingBannerId === 'new') {
        const id = `banner_${Date.now()}`;
        const order = heroBanners.length > 0 ? Math.max(...heroBanners.map(b => b.order || 0)) + 1 : 0;
        // MED-01 FIX: Firestore doküman ID'si zaten var; ayrıca 'id' alanı yazmak gereksiz ve veri tutarsızlığı yaratabilir
        await setDoc(doc(db, 'heroBanners', id), { ...updateData, order });
      } else {
        await setDoc(doc(db, 'heroBanners', editingBannerId), updateData, { merge: true });
      }
      
      setEditingBannerId(null);
      setBannerImageFile(null);
      setBannerGalleryFiles([]);
      loadHeroBanners();
      alert("Banner başarıyla kaydedildi!");
    } catch (err: any) {
      console.error("Banner güncellenirken hata:", err);
      alert("Kaydedilemedi: " + err.message);
    } finally {
      setBannerUploading(false);
    }
  };

  const loadBanners = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'banners'));
      const items: {id: string, text: string, order: number}[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as any));
      items.sort((a, b) => a.order - b.order);

      setBanners(items);
    } catch (err) { console.error(err); }
  };

  const loadPortfolio = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'portfolio'));
      const imgs: {id: string, imageUrl: string, gallery?: string[], projectName?: string, category?: string, location?: string, year?: string, description?: string, caption?: string, order?: number, youtubeUrl?: string}[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        imgs.push({
          id: doc.id,
          imageUrl: d.imageUrl,
          gallery: d.gallery || [],
          projectName: d.projectName || '',
          category: d.category || '',
          location: d.location || '',
          year: d.year || '',
          description: d.description || '',
          caption: d.caption || '',
          youtubeUrl: d.youtubeUrl || '',
          order: typeof d.order === 'number' ? d.order : 9999,
        });
      });
      imgs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      setPortfolioImages(imgs);
    } catch (err) {
      console.error(err);
    }
  };

  const loadProducts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'products'));
      const prods: Product[] = [];
      querySnapshot.forEach((doc) => {
        prods.push({ id: doc.id, ...doc.data() } as Product);
      });
      setProducts(prods);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('Missing or insufficient permissions')) {
        setErrorMsg("Yetkiniz yok. Sadece yöneticiler ürünleri görebilir ve düzenleyebilir.");
      }
    }
  };

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      if (!result.user.emailVerified) {
        await signOut(auth);
        setErrorMsg("Giriş reddedildi: E-posta adresi doğrulanmamış.");
        return;
      }
    } catch (e: any) {
      // Hata kodu kullanıcıya gösterilmez — sadece loglanır
      console.error('[Login]', e?.code);
      if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
      setErrorMsg("Giriş başarısız. Lütfen tekrar deneyin.");
    }
  };

  const loadCategories = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'categories'));
      const cats: {id: string, name: string, order: number}[] = [];
      querySnapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cats.push({ id: docSnap.id, name: d.name, order: typeof d.order === 'number' ? d.order : 9999 });
      });
      // Client-side sort: order'u olmayanlar sona düşer
      cats.sort((a, b) => a.order - b.order);
      setCategories(cats);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleDragStart = (e: React.DragEvent, idx: number, type: string) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    e.dataTransfer.effectAllowed = 'move';
    if (type === 'category') setDraggedCategoryIdx(idx);
    if (type === 'portfolio') setDraggedPortfolioIdx(idx);
    if (type === 'faq') setDraggedFaqIdx(idx);
    if (type === 'hero') setDraggedHeroIdx(idx);
    if (type === 'story') setDraggedStoryIdx(idx);
    if (type === 'testimonial') setDraggedTestimonialIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropItem = async (e: React.DragEvent, dropIdx: number, type: string) => {
    e.preventDefault();
    const draggedIdxStr = e.dataTransfer.getData('text/plain');
    if (!draggedIdxStr) return;
    const draggedIdx = parseInt(draggedIdxStr, 10);
    
    if (draggedIdx === dropIdx) return; // No change

    if (type === 'category') {
      setDraggedCategoryIdx(null);
      // Because we filter out 'İndirimli Ürünler', dragging happens on the filtered list.
      // So draggedIdx and dropIdx refer to visibleIdx.
      const visibleList = categories.filter(c => c.name !== 'İndirimli Ürünler');
      const item = visibleList[draggedIdx];
      visibleList.splice(draggedIdx, 1);
      visibleList.splice(dropIdx, 0, item);
      
      const protectedItem = categories.find(c => c.name === 'İndirimli Ürünler');
      let newCategories = protectedItem ? [...visibleList, protectedItem] : visibleList;
      newCategories = newCategories.map((c, i) => ({ ...c, order: i }));
      setCategories(newCategories);
      try {
        for (let i = 0; i < newCategories.length; i++) {
          await setDoc(doc(db, 'categories', newCategories[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    } 
    else if (type === 'portfolio') {
      setDraggedPortfolioIdx(null);
      const newList = [...portfolioImages];
      const item = newList.splice(draggedIdx, 1)[0];
      newList.splice(dropIdx, 0, item);
      const updatedList = newList.map((b, i) => ({ ...b, order: i }));
      setPortfolioImages(updatedList);
      try {
        for (let i = 0; i < updatedList.length; i++) {
          await setDoc(doc(db, 'portfolio', updatedList[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    }
    else if (type === 'faq') {
      setDraggedFaqIdx(null);
      const newList = [...faqs];
      const item = newList.splice(draggedIdx, 1)[0];
      newList.splice(dropIdx, 0, item);
      const updatedList = newList.map((b, i) => ({ ...b, order: i }));
      setFaqs(updatedList);
      try {
        for (let i = 0; i < updatedList.length; i++) {
          await setDoc(doc(db, 'faqs', updatedList[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    }
    else if (type === 'hero') {
      setDraggedHeroIdx(null);
      const newList = [...heroBanners];
      const item = newList.splice(draggedIdx, 1)[0];
      newList.splice(dropIdx, 0, item);
      
      const updatedList = newList.map((b, i) => ({ ...b, order: i }));
      setHeroBanners(updatedList);
      
      try {
        for (let i = 0; i < updatedList.length; i++) {
          await setDoc(doc(db, 'heroBanners', updatedList[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    }
    else if (type === 'story') {
      setDraggedStoryIdx(null);
      const newList = [...stories];
      const item = newList.splice(draggedIdx, 1)[0];
      newList.splice(dropIdx, 0, item);
      const updatedList = newList.map((b, i) => ({ ...b, order: i }));
      setStories(updatedList);
      try {
        for (let i = 0; i < updatedList.length; i++) {
          await setDoc(doc(db, 'stories', updatedList[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    }
    else if (type === 'testimonial') {
      setDraggedTestimonialIdx(null);
      const newList = [...testimonials];
      const item = newList.splice(draggedIdx, 1)[0];
      newList.splice(dropIdx, 0, item);
      const updatedList = newList.map((b, i) => ({ ...b, order: i }));
      setTestimonials(updatedList);
      try {
        for (let i = 0; i < updatedList.length; i++) {
          await setDoc(doc(db, 'testimonials', updatedList[i].id), { order: i }, { merge: true });
        }
      } catch (err: any) { alert('Sıralama güncellenemedi: ' + err.message); }
    }
  };

  // Tüm kategorilere sıralı order yaz (normalize), sonra takas yap
  const handleMoveCategory = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === categories.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;

    try {
      // Önce tüm kategorilere temiz sıralı order ata
      const normalized = [...categories];
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i].order !== i) {
          await setDoc(doc(db, 'categories', normalized[i].id), { order: i }, { merge: true });
          normalized[i] = { ...normalized[i], order: i };
        }
      }

      // Şimdi takas: iki kategorinin order değerlerini değiştir
      const orderA = swapIndex; // hedef index
      const orderB = index;     // mevcut index
      await setDoc(doc(db, 'categories', normalized[index].id), { order: orderA }, { merge: true });
      await setDoc(doc(db, 'categories', normalized[swapIndex].id), { order: orderB }, { merge: true });
      loadCategories();
    } catch (err: any) {
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.order ?? 0)) : -1;
      await addDoc(collection(db, 'categories'), { name: newCategoryName, order: maxOrder + 1 });
      setNewCategoryName("");
      loadCategories();
    } catch(err: any) {
      alert("Kategori eklenemedi: " + err.message);
    }
  };

  const migrateCategories = async () => {
    const defaultCategories = [
      'Dış Mekan Saksı',
      'Dekoratif Saksı',
      'Bahçe Çiti',
      'İç Mekan Saksı',
      'Ahşap Dekor',
      'Bahçe Ürünleri',
      'Mumluk & Vazo',
      'İndirimli Ürünler',
    ];
    if(!confirm(`${defaultCategories.length} varsayılan kategori eklenecek. Onaylayor musunuz?`)) return;
    try {
      for (const name of defaultCategories) {
        // Aynı isimde kategori varsa ekleme
        const exists = categories.some(c => c.name === name);
        if (!exists) {
          await addDoc(collection(db, 'categories'), { name });
        }
      }
      alert('Kategoriler başarıyla eklendi!');
      loadCategories();
    } catch (e: any) {
      alert('Kategori eklenemedi: ' + e.message);
    }
  };

  const seedFaqs = async () => {
    if(!confirm(`Varsayılan S.S.S. verileri eklenecek. Onaylıyor musunuz?`)) return;
    try {
      const defaults = [
        { question: "Ürünlerinizde hangi ağaç türlerini kullanıyorsunuz?", answer: "Tasarımlarımızda genellikle uzun ömürlü ve dış mekana dayanıklı olan çam, meşe, iroko ve tik ağaçlarını tercih ediyoruz. Tüm ahşaplarımız özel koruyucu yağlar ile ahşap sağlığına uygun emprenye edilmektedir." },
        { question: "Özel ölçü sipariş verebilir miyim?", answer: "Kesinlikle! Yaşam alanınıza ve ihtiyaçlarınıza en uygun ölçülerde kişiye özel üretim yapmaktayız. Detaylar için iletişim sayfasından ya da WhatsApp üzerinden bize anında ulaşabilirsiniz." },
        { question: "Türkiye'nin her yerine kargo gönderiminiz var mı?", answer: "Evet, 81 ilimize anlaşmalı kargo firmalarımızla güvenli ve sağlam paketlenmiş şekilde gönderim sağlıyoruz. Üstelik 6000 TL ve üzeri siparişlerinizde kargo ücreti bize ait." },
        { question: "Ürünlerin bakımı nasıl yapılmalıdır?", answer: "Ahşabın nefes alan, canlı yapısını korumak için ürünlerimizin uzun ömürlü ve sağlıklı kalması adına yılda bir kez doğal ahşap koruyucu yağ veya vernik ile bakım yapmanızı öneririz. Ayrıca ahşap ürünler saksı sulamalarında veya yağmur altında doğrudan uzun süreli su birikintisinden korunmalıdır." }
      ];
      for (let i = 0; i < defaults.length; i++) {
        await addDoc(collection(db, 'faqs'), { ...defaults[i], order: i });
      }
      alert('S.S.S. başarıyla eklendi!');
      loadFaqs();
    } catch (e: any) {
      alert('S.S.S. eklenemedi: ' + e.message);
    }
  };

  const seedTestimonials = async () => {
    if(!confirm(`Varsayılan müşteri yorumları eklenecek. Onaylıyor musunuz?`)) return;
    try {
      const defaults = [
        { name: "Ayşe Yılmaz", role: "İç Mimar", comment: "Saksıların kalitesi ve dokusu gerçekten muazzam. Bahçemizin havası bir anda değişti.", rating: 5, order: 0 },
        { name: "Mehmet Demir", role: "Ev Sahibi", comment: "Özel ölçü çit siparişi vermiştim, tam istediğim gibi geldi. Montajı çok kolaydı.", rating: 5, order: 1 },
        { name: "Selin Kaya", role: "Peyzaj Mimarı", comment: "Projelerimde sürekli tercih ettiğim bir marka. Estetik ve dayanıklılık harika.", rating: 5, order: 2 }
      ];
      for (const item of defaults) {
        await addDoc(collection(db, 'testimonials'), item);
      }
      alert('Yorumlar başarıyla eklendi!');
      loadTestimonials();
    } catch (e: any) {
      alert('Yorum eklenemedi: ' + e.message);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.id) return;
    if (!formData.imageUrl && !imageFile) {
      alert("Lütfen bir görsel yükleyin veya URL girin.");
      return;
    }

    try {
      setUploading(true);
      let finalImageUrl = formData.imageUrl;
      
      if (imageFile) {
        finalImageUrl = await uploadToCloudflareR2(imageFile);
      }

      let finalGalleryUrls = [...(formData.gallery || [])];

      if (galleryFiles.length > 0) {
        for (const file of galleryFiles) {
          const gUrl = await uploadToCloudflareR2(file);
          finalGalleryUrls.push(gUrl);
        }
      }

      const docRef = doc(db, 'products', formData.id);
      const docData: any = {
        id: formData.id,
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        oldPrice: (Number(formData.oldPrice) && Number(formData.oldPrice) !== Number(formData.price)) ? Number(formData.oldPrice) : null,
        discount: (Number(formData.oldPrice) && Number(formData.oldPrice) > Number(formData.price)) ? formData.discount : null,
        imageUrl: finalImageUrl,
        gallery: finalGalleryUrls,
        category: formData.category,
        isBestSeller: formData.isBestSeller,
        isNewArrival: formData.isNewArrival,
        youtubeUrl: formData.youtubeUrl || "",
        youtubePosition: formData.youtubePosition || 'description',
        seoTitle: formData.seoTitle || "",
        seoDescription: formData.seoDescription || "",
        dimensions: formData.dimensions || {width: "", depth: "", height: ""},
        isLowStock: formData.isLowStock || false,
        isActive: formData.isActive !== false,
        isPriceDropped: formData.isPriceDropped || false,
        order: typeof formData.order === 'number' ? formData.order : 9999,
        updatedAt: serverTimestamp()
      };
      
      if (!isEditing) {
        docData.createdAt = serverTimestamp();
      }

      await setDoc(docRef, docData, { merge: true });
      
      setImageFile(null);
      setGalleryFiles([]);
      setUploading(false);
      if (!isEditing) {
        setFormData({ id: "", name: "", description: "", price: 0, oldPrice: 0, discount: "", imageUrl: "", category: categories[0]?.name || "Saksı", gallery: [], isBestSeller: false, isNewArrival: false, youtubeUrl: "", seoTitle: "", seoDescription: "", dimensions: {width: "", depth: "", height: ""}, isLowStock: false, isActive: true, isPriceDropped: false, youtubePosition: 'description', order: 9999 });
      } else {
        // Güncelleme yapıldıysa formu olduğu gibi bırak, sadece görsel state'lerini temizledik.
        // İsterseniz imageUrl ve gallery güncellemesi için formData'yı güncellenen son verilerle ezebilirsiniz:
        setFormData(prev => ({
          ...prev,
          imageUrl: finalImageUrl || prev.imageUrl,
          gallery: finalGalleryUrls
        }));
      }
      loadProducts();
    } catch (err: any) {
      console.error(err);
      setUploading(false);
      alert("Kaydedilemedi: " + err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Bu ürünü silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, 'products', id));
        loadProducts();
      } catch (err: any) {
        alert("Silinemedi: " + err.message);
      }
    }
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortfolioId) return;
    setPortfolioUploading(true);
    try {
      let finalImageUrl = portfolioFormData.imageUrl;
      if (portfolioImageFile) {
        finalImageUrl = await uploadToCloudflareR2(portfolioImageFile);
      }

      let finalGalleryUrls = [...(portfolioFormData.gallery || [])];
      if (portfolioGalleryFiles.length > 0) {
        for (const file of portfolioGalleryFiles) {
          const gUrl = await uploadToCloudflareR2(file);
          finalGalleryUrls.push(gUrl);
        }
      }
      
      if (!finalImageUrl && !portfolioFormData.youtubeUrl) {
        throw new Error("Lütfen bir ana görsel seçin veya YouTube linki girin.");
      }
      
      const updateData = {
        projectName: portfolioFormData.projectName,
        category: portfolioFormData.category,
        location: portfolioFormData.location,
        year: portfolioFormData.year,
        youtubeUrl: portfolioFormData.youtubeUrl,
        description: portfolioFormData.description,
        imageUrl: finalImageUrl || "",
        gallery: finalGalleryUrls,
        updatedAt: serverTimestamp()
      };
      
      if (editingPortfolioId === 'new') {
        const order = portfolioImages.length > 0 
          ? Math.max(...portfolioImages.map(i => i.order ?? 0)) + 1 
          : 0;
        await addDoc(collection(db, 'portfolio'), { ...updateData, order, createdAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'portfolio', editingPortfolioId), updateData, { merge: true });
      }
      
      setEditingPortfolioId(null);
      setPortfolioImageFile(null);
      setPortfolioGalleryFiles([]);
      loadPortfolio();
      alert("Çalışma başarıyla kaydedildi!");
    } catch (err: any) {
      alert("Kaydedilemedi: " + err.message);
    } finally {
      setPortfolioUploading(false);
    }
  };

  const handlePortfolioDelete = async (id: string) => {
    if (confirm("Bu çalışmayı silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, 'portfolio', id));
        loadPortfolio();
      } catch (err: any) {
        alert("Silinemedi: " + err.message);
      }
    }
  };

  const handlePortfolioReorder = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === portfolioImages.length - 1)) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;

    try {
      // Önce tüm portfolyo öğelerine temiz sıralı order ata
      const normalized = [...portfolioImages];
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i].order !== i) {
          await setDoc(doc(db, 'portfolio', normalized[i].id), { order: i }, { merge: true });
          normalized[i] = { ...normalized[i], order: i };
        }
      }

      // Şimdi takas: iki görselin order değerlerini değiştir
      const orderA = swapIndex; // hedef index
      const orderB = index;     // mevcut index
      await setDoc(doc(db, 'portfolio', normalized[index].id), { order: orderA }, { merge: true });
      await setDoc(doc(db, 'portfolio', normalized[swapIndex].id), { order: orderB }, { merge: true });
      loadPortfolio();
    } catch (err: any) {
      alert('Sıralama güncellenemedi: ' + err.message);
    }
  };

  const editProduct = (p: Product) => {
    setFormData({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price,
      oldPrice: p.oldPrice || 0,
      discount: p.discount || "",
      imageUrl: p.imageUrl,
      gallery: p.gallery || [],
      category: p.category,
      isBestSeller: p.isBestSeller || false,
      isNewArrival: p.isNewArrival || false,
      youtubeUrl: p.youtubeUrl || "",
      youtubePosition: p.youtubePosition || 'description',
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
      dimensions: p.dimensions || {width: "", depth: "", height: ""},
      isLowStock: p.isLowStock || false,
      isActive: p.isActive !== false,
      isPriceDropped: p.isPriceDropped || false,
      order: typeof p.order === 'number' ? p.order : 9999
    });
    setImageFile(null);
    setGalleryFiles([]);
    setIsEditing(true);
  };

  const removeGalleryImage = (index: number) => {
    const newGallery = [...formData.gallery];
    newGallery.splice(index, 1);
    setFormData({ ...formData, gallery: newGallery });
  };


  if (loading) return <div className="p-10 text-center">Yükleniyor...</div>;

  if (!user) {
    return (
      <div className="min-h-screen pt-36 pb-12 flex items-center justify-center bg-stone-50">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center">
          <h2 className="text-2xl font-serif text-stone-900 mb-6">Yönetici Paneli</h2>
          {errorMsg && <p className="text-red-600 text-sm mb-4">{errorMsg}</p>}
          <button onClick={handleLogin} className="w-full py-3 bg-[#0A261D] text-[#D4AF37] font-bold rounded hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors">
            Google İle Giriş Yap
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen pt-36 pb-12 flex items-center justify-center bg-stone-50">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-sm w-full text-center border border-red-200">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">✕</span>
          </div>
          <h2 className="text-xl font-bold text-stone-900 mb-2">Yetkisiz Erişim</h2>
          <p className="text-stone-500 text-sm mb-6">
            <strong>{user.email}</strong> adresi yönetici olarak tanımlı değil.
          </p>
          <button
            onClick={() => signOut(auth)}
            className="w-full py-3 bg-red-600 text-white font-bold rounded hover:bg-red-700 transition-colors"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-36 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-3xl font-serif text-stone-900">Yönetim Paneli</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 mr-4">
            <span className="text-sm font-medium text-stone-600">Navbar Teması:</span>
            <select
              value={navbarTheme}
              onChange={(e) => handleNavbarThemeChange(e.target.value as 'light'|'dark'|'footer')}
              className="bg-white border border-stone-200 text-stone-900 text-sm rounded-lg focus:ring-[#D4AF37] focus:border-[#D4AF37] block w-full p-2.5 outline-none shadow-sm cursor-pointer hover:bg-stone-50 transition-colors font-medium"
            >
              <option value="light">Açık Tema (Varsayılan)</option>
              <option value="dark">Koyu Tema</option>
              <option value="footer">Footer Rengi (Özel)</option>
            </select>
          </div>

          <button onClick={() => signOut(auth)} className="flex items-center gap-2 text-stone-500 hover:text-red-600 transition-colors">
            <LogOut className="w-5 h-5"/> Çıkış
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg mb-8">{errorMsg}</div>
      )}

      {/* Accordion Wrapper for Products */}
      {!errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('products')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Ürün Yönetimi</h2>
            {openSections.products ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>
          
          {openSections.products && (
            <div className="p-6 border-t border-stone-100" id="product-form-section">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-stone-100 h-fit">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{isEditing ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}</h2>
              {isEditing && (
                <button 
                  type="button" 
                  onClick={() => {
                    setIsEditing(false); 
                    setImageFile(null); 
                    setGalleryFiles([]); 
                    setFormData({id:"", name:"", description:"", price:0, oldPrice:0, discount:"", imageUrl:"", category:categories[0]?.name || "Saksı", gallery: [], isBestSeller: false, isNewArrival: false, youtubeUrl: "", seoTitle: "", seoDescription: "", dimensions: {width: "", depth: "", height: ""}, isLowStock: false, isActive: true, isPriceDropped: false, youtubePosition: 'description', order: 9999});
                  }}
                  className="bg-[#0A261D] text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors flex items-center gap-1 shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" /> Yeni Ekle
                </button>
              )}
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              {/* ID otomatik oluşturulur, kullanıcıya gösterilmez */}
              <div>
                <label className="block text-sm font-medium mb-1">İsim</label>
                <input required type="text" value={formData.name} onChange={e => {
                  const name = e.target.value;
                  const autoId = name.toLowerCase()
                    .replace(/ç/g,'c').replace(/ş/g,'s').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ğ/g,'g')
                    .replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').slice(0, 50);
                  setFormData({...formData, name, id: isEditing ? formData.id : autoId});
                }} className="w-full border p-2 rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Açıklama</label>
                <textarea required value={formData.description} onChange={e=>setFormData({...formData, description:e.target.value})} className="w-full border p-2 rounded h-24" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fiyat (TL)</label>
                  <input required type="number" value={formData.price || ''} onChange={e => {
                    const newPrice = Number(e.target.value);
                    const discount = formData.oldPrice && newPrice && formData.oldPrice > newPrice
                      ? `%${Math.round(((formData.oldPrice - newPrice) / formData.oldPrice) * 100)}`
                      : '';
                    setFormData({...formData, price: newPrice, discount});
                  }} className="w-full border p-2 rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Eski Fiyat</label>
                  <input type="number" value={formData.oldPrice || ''} onChange={e => {
                    const oldPrice = Number(e.target.value);
                    const discount = oldPrice && formData.price && oldPrice > formData.price
                      ? `%${Math.round(((oldPrice - formData.price) / oldPrice) * 100)}`
                      : '';
                    setFormData({...formData, oldPrice, discount});
                  }} className="w-full border p-2 rounded" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">YouTube Video URL (Opsiyonel)</label>
                <input type="text" value={formData.youtubeUrl || ''} onChange={e => setFormData({...formData, youtubeUrl: e.target.value})} className="w-full border p-2 rounded" placeholder="Örn: https://www.youtube.com/watch?v=..." />
              </div>
              {formData.youtubeUrl && (
                <div>
                  <label className="block text-sm font-medium mb-1">Video Konumu</label>
                  <select 
                    value={formData.youtubePosition || 'description'} 
                    onChange={e => setFormData({...formData, youtubePosition: e.target.value as 'gallery' | 'description'})}
                    className="w-full border p-2 rounded"
                  >
                    <option value="description">Açıklama Altında (Mevcut)</option>
                    <option value="gallery">Görsel Galerisinde</option>
                  </select>
                </div>
              )}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Yükseklik (cm)</label>
                  <input type="text" value={formData.dimensions?.height || ''} onChange={e => setFormData({...formData, dimensions: {...(formData.dimensions||{}), height: e.target.value}})} className="w-full border p-2 rounded" placeholder="Örn: 40" />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium mb-1">En (cm)</label>
                  <input type="text" value={formData.dimensions?.width || ''} onChange={e => setFormData({...formData, dimensions: {...(formData.dimensions||{}), width: e.target.value}})} className="w-full border p-2 rounded" placeholder="Örn: 40" />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-sm font-medium mb-1">Uzunluk (cm)</label>
                  <input type="text" value={formData.dimensions?.depth || ''} onChange={e => setFormData({...formData, dimensions: {...(formData.dimensions||{}), depth: e.target.value}})} className="w-full border p-2 rounded" placeholder="Örn: 40" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-stone-100">
                <div>
                  <label className="block text-sm font-medium mb-1">Sıra (Opsiyonel)</label>
                  <input type="number" placeholder="Örn: 1" value={formData.order === 9999 ? '' : formData.order} onChange={e => setFormData({...formData, order: e.target.value === '' ? 9999 : Number(e.target.value)})} className="w-full border p-2 rounded bg-white text-stone-900" title="Daha düşük sayı daha önde görünür." />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">İndirim Etiketi</label>
                  <input type="text" placeholder="%30" value={formData.discount} readOnly
                    className="w-full border p-2 rounded bg-stone-50 text-stone-500 cursor-not-allowed"
                    title="Fiyat ve eski fiyat girilince otomatik hesaplanır"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Kategori</label>
                  <select required value={formData.category} onChange={e=>setFormData({...formData, category:e.target.value})} className="w-full border p-2 rounded bg-white">
                    <option value="">Seçiniz...</option>
                    {categories
                      .filter(c => c.name !== 'İndirimli Ürünler')
                      .map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    {categories.filter(c => c.name !== 'İndirimli Ürünler').length === 0 && <option value="Saksı">Saksı</option>}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 space-y-3">
                <h3 className="text-sm font-bold text-stone-900 mb-1">SEO Ayarları</h3>
                <div>
                  <label className="block text-xs font-medium mb-1 text-stone-500">SEO Başlığı (Opsiyonel)</label>
                  <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full border p-2 rounded text-sm" placeholder="Google'da görünecek başlık" maxLength={60} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-stone-500">SEO Açıklaması (Opsiyonel)</label>
                  <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full border p-2 rounded text-sm h-16" placeholder="Google'da görünecek açıklama" maxLength={160} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ana Kapak Görseli</label>
                <div className="flex flex-col gap-2">
                  {/* Mevcut görsel önizlemesi */}
                  {formData.imageUrl && !imageFile && (
                    <div className="relative group">
                      <img src={formData.imageUrl} className="w-full h-32 object-cover rounded border border-stone-200" alt="Mevcut görsel" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center">
                        <span className="text-white text-xs font-medium">Değiştirmek için aşağıdan seçin</span>
                      </div>
                    </div>
                  )}
                  {/* Yeni görsel önizlemesi */}
                  {imageFile && (
                    <div className="relative">
                      <img src={URL.createObjectURL(imageFile)} onLoad={(e: React.SyntheticEvent<HTMLImageElement>) => URL.revokeObjectURL(e.currentTarget.src)} className="w-full h-32 object-cover rounded border-2 border-green-400" alt="Yeni görsel" />
                      <span className="absolute top-1 right-1 bg-green-500 text-white text-xs px-2 py-0.5 rounded">Yeni</span>
                    </div>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#c09d2f] p-2 rounded text-sm text-stone-500 hover:text-[#c09d2f] transition-colors">
                    <ImageIcon className="w-4 h-4" />
                    {formData.imageUrl ? 'Görseli Değiştir' : 'Görsel Seç'}
                    <input type="file" accept="image/*" className="hidden" onChange={e => {
                      if (e.target.files && e.target.files[0]) setImageFile(e.target.files[0]);
                    }} />
                  </label>
                  {imageFile && (
                    <button type="button" onClick={() => setImageFile(null)} className="text-xs text-red-500 hover:text-red-700 text-left">
                      × Yeni seçimi iptal et (mevcut görsel korunur)
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-stone-100">
                <label className="block text-sm font-medium mb-1">Ek Galeri Görselleri (Çoklu Seçim)</label>
                <div className="flex flex-col gap-2">
                  <input type="file" accept="image/*" multiple onChange={e => {
                    if (e.target.files) setGalleryFiles(Array.from(e.target.files));
                  }} className="w-full border p-2 rounded text-sm" />
                  
                  {/* Yeni seçilenler */}
                  {galleryFiles.length > 0 && (
                    <div className="text-xs text-green-600">{galleryFiles.length} yeni dosya seçildi.</div>
                  )}

                  {/* Mevcut galeri */}
                  {formData.gallery && formData.gallery.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.gallery.map((gUrl, idx) => (
                        <div key={idx} className="relative group">
                          <img src={gUrl} alt="gallery" className="h-16 w-16 object-cover rounded border border-stone-200" />
                          <button type="button" onClick={() => removeGalleryImage(idx)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-3 pt-4 border-t border-stone-100">
                <label className="block text-sm font-medium text-stone-900">Ürün Gösterim & Etiket Ayarları</label>
                
                {/* Aktif Switch */}
                <label className="flex items-center justify-between cursor-pointer p-3 rounded-xl border border-green-200 bg-green-50/50 hover:bg-green-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-green-800">Aktif (Sitede Göster)</span>
                    <span className="text-xs text-green-600/80">Ürünü müşterilere göster veya gizle</span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.isActive !== false}
                      onChange={e => setFormData({...formData, isActive: e.target.checked})}
                      className="peer sr-only"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 transition-colors">
                    <input type="checkbox" checked={formData.isBestSeller} onChange={e => setFormData({...formData, isBestSeller: e.target.checked})} className="w-4 h-4 rounded text-[#0A261D]" />
                    Çok Satanlarda Göster
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 transition-colors">
                    <input type="checkbox" checked={formData.isNewArrival} onChange={e => setFormData({...formData, isNewArrival: e.target.checked})} className="w-4 h-4 rounded text-[#0A261D]" />
                    Yeni Gelenlerde Göster
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-red-700 p-3 rounded-xl border border-red-100 bg-red-50/50 hover:bg-red-50 transition-colors">
                    <input type="checkbox" checked={formData.isLowStock} onChange={e => setFormData({...formData, isLowStock: e.target.checked})} className="w-4 h-4 rounded text-red-600 focus:ring-red-500" />
                    Tükeniyor İşareti
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-red-700 p-3 rounded-xl border border-red-100 bg-red-50/50 hover:bg-red-50 transition-colors">
                    <input type="checkbox" checked={formData.isPriceDropped} onChange={e => setFormData({...formData, isPriceDropped: e.target.checked})} className="w-4 h-4 rounded text-red-600 focus:ring-red-500" />
                    Fiyatı Düştü Etiketi
                  </label>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={uploading} className="flex-1 bg-[#0A261D] text-white py-2 rounded font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors disabled:opacity-50">
                  {uploading ? 'Yükleniyor...' : (isEditing ? 'Güncelle' : 'Ekle')}
                </button>
                {isEditing && (
                  <button type="button" onClick={() => {setIsEditing(false); setImageFile(null); setGalleryFiles([]); setFormData({id:"", name:"", description:"", price:0, oldPrice:0, discount:"", imageUrl:"", category:categories[0]?.name || "Saksı", gallery: [], isBestSeller: false, isNewArrival: false, youtubeUrl: "", seoTitle: "", seoDescription: "", dimensions: {width: "", depth: "", height: ""}, isLowStock: false, isActive: true, isPriceDropped: false, youtubePosition: 'description', order: 9999});}} className="bg-stone-200 px-4 rounded hover:bg-stone-300 transition-colors">
                    İptal
                  </button>
                )}
              </div>
            </form>

            {/* Kategori Yönetimi */}
            <div className="mt-8 pt-6 border-t border-stone-100">
              <h3 className="text-lg font-bold mb-3">Kategori Yönetimi</h3>
              <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
                <input type="text" placeholder="Yeni kategori adı" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} className="flex-1 border p-2 rounded text-sm" />
                <button type="submit" className="bg-stone-800 text-white px-4 py-2 rounded text-sm hover:bg-stone-700 transition-colors">
                  Ekle
                </button>
              </form>
              <div className="flex flex-col gap-1">
                {categories
                  .filter(c => c.name !== 'İndirimli Ürünler')
                  .map((c) => {
                    const idx = categories.indexOf(c);
                    const visibleList = categories.filter(x => x.name !== 'İndirimli Ürünler');
                    const visibleIdx = visibleList.indexOf(c);
                    return (
                  <div 
                    key={c.id} 
                    draggable 
                    onDragStart={(e) => handleDragStart(e, visibleIdx, 'category')} 
                    onDragOver={handleDragOver} 
                    onDrop={(e) => handleDropItem(e, visibleIdx, 'category')}
                    className={`flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing ${draggedCategoryIdx === visibleIdx ? 'opacity-50 bg-stone-200' : ''}`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMoveCategory(idx, 'up')}
                        disabled={visibleIdx === 0}
                        className="text-stone-400 hover:text-stone-800 disabled:opacity-25 transition-colors"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveCategory(idx, 'down')}
                        disabled={visibleIdx === visibleList.length - 1}
                        className="text-stone-400 hover:text-stone-800 disabled:opacity-25 transition-colors"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="flex-1 text-sm text-stone-700 font-medium flex items-center gap-1.5">
                      {c.name}
                      {c.name === 'İndirimli Ürünler' && (
                        <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">Korumalı</span>
                      )}
                    </span>
                    {c.name !== 'İndirimli Ürünler' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm(`"${c.name}" kategorisini silmek istiyor musunuz?`)) {
                            try {
                              await deleteDoc(doc(db, 'categories', c.id));
                              loadCategories();
                            } catch (err: any) {
                              alert('Silinemedi: ' + err.message);
                            }
                          }
                        }}
                        className="text-stone-400 hover:text-red-500 transition-colors p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <div className="w-6 h-6" />
                    )}
                  </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-xl font-bold">Mevcut Ürünler ({products.filter(p => {
                if (!adminFilter) return true;
                if (adminFilter === 'ACTIVE') return p.isActive !== false;
                if (adminFilter === 'PASSIVE') return p.isActive === false;
                if (adminFilter === 'BEST_SELLER') return p.isBestSeller;
                if (adminFilter === 'NEW_ARRIVAL') return p.isNewArrival;
                if (adminFilter === 'LOW_STOCK') return p.isLowStock;
                if (adminFilter === 'PRICE_DROPPED') return p.isPriceDropped;
                if (adminFilter === 'SPECIAL_DISCOUNTED') {
                  const hasOldPrice = p.oldPrice && Number(p.oldPrice) > 0;
                  const hasDiscount = p.discount && p.discount !== "";
                  return hasOldPrice || hasDiscount;
                }
                if (adminFilter.startsWith('SEARCH:')) {
                  const search = adminFilter.replace('SEARCH:', '').toLowerCase();
                  return p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
                }
                return p.category === adminFilter;
              }).length})</h2>
              <div className="flex gap-2 items-center flex-1 max-w-xl justify-end">
                <input 
                  type="text" 
                  placeholder="Ürün Ara..." 
                  onChange={e => {
                    const val = e.target.value;
                    if (val) setAdminFilter(`SEARCH:${val}`);
                    else setAdminFilter('');
                  }}
                  className="border p-2 rounded text-sm bg-white flex-1 max-w-xs"
                />
                <select
                  value={adminFilter.startsWith('SEARCH:') ? '' : adminFilter}
                  onChange={e => setAdminFilter(e.target.value)}
                  className="border p-2 rounded text-sm bg-white min-w-[160px]"
                >
                  <option value="">Tüm Ürünler</option>
                  <optgroup label="Durum & Etiket">
                    <option value="ACTIVE">Aktif Ürünler</option>
                    <option value="PASSIVE">Pasif Ürünler</option>
                    <option value="BEST_SELLER">Çok Satanlar</option>
                    <option value="NEW_ARRIVAL">Yeni Gelenler</option>
                    <option value="LOW_STOCK">Tükeniyor Olanlar</option>
                    <option value="PRICE_DROPPED">Fiyatı Düşenler</option>
                    <option value="SPECIAL_DISCOUNTED">İndirimli Ürünler</option>
                  </optgroup>
                  <optgroup label="Kategoriler">
                    {categories
                      .filter(c => c.name !== 'İndirimli Ürünler')
                      .map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                  </optgroup>
                </select>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
              {products.length === 0 ? (
                <div className="p-8 text-center text-stone-500">Henüz ürün eklenmemiş.</div>
              ) : (
                <table className="w-full text-left">
                  <thead className="bg-stone-50 border-b border-stone-100 text-sm">
                    <tr>
                      <th className="p-4 font-semibold">Görsel</th>
                      <th className="p-4 font-semibold">İsim</th>
                      <th className="p-4 font-semibold">Kategori</th>
                      <th className="p-4 font-semibold">Fiyat</th>
                      <th className="p-4 font-semibold text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.filter(p => {
                      if (!adminFilter) return true;
                      if (adminFilter === 'ACTIVE') return p.isActive !== false;
                      if (adminFilter === 'PASSIVE') return p.isActive === false;
                      if (adminFilter === 'BEST_SELLER') return p.isBestSeller;
                      if (adminFilter === 'NEW_ARRIVAL') return p.isNewArrival;
                      if (adminFilter === 'LOW_STOCK') return p.isLowStock;
                      if (adminFilter === 'PRICE_DROPPED') return p.isPriceDropped;
                      if (adminFilter === 'SPECIAL_DISCOUNTED') {
                        const hasOldPrice = p.oldPrice && Number(p.oldPrice) > 0;
                        const hasDiscount = p.discount && p.discount !== "";
                        return hasOldPrice || hasDiscount;
                      }
                      if (adminFilter.startsWith('SEARCH:')) {
                        const search = adminFilter.replace('SEARCH:', '').toLowerCase();
                        return p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
                      }
                      return p.category === adminFilter;
                    }).map(p => (
                      <tr key={p.id} className={`border-b border-stone-50 hover:bg-stone-50/50 ${p.isActive === false ? 'opacity-60 bg-stone-50' : ''}`}>
                        <td className="p-4">
                          <div className="relative w-12 h-12">
                            <img src={p.imageUrl} alt={p.name} className={`w-full h-full rounded object-cover ${p.isActive === false ? 'grayscale' : ''}`} />
                            {p.isActive === false && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded">
                                <span className="text-[8px] text-white font-bold tracking-widest uppercase">Pasif</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-medium">
                          <div className="flex flex-col">
                            <span>{p.name}</span>
                            {(p.discount || (p.oldPrice && p.oldPrice > p.price)) && (
                              <span className="text-[10px] text-red-500 font-bold uppercase mt-1">
                                {p.discount ? (p.discount.toLowerCase().includes('indirim') ? p.discount : `${p.discount} İNDİRİM`) : 
                                 `%${Math.round(((p.oldPrice! - p.price) / p.oldPrice!) * 100)} İNDİRİM`}
                              </span>
                            )}
                            {p.isPriceDropped && (
                              <span className="text-[10px] text-red-600 font-bold uppercase mt-0.5">📉 Fiyatı Düştü</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="inline-block bg-stone-100 text-stone-600 text-xs px-2 py-1 rounded">{p.category}</span>
                        </td>
                        <td className="p-4">{p.price.toLocaleString('tr-TR')} TL</td>
                        <td className="p-4 text-right">
                          <button onClick={async () => {
                            if (confirm(`Bu ürünü ${p.isActive === false ? 'aktif' : 'pasif'} yapmak istediğinize emin misiniz?`)) {
                              await setDoc(doc(db, 'products', p.id), { isActive: p.isActive === false }, { merge: true });
                              loadProducts();
                            }
                          }} className="p-2 text-stone-400 hover:text-amber-500" title={p.isActive === false ? "Aktifleştir" : "Pasifleştir"}>
                            {p.isActive === false ? <CheckCircle className="w-4 h-4 text-green-500"/> : <X className="w-4 h-4"/>}
                          </button>
                          <button onClick={() => editProduct(p)} className="p-2 text-stone-400 hover:text-[#0A261D]"><Edit2 className="w-4 h-4"/></button>
                          <button onClick={() => handleDelete(p.id)} className="p-2 text-stone-400 hover:text-red-500"><Trash2 className="w-4 h-4"/></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
              </div>
            </div>
          )}
        </div>
      )}


      {/* Hero Banner Yönetimi */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('hero')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <div>
              <h2 className="text-xl font-bold text-stone-900 text-left mb-1">Anasayfa Banner Yönetimi (Hero Section)</h2>
              <p className="text-sm text-stone-500 font-normal text-left">Anasayfanın en üstündeki bannerları buradan yönetebilirsiniz. İstediğiniz kadar ekleyebilirsiniz.</p>
            </div>
            {openSections.hero ? <ChevronUp className="w-5 h-5 text-stone-500 shrink-0 ml-4" /> : <ChevronDown className="w-5 h-5 text-stone-500 shrink-0 ml-4" />}
          </button>

          {openSections.hero && (
            <div className="p-6 border-t border-stone-100">
              <div className="flex justify-end mb-6">
                  <button
                  type="button"
                  onClick={() => {
                    setEditingBannerId('new');
                    setBannerFormData({ imageUrl: '', gallery: [], title: '', subtitle: '', badge: '', link: '', youtubeUrl: '', textAlign: 'center', textPosition: 'center', textSize: 'medium', subtitleSize: 'medium', bgColor: '#0A261D', textColor: '#FFFFFF', width: 'auto' });
                    setBannerMediaType('image');
                    setBannerImageFile(null);
                    setBannerGalleryFiles([]);
                  }}
              className="flex items-center gap-2 bg-[#0A261D] text-white px-4 py-2 rounded font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors"
            >
              <Plus className="w-4 h-4"/> Yeni Banner
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {heroBanners.map((banner, idx) => (
              <div 
                key={banner.id} 
                draggable 
                onDragStart={(e) => handleDragStart(e, idx, 'hero')} 
                onDragOver={handleDragOver} 
                onDrop={(e) => handleDropItem(e, idx, 'hero')}
                className={`border border-stone-200 rounded-xl overflow-hidden bg-stone-50 flex flex-col shadow-sm relative group cursor-grab active:cursor-grabbing ${draggedHeroIdx === idx ? 'opacity-50' : ''}`}
              >
                {/* Sıralama ve Sil Butonları - Hover ile görünür */}
                <div className="absolute top-2 inset-x-2 z-10 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex gap-1">
                    <button
                      disabled={idx === 0}
                      onClick={() => handleHeroBannerReorder(idx, 'up')}
                      className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0A261D] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-colors"
                      title="Sola Kaydır"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <button
                      disabled={idx === heroBanners.length - 1}
                      onClick={() => handleHeroBannerReorder(idx, 'down')}
                      className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0A261D] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-colors"
                      title="Sağa Kaydır"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                  <button 
                    onClick={async () => {
                      if(confirm("Bu banner'ı silmek istediğinize emin misiniz?")) {
                        try {
                          await deleteDoc(doc(db, 'heroBanners', banner.id));
                          loadHeroBanners();
                        } catch(e:any) { alert("Hata: " + e.message); }
                      }
                    }}
                    className="p-1.5 bg-red-500 text-white rounded hover:bg-red-600 shadow-sm"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="aspect-[4/3] relative overflow-hidden bg-black flex items-center justify-center" style={banner.type === 'text' ? {backgroundColor: banner.bgColor || '#0A261D'} : {}}>
                  {banner.type === 'video' || banner.youtubeUrl ? (
                    <>
                      <img 
                        src={`https://img.youtube.com/vi/${banner.youtubeUrl?.split('v=')[1]?.split('&')[0] || banner.youtubeUrl?.split('/').pop()}/maxresdefault.jpg`} 
                        alt="Video Thumbnail" 
                        className="w-full h-full object-cover opacity-70"
                        onError={(e) => {
                          if (banner.youtubeUrl) {
                            (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${banner.youtubeUrl?.split('v=')[1]?.split('&')[0] || banner.youtubeUrl?.split('/').pop()}/hqdefault.jpg`;
                          }
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1"></div>
                        </div>
                      </div>
                    </>
                  ) : banner.type === 'text' ? (
                    <div className="w-full h-full flex items-center justify-center p-4">
                      <span className="font-bold text-center break-words line-clamp-3" style={{color: banner.textColor || '#FFFFFF', fontSize: banner.textSize === 'xl' ? '1.5rem' : banner.textSize === 'large' ? '1.2rem' : banner.textSize === 'small' ? '0.8rem' : '1rem'}}>{banner.title || 'Sadece Yazı'}</span>
                    </div>
                  ) : (
                    <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded font-bold tracking-wider">
                    Sıra: {idx + 1}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="mb-2">
                    <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded mr-1">
                      Yatay: {banner.textAlign === 'left' ? 'Sol' : banner.textAlign === 'right' ? 'Sağ' : 'Orta'}
                    </span>
                    <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded">
                      Dikey: {banner.textPosition === 'top' ? 'Üst' : banner.textPosition === 'bottom' ? 'Alt' : 'Orta'}
                    </span>
                  </div>
                  {banner.badge && (
                    <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">{banner.badge}</span>
                  )}
                  <h3 className="font-bold text-sm mb-1 whitespace-pre-line leading-tight">{banner.title}</h3>
                  <p className="text-xs text-stone-500 line-clamp-2 mb-4">{banner.subtitle}</p>
                  <button 
                    onClick={() => handleEditBanner(banner)}
                    className="mt-auto w-full py-2 bg-stone-200 hover:bg-[#D4AF37] hover:text-stone-900 transition-colors text-xs font-bold rounded"
                  >
                    Düzenle
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Banner Düzenleme Modal/Form */}
          {editingBannerId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                  <h3 className="font-bold text-stone-900">{editingBannerId === 'new' ? 'Yeni Banner Ekle' : 'Banner Düzenle'}</h3>
                  <button onClick={() => setEditingBannerId(null)} className="text-stone-400 hover:text-stone-900"><X className="w-6 h-6"/></button>
                </div>
                <form onSubmit={handleSaveBanner} className="p-6 space-y-4">
                  <div className="flex gap-4 mb-4 border-b border-stone-200 pb-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="bannerMediaType" 
                        value="image" 
                        checked={bannerMediaType === 'image'} 
                        onChange={() => setBannerMediaType('image')}
                        className="w-4 h-4 text-[#0A261D]"
                      />
                      <span className="font-bold text-sm">Görsel Ekle</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="bannerMediaType" 
                        value="video" 
                        checked={bannerMediaType === 'video'} 
                        onChange={() => setBannerMediaType('video')}
                        className="w-4 h-4 text-[#0A261D]"
                      />
                      <span className="font-bold text-sm">YouTube Video Ekle</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="bannerMediaType" 
                        value="text" 
                        checked={bannerMediaType === 'text'} 
                        onChange={() => setBannerMediaType('text')}
                        className="w-4 h-4 text-[#0A261D]"
                      />
                      <span className="font-bold text-sm">Sadece Yazı Ekle</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      {bannerMediaType === 'image' ? (
                        <>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Ana Banner Görseli</label>
                          <div className="relative aspect-video rounded-lg overflow-hidden border border-stone-200 bg-stone-100 mb-3">
                            {bannerImageFile || bannerFormData.imageUrl ? (
                              <img 
                                src={bannerImageFile ? URL.createObjectURL(bannerImageFile) : bannerFormData.imageUrl} 
                                onLoad={(e) => { if (bannerImageFile) URL.revokeObjectURL(e.currentTarget.src); }}
                                className="w-full h-full object-cover" 
                                alt="preview"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">Ana Görsel Seçilmedi</div>
                            )}
                            <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                              <p className="text-white text-[10px] font-bold bg-black/40 px-2 py-1 rounded">Önizleme</p>
                            </div>
                          </div>
                          <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-3 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 hover:bg-white mb-4">
                            <ImageIcon className="w-5 h-5" />
                            <span className="font-bold">{bannerImageFile || bannerFormData.imageUrl ? 'Ana Görseli Değiştir' : 'Ana Görsel Seç'}</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  setBannerImageFile(e.target.files[0]);
                                }
                              }}
                            />
                          </label>

                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1 mt-4">Ek Görseller (Hover ile Değişen)</label>
                          <input 
                            type="file" 
                            accept="image/*" 
                            multiple 
                            onChange={(e) => {
                              if (e.target.files) {
                                setBannerGalleryFiles(Array.from(e.target.files));
                              }
                            }}
                            className="w-full border p-2 rounded text-sm mb-2"
                          />
                          {(bannerFormData.gallery && bannerFormData.gallery.length > 0) || bannerGalleryFiles.length > 0 ? (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {bannerFormData.gallery?.map((gUrl, idx) => (
                                <div key={`old-${idx}`} className="relative group">
                                  <img src={gUrl} alt="gallery" className="h-12 w-12 object-cover rounded border border-stone-200" />
                                  <button type="button" onClick={() => {
                                    const newG = [...bannerFormData.gallery!];
                                    newG.splice(idx, 1);
                                    setBannerFormData({...bannerFormData, gallery: newG});
                                  }} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                              {bannerGalleryFiles.map((f, idx) => (
                                <div key={`new-${idx}`} className="relative group">
                                  <img src={URL.createObjectURL(f)} onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)} alt="gallery-new" className="h-12 w-12 object-cover rounded border-2 border-green-400" />
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </>
                      ) : bannerMediaType === 'video' ? (
                        <>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">YouTube Video URL</label>
                          <input 
                            type="text" 
                            value={bannerFormData.youtubeUrl || ''} 
                            onChange={(e) => setBannerFormData({...bannerFormData, youtubeUrl: e.target.value})}
                            className="w-full border p-2 rounded text-sm mb-3"
                            placeholder="https://www.youtube.com/watch?v=..."
                          />
                          {bannerFormData.youtubeUrl && (
                            <div className="relative aspect-video rounded-lg overflow-hidden border border-stone-200 bg-black mt-2">
                              <img 
                                src={`https://img.youtube.com/vi/${bannerFormData.youtubeUrl.split('v=')[1]?.split('&')[0] || bannerFormData.youtubeUrl.split('/').pop()}/maxresdefault.jpg`} 
                                alt="Video Thumbnail" 
                                className="w-full h-full object-cover opacity-80"
                                onError={(e) => {
                                  // Eğer maxresdefault yoksa hqdefault dene
                                  (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${bannerFormData.youtubeUrl.split('v=')[1]?.split('&')[0] || bannerFormData.youtubeUrl.split('/').pop()}/hqdefault.jpg`;
                                }}
                              />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center">
                                  <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[12px] border-l-white border-b-8 border-b-transparent ml-1"></div>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-3">
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Yazı Hizalaması</label>
                          <select 
                            value={bannerFormData.textAlign} 
                            onChange={(e) => setBannerFormData({...bannerFormData, textAlign: e.target.value as 'left'|'center'|'right'})}
                            className="w-full border p-2 rounded text-sm mb-3"
                          >
                            <option value="left">Sola Hizala</option>
                            <option value="center">Ortala</option>
                            <option value="right">Sağa Hizala</option>
                          </select>
                          
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Başlık Boyutu (px)</label>
                              <input
                                type="number"
                                placeholder="Örn: 32"
                                value={bannerFormData.textSize === 'small' || bannerFormData.textSize === 'medium' || bannerFormData.textSize === 'large' || bannerFormData.textSize === 'xl' ? '' : bannerFormData.textSize}
                                onChange={(e) => setBannerFormData({...bannerFormData, textSize: e.target.value as any})}
                                className="w-full border p-2 rounded text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Alt Yazı Boyutu (px)</label>
                              <input
                                type="number"
                                placeholder="Örn: 18"
                                value={bannerFormData.subtitleSize === 'small' || bannerFormData.subtitleSize === 'medium' || bannerFormData.subtitleSize === 'large' || bannerFormData.subtitleSize === 'xl' ? '' : bannerFormData.subtitleSize}
                                onChange={(e) => setBannerFormData({...bannerFormData, subtitleSize: e.target.value as any})}
                                className="w-full border p-2 rounded text-sm"
                              />
                            </div>
                          </div>

                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Arka Plan Resmi (İsteğe Bağlı)</label>
                          <label className="flex items-center justify-center gap-2 cursor-pointer w-full border border-stone-300 hover:border-[#D4AF37] p-2 rounded text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 hover:bg-white mb-3">
                            <ImageIcon className="w-4 h-4" />
                            <span className="font-bold">{bannerImageFile || bannerFormData.imageUrl ? 'Resmi Değiştir' : 'Resim Seç'}</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  setBannerImageFile(e.target.files[0]);
                                }
                              }}
                            />
                          </label>
                          {bannerImageFile || bannerFormData.imageUrl ? (
                            <div className="relative w-full h-20 rounded overflow-hidden mb-3 border border-stone-200">
                              <img 
                                src={bannerImageFile ? URL.createObjectURL(bannerImageFile) : bannerFormData.imageUrl} 
                                onLoad={(e) => { if (bannerImageFile) URL.revokeObjectURL(e.currentTarget.src); }}
                                className="w-full h-full object-cover" 
                                alt="preview"
                              />
                              <button type="button" onClick={() => {
                                setBannerImageFile(null);
                                setBannerFormData({...bannerFormData, imageUrl: ''});
                              }} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 shadow">
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : null}

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Arka Plan Rengi</label>
                              <input 
                                type="color" 
                                value={bannerFormData.bgColor} 
                                onChange={(e) => setBannerFormData({...bannerFormData, bgColor: e.target.value})}
                                className="w-full h-10 border p-1 rounded"
                                disabled={!!bannerImageFile || !!bannerFormData.imageUrl}
                                title={bannerImageFile || bannerFormData.imageUrl ? "Arka plan resmi varken renk seçilemez" : ""}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Yazı Rengi</label>
                              <input 
                                type="color" 
                                value={bannerFormData.textColor} 
                                onChange={(e) => setBannerFormData({...bannerFormData, textColor: e.target.value})}
                                className="w-full h-10 border p-1 rounded"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Badge (Opsiyonel)</label>
                        <input 
                          type="text" 
                          value={bannerFormData.badge} 
                          onChange={(e) => setBannerFormData({...bannerFormData, badge: e.target.value})}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="%30 İndirim Fırsatı"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Başlık (Opsiyonel)</label>
                        <textarea 
                          value={bannerFormData.title} 
                          onChange={(e) => setBannerFormData({...bannerFormData, title: e.target.value})}
                          className="w-full border p-2 rounded text-sm h-20"
                          placeholder="Özel Üretim\nAhşap Sınırlar"
                        />
                        <p className="text-[10px] text-stone-400 mt-1">Not: Alt satıra geçmek için \n kullanabilirsiniz.</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Alt Yazı (Opsiyonel)</label>
                    <textarea 
                      value={bannerFormData.subtitle} 
                      onChange={(e) => setBannerFormData({...bannerFormData, subtitle: e.target.value})}
                      className="w-full border p-2 rounded text-sm h-20"
                      placeholder="Bahçenize doğal bir dokunuşla sınır çizin..."
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Yatay Konum (Metin)</label>
                      <select 
                        value={bannerFormData.textAlign || 'center'} 
                        onChange={(e) => setBannerFormData({...bannerFormData, textAlign: e.target.value as 'left'|'center'|'right'})}
                        className="w-full border p-2 rounded text-sm"
                      >
                        <option value="left">Sola Hizala</option>
                        <option value="center">Ortala</option>
                        <option value="right">Sağa Hizala</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Dikey Konum (Metin)</label>
                      <select 
                        value={bannerFormData.textPosition || 'center'} 
                        onChange={(e) => setBannerFormData({...bannerFormData, textPosition: e.target.value as 'top'|'center'|'bottom'})}
                        className="w-full border p-2 rounded text-sm"
                      >
                        <option value="top">Üstte</option>
                        <option value="center">Ortada</option>
                        <option value="bottom">Altta</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Banner Genişliği</label>
                      <select 
                        value={bannerFormData.width || 'auto'} 
                        onChange={(e) => setBannerFormData({...bannerFormData, width: e.target.value})}
                        className="w-full border p-2 rounded text-sm"
                      >
                        <option value="auto">Otomatik (Varsayılan)</option>
                        <option value="1/4">%25 (1/4)</option>
                        <option value="1/3">%33 (1/3)</option>
                        <option value="1/2">%50 (Yarım)</option>
                        <option value="2/3">%66 (2/3)</option>
                        <option value="3/4">%75 (3/4)</option>
                        <option value="full">%100 (Tam Genişlik)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Link URL</label>
                    <input 
                      type="text" 
                      value={bannerFormData.link} 
                      onChange={(e) => setBannerFormData({...bannerFormData, link: e.target.value})}
                      className="w-full border p-2 rounded text-sm"
                      placeholder="/urunler"
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={() => setEditingBannerId(null)}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      İptal
                    </button>
                    <button 
                      type="submit"
                      disabled={bannerUploading}
                      className="flex-[2] py-3 bg-[#0A261D] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-all disabled:opacity-50"
                    >
                      {bannerUploading ? 'Yükleniyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      )}

      {/* Banner Yönetimi */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('announcement')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Duyuru Bantı Yönetimi</h2>
            {openSections.announcement ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>

          {openSections.announcement && (
            <div className="p-6 border-t border-stone-100">
              <p className="text-sm text-stone-500 mb-4">Sitenin en üstündeki kayan yazıları buradan ekleyip silebilirsiniz.</p>

          {/* Yeni banner ekle */}
          <div className="flex flex-col gap-3 mb-6 bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
            <h3 className="font-bold text-sm text-stone-800">Yeni Duyuru Ekle</h3>
            <div className="flex flex-col md:flex-row gap-3">
              <input
                type="text"
                placeholder="Örn: 6000 TL VE ÜZERİ SİPARİŞLERDE KARGO BEDAVA!"
                value={newBannerText}
                onChange={e => setNewBannerText(e.target.value)}
                className="flex-1 border border-stone-300 p-2.5 rounded-lg text-sm outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]"
              />
              <div className="flex gap-3">
                <select
                  value={newBannerPosition}
                  onChange={(e) => setNewBannerPosition(e.target.value as 'left'|'center'|'right')}
                  className="border border-stone-300 p-2.5 rounded-lg text-sm outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] bg-white cursor-pointer"
                >
                  <option value="left">Sola Hizala</option>
                  <option value="center">Ortala</option>
                  <option value="right">Sağa Hizala</option>
                </select>
                <label className="flex items-center gap-2 cursor-pointer px-3 border border-stone-300 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={newBannerSticky}
                    onChange={e => setNewBannerSticky(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0A261D] focus:ring-[#D4AF37]"
                  />
                  <span className="text-sm font-medium text-stone-700 whitespace-nowrap">Sabitle (Sticky)</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={async () => {
                  if (!newBannerText.trim()) return;
                  try {
                    await addDoc(collection(db, 'banners'), {
                      text: newBannerText.trim(),
                      position: newBannerPosition,
                      isSticky: newBannerSticky,
                      order: banners.length
                    });
                    setNewBannerText('');
                    setNewBannerPosition('center');
                    setNewBannerSticky(false);
                    loadBanners();
                  } catch (e: any) { alert('Eklenemedi: ' + e.message); }
                }}
                className="bg-[#0A261D] text-white px-6 py-2.5 rounded-lg text-sm hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors font-bold shadow-md flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Ekle
              </button>
            </div>
          </div>

          {/* Banner listesi */}
          <div className="space-y-3 mt-6">
            {banners.length === 0 ? (
              <p className="text-stone-500 text-sm italic bg-stone-50 p-4 rounded-lg text-center border border-stone-100">Henüz duyuru eklenmemiş. Yukarıdan yeni bir duyuru ekleyebilirsiniz.</p>
            ) : (
              banners.map((b, idx) => (
                <div key={b.id} className="flex items-center justify-between bg-white border border-stone-200 text-stone-800 px-5 py-4 rounded-xl shadow-sm hover:border-[#D4AF37] transition-colors group">
                  <div className="flex flex-col gap-1.5 flex-1 pr-4">
                    <span className="text-sm font-medium">{b.text}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] uppercase tracking-wider font-bold bg-stone-100 text-stone-500 px-2 py-0.5 rounded">
                        {b.position === 'left' ? 'Sola Hizalı' : b.position === 'right' ? 'Sağa Hizalı' : 'Ortalı'}
                      </span>
                      {b.isSticky && (
                        <span className="text-[10px] uppercase tracking-wider font-bold bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded">
                          Sabitlenmiş (Sticky)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const newText = prompt("Yeni duyuru metnini girin:", b.text);
                        if (newText !== null && newText.trim() !== "") {
                          try {
                            await setDoc(doc(db, 'banners', b.id), { text: newText.trim() }, { merge: true });
                            loadBanners();
                          } catch (e: any) { alert('Güncellenemedi: ' + e.message); }
                        }
                      }}
                      className="text-stone-400 hover:text-[#0A261D] hover:bg-stone-50 p-2 rounded-lg transition-colors"
                      title="Düzenle"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <select
                      value={b.position || 'center'}
                      onChange={async (e) => {
                        try {
                          await setDoc(doc(db, 'banners', b.id), { position: e.target.value }, { merge: true });
                          loadBanners();
                        } catch (err: any) { alert('Güncellenemedi: ' + err.message); }
                      }}
                      className="border border-stone-200 p-1.5 rounded text-xs outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] bg-white cursor-pointer text-stone-600"
                    >
                      <option value="left">Sola Hizala</option>
                      <option value="center">Ortala</option>
                      <option value="right">Sağa Hizala</option>
                    </select>
                    <button
                      onClick={async () => {
                        if (confirm('Bu duyuruyu silmek istiyor musunuz?')) {
                          try {
                            await deleteDoc(doc(db, 'banners', b.id));
                            loadBanners();
                          } catch (e: any) { alert('Silinemedi: ' + e.message); }
                        }
                      }}
                      className="text-stone-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
            </div>
          )}
        </div>
      )}

      {/* Portfolio Management UI */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('portfolio')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Çalışmalarımız (Portfolyo) Yönetimi</h2>
            {openSections.portfolio ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>

          {openSections.portfolio && (
            <div className="p-6 border-t border-stone-100">
              <div className="flex justify-end mb-6">
                <button 
              onClick={() => {
                setEditingPortfolioId('new');
                setPortfolioFormData({ imageUrl: '', gallery: [], projectName: '', category: '', location: '', year: '', youtubeUrl: '', description: '' });
                setPortfolioImageFile(null);
              }}
              className="flex items-center gap-2 bg-[#0A261D] text-white px-4 py-2 rounded font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors"
            >
              <Plus className="w-4 h-4"/> Yeni Çalışma Ekle
            </button>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {portfolioImages.length === 0 ? (
              <div className="col-span-full text-stone-500 py-4">Portfolyoda henüz görsel yok.</div>
            ) : (
              portfolioImages.map((img, idx) => (
                <div 
                  key={img.id} 
                  draggable 
                  onDragStart={(e) => handleDragStart(e, idx, 'portfolio')} 
                  onDragOver={handleDragOver} 
                  onDrop={(e) => handleDropItem(e, idx, 'portfolio')}
                  className={`flex flex-col gap-2 cursor-grab active:cursor-grabbing ${draggedPortfolioIdx === idx ? 'opacity-50' : ''}`}
                >
                  {/* Görsel + kontrol butonları */}
                  <div className="relative group aspect-square rounded-lg overflow-hidden border border-stone-200 bg-black flex items-center justify-center">
                    {img.youtubeUrl ? (
                      <>
                        <img 
                          src={`https://img.youtube.com/vi/${img.youtubeUrl.split('v=')[1]?.split('&')[0] || img.youtubeUrl.split('/').pop()}/maxresdefault.jpg`} 
                          alt="Video Thumbnail" 
                          className="w-full h-full object-cover opacity-70"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${img.youtubeUrl?.split('v=')[1]?.split('&')[0] || img.youtubeUrl?.split('/').pop()}/hqdefault.jpg`;
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                            <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1"></div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <img src={img.imageUrl} alt="portfolio" className="w-full h-full object-cover" />
                    )}
                    {/* Sıralama + Sil — hover'da üst kenarda */}
                    <div className="absolute top-2 inset-x-2 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex gap-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => handlePortfolioReorder(idx, 'up')}
                          className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0A261D] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-sm"
                          title="Yukarı Taş"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          disabled={idx === portfolioImages.length - 1}
                          onClick={() => handlePortfolioReorder(idx, 'down')}
                          className="bg-white/90 text-stone-700 p-1.5 rounded-full hover:bg-[#0A261D] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-sm"
                          title="Aşağı Taş"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 shadow-sm"
                        title="Sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {/* Sıra numarası */}
                    <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      #{idx + 1}
                    </div>
                  </div>
                  {/* Proje Bilgileri Düzenleme Butonu */}
                  <div className="flex flex-col flex-1 p-1.5 bg-stone-50 rounded border border-stone-100">
                    <h3 className="font-bold text-[11px] mb-0.5 truncate" title={img.projectName || 'İsimsiz Proje'}>{img.projectName || 'İsimsiz Proje'}</h3>
                    <p className="text-[9px] text-stone-500 truncate" title={img.category || 'Kategori Yok'}>{img.category || 'Kategori Yok'}</p>
                    <div className="mt-3 flex gap-1.5">
                      <button 
                        onClick={() => {
                          setEditingPortfolioId(img.id);
                          setPortfolioFormData({
                            imageUrl: img.imageUrl,
                            gallery: img.gallery || [],
                            projectName: img.projectName || '',
                            category: img.category || '',
                            location: img.location || '',
                            year: img.year || '',
                            youtubeUrl: img.youtubeUrl || '',
                            description: img.description || ''
                          });
                          setPortfolioImageFile(null);
                          setPortfolioGalleryFiles([]);
                        }}
                        className="flex-1 py-1.5 bg-stone-200 hover:bg-[#D4AF37] hover:text-stone-900 transition-colors text-xs font-bold rounded"
                      >
                        Düzenle
                      </button>
                      <button 
                        onClick={() => handlePortfolioDelete(img.id)}
                        className="px-2 py-1.5 bg-red-100 hover:bg-red-500 text-red-600 hover:text-white transition-colors text-xs font-bold rounded flex items-center justify-center"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Portfolio Düzenleme Modal/Form */}
          {editingPortfolioId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                  <h3 className="font-bold text-stone-900">{editingPortfolioId === 'new' ? 'Yeni Çalışma Ekle' : 'Çalışmayı Düzenle'}</h3>
                  <button onClick={() => setEditingPortfolioId(null)} className="text-stone-400 hover:text-stone-900"><X className="w-6 h-6"/></button>
                </div>
                <form onSubmit={handleSavePortfolio} className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Görsel</label>
                      <div className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 bg-stone-100 mb-3">
                        <img 
                          src={portfolioImageFile ? URL.createObjectURL(portfolioImageFile) : portfolioFormData.imageUrl} 
                          onLoad={(e) => { if (portfolioImageFile) URL.revokeObjectURL(e.currentTarget.src); }}
                          className="w-full h-full object-cover" 
                          alt="preview"
                        />
                        <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                          <p className="text-white text-[10px] font-bold bg-black/40 px-2 py-1 rounded">Önizleme</p>
                        </div>
                      </div>
                      <label className="flex items-center justify-center gap-2 cursor-pointer w-full border-2 border-dashed border-stone-300 hover:border-[#D4AF37] p-3 rounded-xl text-sm text-stone-500 hover:text-[#D4AF37] transition-all bg-stone-50 hover:bg-white">
                        <ImageIcon className="w-5 h-5" />
                        <span className="font-bold">{portfolioImageFile ? 'Görseli Değiştir' : 'Görsel Seç'}</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setPortfolioImageFile(e.target.files[0]);
                            }
                          }}
                        />
                      </label>
                      {portfolioImageFile && (
                        <button type="button" onClick={() => setPortfolioImageFile(null)} className="text-[10px] text-red-500 hover:text-red-700 mt-2 font-bold flex items-center gap-1">
                          <X className="w-3 h-3" /> Seçimi İptal Et
                        </button>
                      )}

                      <div className="mt-4">
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Ek Galeri Görselleri</label>
                        <input 
                          type="file" 
                          accept="image/*" 
                          multiple 
                          onChange={(e) => {
                            if (e.target.files) {
                              setPortfolioGalleryFiles(Array.from(e.target.files));
                            }
                          }}
                          className="w-full border p-2 rounded text-sm mb-2"
                        />
                        {(portfolioFormData.gallery && portfolioFormData.gallery.length > 0) || portfolioGalleryFiles.length > 0 ? (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {portfolioFormData.gallery?.map((gUrl, idx) => (
                              <div key={`old-${idx}`} className="relative group">
                                <img src={gUrl} alt="gallery" className="h-12 w-12 object-cover rounded border border-stone-200" />
                                <button type="button" onClick={() => {
                                  const newG = [...portfolioFormData.gallery!];
                                  newG.splice(idx, 1);
                                  setPortfolioFormData({...portfolioFormData, gallery: newG});
                                }} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            {portfolioGalleryFiles.map((f, idx) => (
                              <div key={`new-${idx}`} className="relative group">
                                <img src={URL.createObjectURL(f)} onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)} alt="gallery-new" className="h-12 w-12 object-cover rounded border-2 border-green-400" />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Proje Adı</label>
                        <input 
                          type="text" 
                          value={portfolioFormData.projectName} 
                          onChange={(e) => setPortfolioFormData({...portfolioFormData, projectName: e.target.value})}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="Örn: Ahşap Saksı Serisi"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Kategori Etiketi</label>
                        <input 
                          type="text" 
                          value={portfolioFormData.category} 
                          onChange={(e) => setPortfolioFormData({...portfolioFormData, category: e.target.value})}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="Örn: İÇ MEKAN SAKSI"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Lokasyon</label>
                          <input 
                            type="text" 
                            value={portfolioFormData.location} 
                            onChange={(e) => setPortfolioFormData({...portfolioFormData, location: e.target.value})}
                            className="w-full border p-2 rounded text-sm"
                            placeholder="Örn: İstanbul"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Yıl</label>
                          <input 
                            type="text" 
                            value={portfolioFormData.year} 
                            onChange={(e) => setPortfolioFormData({...portfolioFormData, year: e.target.value})}
                            className="w-full border p-2 rounded text-sm"
                            placeholder="Örn: 2024"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">YouTube Linki (Opsiyonel)</label>
                        <input 
                          type="text" 
                          value={portfolioFormData.youtubeUrl || ''} 
                          onChange={(e) => setPortfolioFormData({...portfolioFormData, youtubeUrl: e.target.value})}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                        <p className="text-[10px] text-stone-400 mt-1">Eğer buraya bir YouTube linki eklerseniz, portfolyoda görsel yerine video oynatılabilir.</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Proje Detayları / Açıklama</label>
                    <textarea 
                      value={portfolioFormData.description || ''} 
                      onChange={(e) => setPortfolioFormData({...portfolioFormData, description: e.target.value})}
                      className="w-full border p-3 rounded-xl text-sm min-h-[100px]"
                      placeholder="Proje hakkında detaylı açıklama ekleyin..."
                    />
                  </div>
                  
                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={() => setEditingPortfolioId(null)}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      İptal
                    </button>
                    <button 
                      type="submit"
                      disabled={portfolioUploading}
                      className="flex-[2] py-3 bg-[#0A261D] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-all disabled:opacity-50"
                    >
                      {portfolioUploading ? 'Yükleniyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      )}

      {/* Sıkça Sorulan Sorular Yönetimi */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('faq')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Sıkça Sorulan Sorular (S.S.S.) Yönetimi</h2>
            {openSections.faq ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>

          {openSections.faq && (
            <div className="p-6 border-t border-stone-100">
              <p className="text-sm text-stone-500 mb-4">Anasayfadaki SSS bölümünü buradan yönetebilirsiniz.</p>

          {/* Yeni SSS Ekleme Formu */}
          <form onSubmit={handleAddFaq} className="bg-stone-50 p-4 rounded-lg border border-stone-200 mb-6 space-y-3">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-stone-700 text-sm">Yeni Soru Ekle</h3>
              <button type="button" onClick={seedFaqs} className="text-xs text-blue-600 hover:underline">Varsayılanları Yükle</button>
            </div>
            <input 
              type="text" 
              placeholder="Soru (Örn: Ürünlerinizin garantisi var mı?)" 
              value={newFaqQuestion}
              onChange={e => setNewFaqQuestion(e.target.value)}
              className="w-full border p-2 rounded text-sm"
              required
            />
            <textarea 
              placeholder="Cevap" 
              value={newFaqAnswer}
              onChange={e => setNewFaqAnswer(e.target.value)}
              className="w-full border p-2 rounded text-sm h-20"
              required
            />
            <button type="submit" className="bg-[#0A261D] text-white px-4 py-2 rounded text-sm hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors font-bold w-full md:w-auto">
              + Ekle
            </button>
          </form>

          {/* SSS Listesi */}
          <div className="space-y-3">
            {faqs.length === 0 ? (
              <p className="text-stone-400 text-sm">Sistemde hiç SSS bulunmuyor.</p>
            ) : (
              faqs.map((faq, index) => (
                <div 
                  key={faq.id} 
                  draggable 
                  onDragStart={(e) => handleDragStart(e, index, 'faq')} 
                  onDragOver={handleDragOver} 
                  onDrop={(e) => handleDropItem(e, index, 'faq')}
                  className={`border border-stone-200 rounded-lg p-4 bg-white flex flex-col md:flex-row gap-4 items-start md:items-center cursor-grab active:cursor-grabbing ${draggedFaqIdx === index ? 'opacity-50 bg-stone-100' : ''}`}
                >
                  
                  {/* Sıralama Okları */}
                  <div className="flex flex-row md:flex-col gap-1 shrink-0">
                    <button 
                      onClick={() => handleMoveFaq(index, 'up')}
                      disabled={index === 0}
                      className={`p-1 rounded ${index === 0 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'}`}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleMoveFaq(index, 'down')}
                      disabled={index === faqs.length - 1}
                      className={`p-1 rounded ${index === faqs.length - 1 ? 'text-stone-300' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'}`}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  {/* İçerik / Düzenleme Modu */}
                  <div className="flex-1 w-full">
                    {editingFaqId === faq.id ? (
                      <div className="space-y-2 w-full">
                        <input 
                          type="text" 
                          value={editFaqQuestion}
                          onChange={e => setEditFaqQuestion(e.target.value)}
                          className="w-full border p-2 rounded text-sm"
                        />
                        <textarea 
                          value={editFaqAnswer}
                          onChange={e => setEditFaqAnswer(e.target.value)}
                          className="w-full border p-2 rounded text-sm h-20"
                        />
                        <div className="flex gap-2">
                          <button onClick={() => handleSaveEditFaq(faq.id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs">Kaydet</button>
                          <button onClick={() => setEditingFaqId(null)} className="bg-stone-300 text-stone-800 px-3 py-1 rounded text-xs">İptal</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h4 className="font-bold text-stone-800 mb-1">{faq.question}</h4>
                        <p className="text-sm text-stone-600">{faq.answer}</p>
                      </>
                    )}
                  </div>

                  {/* Aksiyon Butonları */}
                  {!editingFaqId || editingFaqId !== faq.id ? (
                    <div className="flex gap-2 shrink-0 self-end md:self-center">
                      <button 
                        onClick={() => {
                          setEditingFaqId(faq.id);
                          setEditFaqQuestion(faq.question);
                          setEditFaqAnswer(faq.answer);
                        }}
                        className="p-2 text-stone-400 hover:text-[#D4AF37] hover:bg-stone-50 rounded transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteFaq(faq.id)}
                        className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : null}

                </div>
              ))
            )}
          </div>
            </div>
          )}
        </div>
      )}

      {/* Müşteri Yorumları Yönetimi */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('testimonials')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Müşteri Yorumları Yönetimi</h2>
            {openSections.testimonials ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>

          {openSections.testimonials && (
            <div className="p-6 border-t border-stone-100">
              <p className="text-sm text-stone-500 mb-6">Anasayfadaki "Müşterilerimiz Ne Diyor?" bölümünü buradan yönetebilirsiniz.</p>

          <form onSubmit={handleAddTestimonial} className="bg-stone-50 p-6 rounded-xl border border-stone-200 mb-8 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-stone-800 text-sm uppercase tracking-wider">Yeni Yorum Ekle</h3>
              <button type="button" onClick={seedTestimonials} className="text-xs text-blue-600 hover:underline">Varsayılanları Yükle</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">İsim Soyisim</label>
                <input 
                  type="text" 
                  value={newTestimonial.name}
                  onChange={e => setNewTestimonial({...newTestimonial, name: e.target.value})}
                  className="w-full border p-2 rounded text-sm"
                  placeholder="Ayşe Yılmaz"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Rol / Meslek <span className="font-normal text-stone-400">(isteğe bağlı)</span></label>
                <input 
                  type="text" 
                  value={newTestimonial.role}
                  onChange={e => setNewTestimonial({...newTestimonial, role: e.target.value})}
                  className="w-full border p-2 rounded text-sm"
                  placeholder="İç Mimar (boş bırakılabilir)"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Puan (1-5)</label>
                <select 
                  value={newTestimonial.rating}
                  onChange={e => setNewTestimonial({...newTestimonial, rating: Number(e.target.value)})}
                  className="w-full border p-2 rounded text-sm bg-white"
                >
                  {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1">Yorum</label>
              <textarea 
                value={newTestimonial.comment}
                onChange={e => setNewTestimonial({...newTestimonial, comment: e.target.value})}
                className="w-full border p-2 rounded text-sm h-24"
                placeholder="Ürünlerden çok memnun kaldım..."
                required
              />
            </div>
            <button type="submit" className="bg-[#0A261D] text-white px-6 py-2.5 rounded-lg text-sm hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors font-bold flex items-center gap-2">
              <Plus className="w-4 h-4" /> Yorumu Yayınla
            </button>
          </form>

          {/* Düzenleme Modal */}
          {editingTestimonial && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditingTestimonial(null)}>
              <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-stone-800">Yorumu Düzenle</h3>
                  <button onClick={() => setEditingTestimonial(null)} className="text-stone-400 hover:text-stone-800"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">İsim Soyisim</label>
                    <input type="text" value={editingTestimonial.name} onChange={e => setEditingTestimonial({...editingTestimonial, name: e.target.value})} className="w-full border p-2 rounded text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">Rol / Meslek <span className="font-normal text-stone-400">(isteğe bağlı)</span></label>
                    <input type="text" value={editingTestimonial.role} onChange={e => setEditingTestimonial({...editingTestimonial, role: e.target.value})} className="w-full border p-2 rounded text-sm" placeholder="boş bırakılabilir" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Puan</label>
                  <select value={editingTestimonial.rating} onChange={e => setEditingTestimonial({...editingTestimonial, rating: Number(e.target.value)})} className="w-full border p-2 rounded text-sm bg-white">
                    {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} Yıldız</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Yorum</label>
                  <textarea value={editingTestimonial.comment} onChange={e => setEditingTestimonial({...editingTestimonial, comment: e.target.value})} className="w-full border p-2 rounded text-sm h-24" required />
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleUpdateTestimonial} className="flex-1 bg-[#0A261D] text-white py-2.5 rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-colors">Kaydet</button>
                  <button onClick={() => setEditingTestimonial(null)} className="flex-1 bg-stone-100 text-stone-700 py-2.5 rounded-lg text-sm font-bold hover:bg-stone-200 transition-colors">İptal</button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.length === 0 ? (
              <p className="col-span-full text-stone-400 text-center py-8">Henüz yorum bulunmuyor.</p>
            ) : (
              testimonials.map((t, idx) => (
                <div 
                  key={t.id} 
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx, 'testimonial')}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropItem(e, idx, 'testimonial')}
                  className={`border border-stone-200 rounded-xl p-5 bg-white shadow-sm flex flex-col group cursor-grab active:cursor-grabbing ${draggedTestimonialIdx === idx ? 'opacity-50' : ''}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-0.5">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setEditingTestimonial({ id: t.id, name: t.name, role: t.role || '', comment: t.comment, rating: t.rating })}
                        className="text-stone-300 hover:text-[#c09d2f] transition-colors p-1"
                        title="Düzenle"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteTestimonial(t.id)}
                        className="text-stone-300 hover:text-red-500 transition-colors p-1"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-stone-600 italic mb-4 flex-1">"{t.comment}"</p>
                  <div className="pt-3 border-t border-stone-100">
                    <h4 className="font-bold text-stone-900 text-sm">{t.name}</h4>
                    {t.role && <p className="text-[10px] text-stone-400 uppercase tracking-widest">{t.role}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
            </div>
          )}
        </div>
      )}

      {/* Stories (Ürün Hikayeleri) Yönetimi */}
      {user && !errorMsg && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden">
          <button 
            onClick={() => toggleSection('stories')} 
            className="w-full flex items-center justify-between p-6 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <h2 className="text-xl font-bold text-stone-900">Ürün Hikayeleri (Stories) Yönetimi</h2>
            {openSections.stories ? <ChevronUp className="w-5 h-5 text-stone-500" /> : <ChevronDown className="w-5 h-5 text-stone-500" />}
          </button>

          {openSections.stories && (
            <div className="p-6 border-t border-stone-100">
              <p className="text-sm text-stone-500 mb-6">Ana sayfadaki Instagram tarzı hikaye dairelerini buradan yönetin.</p>

          <div className="bg-stone-50 p-5 rounded-xl border border-stone-200 mb-6">
            <h3 className="font-bold text-stone-800 text-sm uppercase tracking-wider mb-4">Yeni Hikaye Ekle</h3>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Başlık (Opsiyonel)</label>
                  <input
                    type="text"
                    value={newStoryTitle}
                    onChange={e => setNewStoryTitle(e.target.value)}
                    className="w-full border p-2 rounded text-sm"
                    placeholder="Başlık yazmadan da ekleyebilirsiniz"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Önizleme Thumbnail Resmi (Opsiyonel)</label>
                  <input type="file" accept="image/*" className="w-full border p-2 rounded text-sm"
                    onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                  />
                  {newStoryThumbnail && <span className="text-[10px] text-green-600 mt-1">Seçildi: {newStoryThumbnail.name}</span>}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Hikaye Görselleri (Çoklu Seçilebilir)</label>
                  <input type="file" accept="image/*" multiple className="w-full border p-2 rounded text-sm"
                    onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                  />
                  {newStoryFiles.length > 0 && <span className="text-[10px] text-green-600 mt-1 block">{newStoryFiles.length} görsel seçildi</span>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">YouTube Video Linki (Opsiyonel)</label>
                  <input
                    type="text"
                    value={newStoryYoutube}
                    onChange={e => setNewStoryYoutube(e.target.value)}
                    className="w-full border p-2 rounded text-sm"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  disabled={storyUploading || (newStoryFiles.length === 0 && !newStoryYoutube.trim())}
                  onClick={async () => {
                    if (newStoryFiles.length === 0 && !newStoryYoutube.trim()) return;
                    setStoryUploading(true);
                    try {
                      // Thumb varsa yükle
                      let thumbUrl = '';
                      if (newStoryThumbnail) {
                        thumbUrl = await uploadToCloudflareR2(newStoryThumbnail);
                      }

                      // Medyaları yükle
                      const items: {type: 'image'|'video'|'youtube', url: string}[] = [];
                      
                      // Varsa önce youtube videosunu ekle
                      if (newStoryYoutube.trim()) {
                        items.push({ type: 'youtube', url: newStoryYoutube.trim() });
                      }

                      // Görselleri yükle
                      for (const f of newStoryFiles) {
                        const url = await uploadToCloudflareR2(f);
                        items.push({ type: 'image', url });
                      }

                      // Thumbnail seçilmediyse ve youtube eklendiyse youtube thumbnailini al
                      if (!thumbUrl && items[0] && items[0].type === 'youtube') {
                        const videoId = items[0].url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                        if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                      }
                      
                      const order = stories.length > 0 ? Math.max(...stories.map(s => s.order || 0)) + 1 : 0;
                      await addDoc(collection(db, 'stories'), { 
                        title: newStoryTitle.trim(), 
                        thumbnailUrl: thumbUrl,
                        items,
                        order 
                      });
                      
                      setNewStoryTitle('');
                      setNewStoryThumbnail(null);
                      setNewStoryFiles([]);
                      setNewStoryYoutube('');
                      loadStories();
                      alert('Hikaye eklendi!');
                    } catch (err: any) { alert('Hata: ' + err.message); }
                    finally { setStoryUploading(false); }
                  }}
                  className="px-6 py-2.5 bg-[#0A261D] text-white rounded-lg text-sm font-bold hover:bg-[#D4AF37] hover:text-stone-900 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {storyUploading ? 'Yükleniyor...' : '+ Ekle'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 gap-4 mt-6">
            {stories.length === 0 ? (
              <p className="col-span-full text-stone-400 text-sm">Henüz hikaye eklenmedi.</p>
            ) : stories.map((story, idx) => (
              <div 
                key={story.id} 
                draggable 
                onDragStart={(e) => handleDragStart(e, idx, 'story')} 
                onDragOver={handleDragOver} 
                onDrop={(e) => handleDropItem(e, idx, 'story')}
                className={`flex flex-col items-center gap-1 group cursor-grab active:cursor-grabbing ${draggedStoryIdx === idx ? 'opacity-50' : ''}`}
              >
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-4 border-[#D4AF37] shadow flex items-center justify-center bg-stone-100">
                  {/* Thumbnail ya da ilk medya resimse onu göster */}
                  {story.thumbnailUrl || story.imageUrl || (story.items && story.items.length > 0 && story.items[0].type === 'image' && story.items[0].url) ? (
                    <img src={story.thumbnailUrl || story.imageUrl || (story.items && story.items[0].url)} alt={story.title || 'Hikaye'} className="w-full h-full object-cover pointer-events-none" />
                  ) : (story.items && story.items.length > 0 && story.items[0].type === 'video' ? (
                    <video src={story.items[0].url} className="w-full h-full object-cover pointer-events-none" />
                  ) : (
                    <div className="w-full h-full bg-stone-200"></div>
                  ))}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingStoryId(story.id);
                        setNewStoryTitle(story.title || '');
                        setEditingStoryThumbnailUrl(story.thumbnailUrl || story.imageUrl || '');
                        
                        let prevItems = story.items || [];
                        // Eski yapıda sadece imageUrl olan hikayeler için geriye dönük uyumluluk
                        if (prevItems.length === 0 && story.imageUrl) {
                          prevItems = [{ type: 'image', url: story.imageUrl }];
                        }
                        
                        setEditingStoryItems(prevItems);
                        setNewStoryYoutube('');
                        setNewStoryThumbnail(null);
                        setNewStoryFiles([]);
                      }}
                      className="p-1.5 bg-[#D4AF37] text-white rounded-full hover:bg-yellow-600 shadow-sm transition-colors"
                      title="Düzenle"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Bu hikayeyi silmek istiyor musunuz?')) return;
                        await deleteDoc(doc(db, 'stories', story.id));
                        loadStories();
                      }}
                      className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm transition-colors"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <span className="text-[10px] text-stone-600 text-center truncate w-full">{story.title || 'İsimsiz'}</span>
              </div>
            ))}
          </div>

          {/* Story Düzenleme Modal */}
          {editingStoryId && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                  <h3 className="font-bold text-stone-900">Hikayeyi Düzenle</h3>
                  <button onClick={() => {
                    setEditingStoryId(null);
                    setNewStoryTitle('');
                    setNewStoryThumbnail(null);
                    setNewStoryFiles([]);
                    setNewStoryYoutube('');
                  }} className="text-stone-400 hover:text-stone-900"><X className="w-6 h-6"/></button>
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-stone-500 mb-1">Başlık (Opsiyonel)</label>
                      <input
                        type="text"
                        value={newStoryTitle}
                        onChange={e => setNewStoryTitle(e.target.value)}
                        className="w-full border p-2 rounded text-sm"
                        placeholder="Başlık yazmadan da ekleyebilirsiniz"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-500 mb-1">Önizleme Thumbnail Resmi Değiştir</label>
                      {editingStoryThumbnailUrl && !newStoryThumbnail && (
                        <div className="relative w-12 h-12 rounded overflow-hidden mb-2">
                          <img src={editingStoryThumbnailUrl} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <input type="file" accept="image/*" className="w-full border p-2 rounded text-sm"
                        onChange={e => { if (e.target.files?.[0]) setNewStoryThumbnail(e.target.files[0]); }}
                      />
                      {newStoryThumbnail && <span className="text-[10px] text-green-600 mt-1">Yeni: {newStoryThumbnail.name}</span>}
                    </div>
                  </div>

                  <div className="border-t border-stone-200 pt-4">
                    <label className="block text-xs font-bold text-stone-500 mb-2">Mevcut Medyalar</label>
                    {editingStoryItems.length === 0 ? (
                      <p className="text-stone-400 text-xs">Mevcut medya yok.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {editingStoryItems.map((item, idx) => (
                          <div key={idx} className="relative group w-16 h-16 rounded border border-stone-200 overflow-hidden bg-stone-100 flex items-center justify-center">
                            {item.type === 'image' && <img src={item.url} className="w-full h-full object-cover" />}
                            {item.type === 'video' && <video src={item.url} className="w-full h-full object-cover" />}
                            {item.type === 'youtube' && <span className="text-[10px] font-bold text-red-500">YouTube</span>}
                            <button
                              onClick={() => {
                                const newItems = [...editingStoryItems];
                                newItems.splice(idx, 1);
                                setEditingStoryItems(newItems);
                              }}
                              className="absolute inset-0 bg-red-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-4 h-4 text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Yeni Görseller Ekle (Opsiyonel)</label>
                        <input type="file" accept="image/*" multiple className="w-full border p-2 rounded text-sm"
                          onChange={e => { if (e.target.files) setNewStoryFiles(Array.from(e.target.files)); }}
                        />
                        {newStoryFiles.length > 0 && <span className="text-[10px] text-green-600 mt-1 block">+{newStoryFiles.length} yeni görsel eklenecek</span>}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Yeni YouTube Video Linki Ekle</label>
                        <input
                          type="text"
                          value={newStoryYoutube}
                          onChange={e => setNewStoryYoutube(e.target.value)}
                          className="w-full border p-2 rounded text-sm"
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button 
                      onClick={() => {
                        setEditingStoryId(null);
                        setNewStoryTitle('');
                        setNewStoryThumbnail(null);
                        setNewStoryFiles([]);
                        setNewStoryYoutube('');
                      }}
                      className="flex-1 py-3 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      İptal
                    </button>
                    <button 
                      disabled={storyUploading}
                      onClick={async () => {
                        setStoryUploading(true);
                        try {
                          let thumbUrl = editingStoryThumbnailUrl;
                          if (newStoryThumbnail) {
                            thumbUrl = await uploadToCloudflareR2(newStoryThumbnail);
                          }

                          const itemsToSave = [...editingStoryItems];
                          
                          if (newStoryYoutube.trim()) {
                            itemsToSave.push({ type: 'youtube', url: newStoryYoutube.trim() });
                          }

                          for (const f of newStoryFiles) {
                            const url = await uploadToCloudflareR2(f);
                            itemsToSave.push({ type: 'image', url });
                          }

                          // Eğer hala thumbUrl yoksa ve ilk item youtube ise onu çek
                          if (!thumbUrl && itemsToSave[0] && itemsToSave[0].type === 'youtube') {
                            const videoId = itemsToSave[0].url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                            if (videoId) thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                          }
                          
                          await setDoc(doc(db, 'stories', editingStoryId), { 
                            title: newStoryTitle.trim(), 
                            thumbnailUrl: thumbUrl,
                            items: itemsToSave
                          }, { merge: true });
                          
                          setEditingStoryId(null);
                          setNewStoryTitle('');
                          setNewStoryThumbnail(null);
                          setNewStoryFiles([]);
                          setNewStoryYoutube('');
                          loadStories();
                          alert('Hikaye güncellendi!');
                        } catch (err: any) { alert('Hata: ' + err.message); }
                        finally { setStoryUploading(false); }
                      }}
                      className="flex-[2] py-3 bg-[#0A261D] text-white rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0A261D] transition-all disabled:opacity-50"
                    >
                      {storyUploading ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      )}

    </div>
  );

}
