export interface StepItem {
  type: string;
  number: number;
  image: string;
  title?: string | null;
  description?: string | null;
  steps: string[];
}
