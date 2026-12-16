import comparison from "../comparison.json";

const REPORT =
	"https://github.com/billie-coop/seaq/blob/main/packages/core/test/reports/libraries.test.ts";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const time = (ms: number) =>
	ms < 1 ? `${Math.round(ms * 1000)} µs` : `${ms.toFixed(1)} ms`;

type Lib = (typeof comparison.libraries)[number];
type SetName = keyof Lib["medianMs"];

const timedSets: { set: SetName; label: string }[] = [
	{ set: "contacts", label: "contacts" },
	{ set: "cities", label: "cities" },
	{ set: "locales", label: "locales" },
];

/** Bold the best value in a row, and any that shows the same. */
function Cell({ best, text }: { best: string; text: string }) {
	const top = text === best;
	return (
		<td
			className={`px-2 py-1 text-right tabular-nums ${top ? "font-semibold" : "text-(--site-muted)"}`}
		>
			{text}
		</td>
	);
}

/**
 * Result quality and speed for every library in the playground, measured by
 * the usefulness report on the same searches with the playground's settings.
 */
export function Comparison() {
	const libs = comparison.libraries;
	const head = (
		<tr className="border-b border-gray-200 dark:border-gray-700">
			<th className="px-2 py-1 text-left font-medium" />
			{libs.map((l) => (
				<th
					key={l.name}
					className="px-2 py-1 text-right font-medium"
					title={l.settings}
				>
					{l.name}
				</th>
			))}
		</tr>
	);
	const row = (
		label: string,
		values: number[],
		text: (v: number) => string,
		lowerIsBetter = false,
	) => {
		const best = lowerIsBetter ? Math.min(...values) : Math.max(...values);
		return (
			<tr key={label} className="border-b border-gray-100 dark:border-gray-800">
				<th scope="row" className="px-2 py-1 text-left font-normal">
					{label}
				</th>
				{values.map((v, i) => (
					<Cell key={libs[i]!.name} best={text(best)} text={text(v)} />
				))}
			</tr>
		);
	};

	return (
		<section
			className="playground-container mt-10"
			aria-labelledby="comparison-title"
		>
			<h2
				id="comparison-title"
				className="text-xl font-semibold tracking-tight"
			>
				How they compare
			</h2>
			<p className="mt-1 mb-4 max-w-[90ch] text-sm text-pretty text-(--site-muted)">
				Every library above, on the same searches, with the settings this page
				starts with (seaq searches language names without typos, like a language
				picker): {comparison.cases} searches written by hand with the results a
				person would want, and searches made up from random contacts, cities and
				languages the way people type them (seed {comparison.seed}, which
				seaq&rsquo;s ranking wasn&rsquo;t tuned on). A hit is the record the
				search was made from coming first, or in the top 3. The best in each row
				is in bold. The searches were chosen while working on seaq, and every
				library can be tuned further. Times are the median search once each
				library&rsquo;s index is built, in Node on one machine.{" "}
				<a href={REPORT} className="underline">
					How it&rsquo;s measured
				</a>
			</p>

			<div className="overflow-x-auto">
				<table className="w-full text-xs">
					<thead>{head}</thead>
					<tbody>
						{row(
							`Hand-written searches right (of ${comparison.cases})`,
							libs.map((l) => l.cases),
							String,
						)}
						{row(
							"Generated searches, first",
							libs.map((l) => l.generated.first),
							pct,
						)}
						{row(
							"Generated searches, top 3",
							libs.map((l) => l.generated.top3),
							pct,
						)}
						{timedSets.map(({ set, label }) =>
							row(
								`Median search, ${comparison.sets[set].toLocaleString("en")} ${label}`,
								libs.map((l) => l.medianMs[set]),
								time,
								true,
							),
						)}
					</tbody>
				</table>
			</div>

			<h3 className="mt-6 mb-2 text-base font-semibold">
				By kind of search, first
			</h3>
			<div className="overflow-x-auto">
				<table className="w-full text-xs">
					<thead>{head}</thead>
					<tbody>
						{comparison.kinds.map((k, i) =>
							row(
								`${k.name} (${k.searches})`,
								libs.map((l) => l.kinds[i]!.first),
								pct,
							),
						)}
					</tbody>
				</table>
			</div>
		</section>
	);
}
