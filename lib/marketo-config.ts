/**
 * Reading and validating the five values an admin enters when installing the
 * app. Pure, and shared by both halves: the surfaces read it out of the SDK's
 * install context, the API route reads it off the request body.
 */

import type { MarketoFormValue } from "./marketo-types"

export interface MarketoCredentials {
	/** Host only, no path: https://123-ABC-456.mktorest.com */
	host: string
	clientId: string
	clientSecret: string
}

export interface MarketoEmbedConfig {
	munchkinId: string
	formsBaseUrl: string
}

export interface MarketoConfig extends MarketoEmbedConfig {
	credentials: MarketoCredentials
}

/**
 * Marketo shows two endpoints in Admin > Web Services, on one host:
 * `.../rest` and `.../identity`. Admins paste whichever they are looking at,
 * often with a trailing slash, so normalise down to the host and rebuild both
 * paths rather than trusting what was typed.
 */
export const normalizeHost = (endpoint: string): string => {
	const trimmed = (endpoint || "").trim().replace(/\/+$/, "")
	if (!trimmed) return ""

	const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`

	try {
		const url = new URL(withScheme)
		// Always https: Marketo does not serve the API over http, and an http
		// endpoint here would send the client secret in clear.
		return `https://${url.host}`
	} catch {
		return ""
	}
}

export const identityTokenUrl = (host: string) => `${host}/identity/oauth/token`
export const formsUrl = (host: string) => `${host}/rest/asset/v1/forms.json`

/**
 * The forms embed host, normalised to the protocol-relative form Marketo's own
 * embed code uses. Marketo prints `//123-ABC-456.mktoweb.com`, and people paste
 * it with or without the scheme.
 */
export const normalizeFormsBaseUrl = (value: string): string => {
	const trimmed = (value || "").trim().replace(/\/+$/, "")
	if (!trimmed) return ""
	if (trimmed.startsWith("//")) return trimmed
	return `//${trimmed.replace(/^https?:\/\//i, "")}`
}

export interface ConfigReadResult {
	config: MarketoConfig | null
	/** Labels of the values the admin has not filled in yet. */
	missing: string[]
}

const LABELS: Record<string, string> = {
	restEndpoint: "REST endpoint",
	clientId: "Client ID",
	clientSecret: "Client secret",
	munchkinId: "Munchkin ID",
	formsBaseUrl: "Forms embed base URL"
}

/**
 * The SDK hands configuration through as a flat string map, with missing values
 * absent rather than empty. Report what is missing by label so the field can
 * tell an editor exactly which box in Settings > Apps is still blank — they
 * cannot see the install screen from inside a content form.
 */
export const readMarketoConfig = (configuration: { [name: string]: string } | undefined): ConfigReadResult => {
	const raw = configuration ?? {}
	const missing = Object.keys(LABELS).filter((key) => !(raw[key] || "").trim())

	const host = normalizeHost(raw.restEndpoint ?? "")
	if (!host && !missing.includes("restEndpoint")) missing.push(LABELS.restEndpoint)

	if (missing.length > 0) {
		return { config: null, missing: missing.map((key) => LABELS[key] ?? key) }
	}

	return {
		config: {
			credentials: {
				host,
				clientId: raw.clientId.trim(),
				clientSecret: raw.clientSecret.trim()
			},
			munchkinId: raw.munchkinId.trim(),
			formsBaseUrl: normalizeFormsBaseUrl(raw.formsBaseUrl)
		},
		missing: []
	}
}

/** Reads a stored field value without throwing on hand-edited or legacy JSON. */
export const parseFormValue = (value: string): MarketoFormValue | null => {
	if (!value) return null
	try {
		const parsed = JSON.parse(value)
		if (!parsed || typeof parsed !== "object") return null
		if (typeof parsed.formId !== "number") return null
		return parsed as MarketoFormValue
	} catch {
		return null
	}
}
