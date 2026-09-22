"use client"

import { openModal } from "@agility/app-sdk"

import { useAgilityField } from "@/lib/agility-field"
import { parseFormValue, readMarketoConfig } from "@/lib/marketo-config"
import type { FormBrowserProps, FormBrowserResult, MarketoFormValue } from "@/lib/marketo-types"
import { ConfigNotice, FieldGate, StatusBadge } from "./ui.client"

/**
 * The custom field: a summary of the chosen form, and a way into the browser.
 *
 * The browsing UI lives in a host modal rather than in this frame. A custom
 * field is a row in a content form, and an enterprise Marketo account runs to
 * hundreds of forms — expanding inline would shove the rest of the content form
 * off the screen every time someone went looking for one.
 */
export const MarketoFormField = () => {
	const { initializing, value, setValue, readOnly, configuration, containerRef, onFocus, onBlur } =
		useAgilityField()

	const { config, missing } = readMarketoConfig(configuration)
	const selection = parseFormValue(value)

	// A value saved before the embed settings changed still carries the old host,
	// and the form would quietly fail to render. Compare rather than rewrite: an
	// editor should see it happen instead of the field silently changing content.
	const stale =
		selection !== null &&
		config !== null &&
		(selection.munchkinId !== config.munchkinId || selection.formsBaseUrl !== config.formsBaseUrl)

	const browse = () => {
		if (!config) return

		const props: FormBrowserProps = { selectedFormId: selection?.formId }

		openModal<FormBrowserResult>({
			name: "marketo-form-browser",
			title: "Choose a Marketo form",
			props,
			callback: (result) => {
				if (!result || result.cancelled) return
				if (result.cleared) return setValue("")
				if (!result.form) return

				const next: MarketoFormValue = {
					formId: result.form.id,
					name: result.form.name,
					status: result.form.status,
					munchkinId: config.munchkinId,
					formsBaseUrl: config.formsBaseUrl,
					selectedAt: new Date().toISOString()
				}

				setValue(JSON.stringify(next))
			}
		})
	}

	return (
		<div ref={containerRef} className="p-1">
			<FieldGate initializing={initializing} title="Marketo form picker">
				{missing.length > 0 ? (
					<ConfigNotice missing={missing} />
				) : selection ? (
					<div className="rounded-lg border border-gray-200 bg-white p-2.5">
						<div className="flex items-center gap-3">
							<div className="min-w-0 flex-1">
								<div className="truncate font-medium text-gray-900">{selection.name}</div>
								<div className="mt-0.5 flex items-center gap-1.5">
									<span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600">
										ID {selection.formId}
									</span>
									<StatusBadge status={selection.status} />
								</div>
							</div>

							{!readOnly && (
								<div className="flex shrink-0 items-center gap-1.5">
									<button
										type="button"
										onClick={browse}
										onFocus={onFocus}
										onBlur={onBlur}
										className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none"
									>
										Change
									</button>
									<button
										type="button"
										onClick={() => setValue("")}
										onFocus={onFocus}
										onBlur={onBlur}
										aria-label="Clear form"
										title="Clear form"
										className="rounded-md border border-transparent px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:ring-2 focus:ring-gray-400 focus:outline-none"
									>
										Clear
									</button>
								</div>
							)}
						</div>

						{stale && (
							<p className="mt-2 rounded border border-gray-300 bg-gray-50 px-2 py-1.5 text-xs text-gray-700">
								Saved against different Marketo settings than the app now has. Re-pick the form so the
								page embeds against the current account.
							</p>
						)}
					</div>
				) : (
					<button
						type="button"
						onClick={browse}
						onFocus={onFocus}
						onBlur={onBlur}
						disabled={readOnly}
						className="flex w-full items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-white p-2.5 text-left hover:border-gray-400 hover:bg-gray-50 focus:ring-2 focus:ring-gray-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-gray-300 disabled:hover:bg-white"
					>
						<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-dashed border-gray-300 text-gray-400">
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
								<path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
							</svg>
						</span>
						<span className="min-w-0">
							<span className="block font-medium text-gray-700">
								{readOnly ? "No form set" : "Choose a Marketo form"}
							</span>
							<span className="mt-0.5 block truncate text-xs text-gray-500">
								Browse the forms in your Marketo instance
							</span>
						</span>
					</button>
				)}
			</FieldGate>
		</div>
	)
}
