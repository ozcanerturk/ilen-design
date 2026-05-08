export type AdminAccessState = 'loading' | 'login' | 'unauthorized' | 'authorized';

type AdminAccessInput = {
  loading: boolean;
  user: unknown;
  isAdmin: boolean;
};

export const getAdminAccessState = ({ loading, user, isAdmin }: AdminAccessInput): AdminAccessState => {
  if (loading) return 'loading';
  if (!user) return 'login';
  if (!isAdmin) return 'unauthorized';
  return 'authorized';
};

