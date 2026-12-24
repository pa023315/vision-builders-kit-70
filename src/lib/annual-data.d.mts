export interface AnnualProject { launch_date: string; status: string; amount: number; backers: number }
export interface TaiwanAnnualRow { year: number; count: number; completed: number; failed: number; amount: number; backers: number }
export const taiwanFirstYear: number;
export const taiwanLastYear: number;
export function launchYear(value: string | number | null | undefined): number | null;
export function taiwanAnnualRows(projects: AnnualProject[]): TaiwanAnnualRow[];
export const kickstarterAnnualRows: { year: string; amount: number }[];