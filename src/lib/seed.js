const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString()
const u = (id) => `https://images.unsplash.com/${id}?w=600&q=80&auto=format&fit=crop`

export const CATEGORIES = ['top', 'bottom', 'outerwear', 'dress', 'shoes', 'accessory']
export const CATEGORY_LABEL = { top: 'Tops', bottom: 'Bottoms', outerwear: 'Outerwear', dress: 'Dresses', shoes: 'Shoes', accessory: 'Accessories' }
export const CATEGORY_SINGULAR = { top: 'Top', bottom: 'Bottom', outerwear: 'Outerwear', dress: 'Dress', shoes: 'Shoes', accessory: 'Accessory' }
export const STYLES = ['casual', 'smart_casual', 'formal', 'streetwear', 'minimalist', 'sporty', 'boho']
export const SEASONS = ['spring', 'summer', 'fall', 'winter', 'all_season']

export const OCCASIONS = [
  { id: 'casual', label: 'Casual' },
  { id: 'work', label: 'Work' },
  { id: 'date', label: 'Date night' },
  { id: 'outdoor', label: 'Outdoors' },
  { id: 'party', label: 'Night out' },
  { id: 'travel', label: 'Travel' },
]
export const MOODS = ['Classic', 'Minimalist', 'Bold', 'Playful', 'Cozy', 'Sharp']

export function seedWardrobe() {
  return [
    { id: 's1', name: 'White Oxford Shirt', category: 'top', colors: ['white'], style: ['smart_casual'], season: ['spring', 'all_season'], imageUrl: u('photo-1602810318383-e386cc2a3ccf'), lastWorn: daysAgo(2), timesWorn: 12, price: 60 },
    { id: 's2', name: 'Navy Slim Chinos', category: 'bottom', colors: ['navy'], style: ['smart_casual', 'casual'], season: ['all_season'], imageUrl: u('photo-1624378439575-d8705ad7ae80'), lastWorn: daysAgo(7), timesWorn: 28, price: 70 },
    { id: 's3', name: 'Black Leather Jacket', category: 'outerwear', colors: ['black'], style: ['streetwear'], season: ['fall', 'spring'], imageUrl: u('photo-1551028719-00167b16eac5'), lastWorn: daysAgo(3), timesWorn: 45, price: 320 },
    { id: 's4', name: 'White Sneakers', category: 'shoes', colors: ['white'], style: ['casual', 'minimalist'], season: ['all_season'], imageUrl: u('photo-1542291026-7eec264c27ff'), lastWorn: daysAgo(0), timesWorn: 67, price: 110 },
    { id: 's5', name: 'Cream Linen Blazer', category: 'outerwear', colors: ['cream'], style: ['formal', 'smart_casual'], season: ['spring', 'summer'], imageUrl: u('photo-1594938298603-c8148c4b4c8a'), lastWorn: daysAgo(14), timesWorn: 8, price: 180 },
    { id: 's6', name: 'Charcoal Turtleneck', category: 'top', colors: ['charcoal'], style: ['minimalist', 'smart_casual'], season: ['fall', 'winter'], imageUrl: u('photo-1576566588028-4147f3842f27'), lastWorn: daysAgo(5), timesWorn: 19, price: 85 },
    { id: 's7', name: 'Indigo Raw Denim', category: 'bottom', colors: ['indigo'], style: ['casual', 'streetwear'], season: ['all_season'], imageUrl: u('photo-1542272454315-4c01d7abdf4a'), lastWorn: daysAgo(1), timesWorn: 52, price: 140 },
    { id: 's8', name: 'Camel Wool Coat', category: 'outerwear', colors: ['camel'], style: ['formal', 'minimalist'], season: ['winter', 'fall'], imageUrl: u('photo-1539533018447-63fcce2678e3'), lastWorn: daysAgo(7), timesWorn: 15, price: 260 },
    { id: 's9', name: 'Striped Breton Top', category: 'top', colors: ['navy', 'white'], style: ['casual'], season: ['spring', 'summer'], imageUrl: u('photo-1503342217505-b0a15ec3261c'), lastWorn: daysAgo(21), timesWorn: 7, price: 45 },
    { id: 's10', name: 'Chelsea Boots', category: 'shoes', colors: ['black'], style: ['smart_casual', 'formal'], season: ['fall', 'winter'], imageUrl: u('photo-1638247025967-b4e38f787b76'), lastWorn: daysAgo(4), timesWorn: 38, price: 190 },
    { id: 's11', name: 'Silk Slip Dress', category: 'dress', colors: ['champagne'], style: ['formal'], season: ['summer', 'spring'], imageUrl: u('photo-1515886657613-9f3515b0c78f'), lastWorn: daysAgo(40), timesWorn: 5, price: 150 },
    { id: 's12', name: 'Vintage Denim Jacket', category: 'outerwear', colors: ['light blue'], style: ['casual', 'streetwear'], season: ['spring', 'fall'], imageUrl: u('photo-1601333144130-8cbb312386b6'), lastWorn: daysAgo(9), timesWorn: 22, price: 75 },
  ].map(i => ({ ...i, createdAt: daysAgo(60), seed: true }))
}
