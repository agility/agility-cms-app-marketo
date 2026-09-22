"use client"

import { useEffect, useMemo, useState } from "react"
import { closeModal, useAgilityAppSDK } from "@agility/app-sdk"

import { readMarketoConfig } from "@/lib/marketo-config"
import type {
	FormBrowserProps,
	FormBrowserResult,
	FormsApiFailure,
	FormsApiSuccess,
	MarketoForm
} from "@/lib/marketo-types"
import { ConfigNotice, Spinner, StandaloneNotice, StatusBadge } from "./ui.client"

/**
 * Everything crossing the modal boundary is an object.
 *
 * The SDK's dispatcher reads `data.arg || data.error`, so a falsy or bare-string
 * payload arrives at the field as an error rather than a result.
 */
const resolve = (result: FormBrowserResult) => closeModal(result)

export const MarketoFormBrowser = () => {
	const { initializing, appInstallContext, modalProps } = useAgilityAppSDK()
	const props = modalProps as FormBrowserProps | undefined

	const { config, missing } = readMarketoConfig(appInstallContext?.configuration)

	const [forms, setForms] = useState<MarketoForm[] | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [truncated, setTruncated] = useState(false)
	const [query, setQuery] = useState("")
	const [selectedId, setSelectedId] = useState<number | undefined>(props?.selectedFormId)

	useEffect(() => {
		setSelectedId(props?.selectedFormId)
	}, [props?.selectedFormId])

	useEffect(() => {
		if (!config) return

		let live = true
		setError(null)

		// The credentials go in the body, not the query string, so they stay out
		// of logs. The route answers with form data only — the Marketo access
		// token it mints never comes back here.
		fetch("/api/marketo/forms", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				restEndpoint: config.credentials.host,
				clientId: config.credentials.clientId,
				clientSecret: config.credentials.clientSecret
			})
		})
			.then(async (response) => {
				const body = await response.json().catch(() => null)
				if (!response.ok) {
					const failure = body as FormsApiFailure | null
					throw new Error(failure?.error || `The forms request failed (HTTP ${response.status}).`)
				}
				return body as FormsApiSuccess
			})
			.then((body) => {
				if (!live) return
				setForms(body.forms)
				setTruncated(body.truncated)
			})
			.catch((err: Error) => {
				if (!live) return
				setForms([])
				setError(err.message)
			})

		return () => {
			live = false
		}
		// The credentials are the only thing that changes what comes back, and
		// they are fixed for the life of this modal.
	}, [config?.credentials.host, config?.credentials.clientId, config?.credentials.clientSecret])

	const filtered = useMemo(() => {
		if (!forms) return []
		const needle = query.trim().toLowerCase()
		if (!needle) return forms

		// Searching the ID as well as the name matters: people arrive here holding
		// a form ID from a Marketo report far more often than an exact name.
		return forms.filter(
			(form) =>
				form.name.toLowerCase().includes(needle) ||
				String(form.id).includes(needle) ||
				(form.description ?? "").toLowerCase().includes(needle)
		)
	}, [forms, query])

	const selected = useMemo(() => forms?.find((form) => form.id === selectedId), [forms, selectedId])

	if (initializing) {
		return (
			<div className="flex h-64 items-center justify-center">
				<Spinner className="h-6 w-6" />
			</div>
		)
	}

	if (!appInstallContext) return <StandaloneNotice title="Marketo form browser" />

	if (missing.length > 0) {
		return (
			<div className="p-4">
				<ConfigNotice missing={missing} />
				<div className="mt-4 flex justify-end">
					<button
						type="button"
						onClick={() => resolve({ cancelled: true })}
						className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
					>
						Close
					</button>
				</div>
			</div>
		)
	}

	return (
		<div className="flex h-full max-h-[70vh] min-h-[24rem] flex-col p-4">
			<input
				type="search"
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				placeholder="Search by name, description or ID"
				autoFocus
				className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-gray-400 focus:ring-2 focus:ring-gray-400 focus:outline-none"
			/>

			<div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-md border border-gray-200">
				{forms === null ? (
					<div className="flex h-32 items-center justify-center">
						<Spinner className="h-5 w-5" />
					</div>
				) : error ? (
					<div className="m-3 rounded border border-l-4 border-gray-300 border-l-gray-900 bg-gray-50 p-3 text-sm text-gray-900">
						<p className="font-medium">Could not load forms from Marketo</p>
						<p className="mt-1">{error}</p>
					</div>
				) : filtered.length === 0 ? (
					<p className="p-4 text-sm text-gray-500">
						{forms.length === 0
							? "This Marketo instance has no forms, or the API user cannot read assets."
							: `No form matches "${query}".`}
					</p>
				) : (
					<ul className="divide-y divide-gray-100">
						{filtered.map((form) => {
							const isSelected = form.id === selectedId

							return (
								<li key={form.id}>
									<button
										type="button"
										onClick={() => setSelectedId(form.id)}
										onDoubleClick={() => resolve({ form })}
										className={`flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50 focus:bg-gray-100 focus:outline-none ${
											isSelected ? "bg-gray-100" : ""
										}`}
									>
										<span className="min-w-0 flex-1">
											<span className="block truncate font-medium text-gray-900">{form.name}</span>
											<span className="mt-0.5 flex items-center gap-1.5">
												<span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600">
													ID {form.id}
												</span>
												<StatusBadge status={form.status} />
												{form.description && (
													<span className="truncate text-xs text-gray-500">{form.description}</span>
												)}
											</span>
										</span>
										{isSelected && (
											<svg
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												strokeWidth="2"
												className="h-5 w-5 shrink-0 text-gray-900"
											>
												<path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
											</svg>
										)}
									</button>
								</li>
							)
						})}
					</ul>
				)}
			</div>

			{truncated && (
				<p className="mt-2 text-xs text-gray-600">
					Showing the first 2,000 forms. Narrow the search if the one you want is missing.
				</p>
			)}

			<div className="mt-3 flex items-center justify-between gap-3">
				<button
					type="button"
					onClick={() => resolve({ cleared: true })}
					className="text-sm font-medium text-gray-500 hover:text-gray-700"
				>
					Clear selection
				</button>

				<div className="flex items-center gap-2">
					<button
						type="button"
						onClick={() => resolve({ cancelled: true })}
						className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
					>
						Cancel
					</button>
					<button
						type="button"
						disabled={!selected}
						onClick={() => selected && resolve({ form: selected })}
						className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Use this form
					</button>
				</div>
			</div>
		</div>
	)
}
