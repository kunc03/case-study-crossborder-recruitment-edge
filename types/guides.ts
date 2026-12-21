export interface GuidesTranslation {
  title: string;
  content: string;
}

export interface GuidesItem {
  id: string;
  title: string;
  content: string;
  image: string | null;
  slug: string;
  guides_translation?: GuidesTranslation[];
}
