export interface InstagramItem {
  id: string;
  media_url: string;
  username: string;
  caption: string;
  upload_time: string;
  upload_date: string;
  permalink: string;
}

export interface InstagramResponse {
  response: boolean;
  data: {
    page: number;
    pageSize: number;
    total: number;
    data: InstagramItem[];
  };
  message: string;
}
