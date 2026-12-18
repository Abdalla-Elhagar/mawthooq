import { sortIds, type Sortable } from './sorting.js';

const make = (id: string, over: Partial<Sortable>): Sortable => ({
  id, nameAr: id, nameEn: id, latitude: 0, longitude: 0, ratings: [], ...over,
});

describe('sortIds', () => {
  const items = [
    make('far', { latitude: 10, ratings: [5] }),
    make('near', { latitude: 1, ratings: [3, 3] }),
  ];
  it('sorts by rating', () => {
    expect(sortIds(items, 'community_rating', {})).toEqual(['far', 'near']);
  });
  it('sorts by review count', () => {
    expect(sortIds(items, 'most_reviewed', {})).toEqual(['near', 'far']);
  });
  it('sorts by distance', () => {
    expect(sortIds(items, 'distance', { lat: 0, lng: 0 })).toEqual(['near', 'far']);
  });
  it('puts name matches first for relevance', () => {
    expect(sortIds(items, 'relevance', { q: 'near' })).toEqual(['near', 'far']);
  });
});
