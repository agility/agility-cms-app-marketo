"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Rendering the field on a site. Copy this into your front end — it is not part
 * of the app itself, and this folder is excluded from the build.
 *
 * The field stores JSON, so parse it and hand the three values straight to
 * Marketo's loader. Nothing else about the site needs to know about Marketo.
 *
 *   const form = JSON.parse(fields.marketoForm || "null")
 *   return form ? <MarketoForm {...form} /> : null
 */

interface MarketoFormValue {
	formId: number
	name?: string
	munchkinId: string
	/** e.g. //123-ABC-456.mktoweb.com — from the field, not from your env. */
	formsBaseUrl: string
}

declare global {
	interface Window {
		MktoForms2?: {
			loadForm: (baseUrl: string, munchkinId: string, formId: number, callback?: (form: unknown) => void) => void
		}
	}
}

/**
 * forms2.min.js registers a single global and is not safe to load twice, so
 * loads are shared across every instance of this component on the page. A
 * promise per base URL also collapses the race when two forms mount together.
 */
const loaders = new Map<string, Promise<void>>()

const loadFormsApi = (baseUrl: string): Promise<void> => {
	if (typeof window === "undefined") return Promise.resolve()
	if (window.MktoForms2) return Promise.resolve()

	const existing = loaders.get(baseUrl)
	if (existing) return existing

	const promise = new Promise<void>((resolve, reject) => {
		const script = document.createElement("script")
		script.src = `${baseUrl}/js/forms2/js/forms2.min.js`
		script.async = true
		script.onload = () => resolve()
		script.onerror = () => {
			// Let a later mount try again rather than caching the failure forever.
			loaders.delete(baseUrl)
			reject(new Error(`Could not load Marketo forms from ${baseUrl}`))
		}
		document.head.appendChild(script)
	})

	loaders.set(baseUrl, promise)
	return promise
}

export const MarketoForm = ({ formId, munchkinId, formsBaseUrl, name }: MarketoFormValue) => {
	const [failed, setFailed] = useState(false)
	const loadedRef = useRef(false)

	useEffect(() => {
		// Marketo replaces the <form> in place and has no teardown, so loading it
		// twice leaves two sets of fields behind. In development React mounts
		// effects twice on purpose, which is exactly that case.
		if (loadedRef.current) return
		loadedRef.current = true

		let live = true

		loadFormsApi(formsBaseUrl)
			.then(() => {
				if (!live || !window.MktoForms2) return
				window.MktoForms2.loadForm(formsBaseUrl, munchkinId, formId)
			})
			.catch(() => {
				if (live) setFailed(true)
			})

		return () => {
			live = false
		}
	}, [formId, munchkinId, formsBaseUrl])

	if (failed) {
		// A form that silently fails to appear is a lead-capture outage nobody
		// notices. Say something, and leave the detail in the console.
		return (
			<p role="alert" className="text-sm">
				This form could not be loaded.
			</p>
		)
	}

	// The id is the contract: Marketo finds the element by mktoForm_<id>.
	return <form id={`mktoForm_${formId}`} aria-label={name ?? "Form"} />
}
