// Must match server/src/constants.js.
export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

export const STATUS_LABELS = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest added' },
  { value: 'createdAt', label: 'Oldest added' },
  { value: '-appliedDate', label: 'Applied date (newest)' },
  { value: 'appliedDate', label: 'Applied date (oldest)' },
];

export const DEFAULT_SORT = '-createdAt';
