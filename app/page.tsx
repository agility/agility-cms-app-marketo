import manifest from "@/public/.well-known/agility-app.json"

/**
 * The page someone lands on when they open the deployment URL directly — which
 * happens whenever anyone checks whether the app is up, or follows the URL out
 * of the app registration. It should answer "what is this and is it working?"
 * without needing the CMS.
 */
export default function Page() {
	return (
		<main className="mx-auto max-w-2xl px-6 py-12">
			<div className="flex items-center gap-3">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/icon.svg" alt="" width={40} height={40} className="rounded-lg border border-gray-200" />
				<h1 className="text-xl font-semibold text-gray-900">{manifest.name}</h1>
			</div>

			<p className="mt-4 text-gray-700">{manifest.description}</p>

			<p className="mt-4 text-sm text-gray-600">
				This deployment is the app itself: a set of pages Agility loads in iframes inside the Manager App.
				Opening them directly does nothing useful, because they need the handshake the CMS performs.
			</p>

			<h2 className="mt-8 text-sm font-semibold tracking-wide text-gray-500 uppercase">Provides</h2>
			<ul className="mt-2 space-y-1 text-sm text-gray-700">
				{manifest.capabilities.fields.map((field) => (
					<li key={field.name}>
						<span className="font-medium text-gray-900">{field.label}</span> — {field.description}
					</li>
				))}
			</ul>

			<p className="mt-8 text-sm text-gray-600">
				<a className="font-medium text-gray-900 underline" href={manifest.documentationLink}>
					Setup and front-end instructions
				</a>
			</p>
		</main>
	)
}
