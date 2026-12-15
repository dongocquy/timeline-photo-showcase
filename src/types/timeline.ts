export interface EventPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface TimelineEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  location: string;
  themeColor: string;
  photos: EventPhoto[];
}

export interface QuickSamplePhoto {
  url: string;
  caption: string;
}

export type ViewMode = 'cinema' | 'grid' | 'carousel';

export interface AddPhotosPayload {
  date: string;
  title: string;
  location: string;
  themeColor: string;
  photos: EventPhoto[];
}
