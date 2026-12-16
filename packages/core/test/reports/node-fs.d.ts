// The one Node API the reports use; the repo has no Node types
declare module "node:fs" {
	export function writeFileSync(path: URL, data: string): void;
}
