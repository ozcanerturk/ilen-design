export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  oldPrice?: number;
  discount?: string;
  imageUrl: string;
  gallery?: string[];
  category: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  youtubeUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  dimensions?: {
    width?: string;
    depth?: string;
    height?: string;
  };
  createdAt?: { seconds: number; nanoseconds: number };
  isLowStock?: boolean;
  isActive?: boolean;
  isPriceDropped?: boolean;
  youtubePosition?: 'gallery' | 'description'; // 'gallery': Resimlerin arasında, 'description': Şu anki hali (açıklamanın altında/yanında vb)
  order?: number;
}

export interface CartItem extends Product {
  quantity: number;
}
