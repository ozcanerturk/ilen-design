import AdminClient from '../AdminClient';

export const dynamic = 'force-dynamic';

// /admin/*** her alt-yolun aynisi - AdminPanel kendi icindeki sekme state'i
// ile yonetiyor (React Router'a bagli degil). URL'deki slug onemli degil.
export default function AdminCatchAllPage() {
  return <AdminClient />;
}
