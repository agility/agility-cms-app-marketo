import "server-only"

import { createHash } from "node:crypto"

import { formsUrl, identityTokenUrl, type MarketoCredentials } from "./marketo-config"
import type { MarketoForm } from "./marketo-types"

/**
 * The server half: everything that needs the client secret.
 *
 * None of this runs in the browser. The secret does reach the browser — Agility
 * delivers config values to the app's iframe, so a CMS admin can read it out of
 * devtools — but the Marketo access token never does, and neither does any
 * Marketo response the UI has not asked for. See the security note in README.
 */

export class MarketoError extends Error {
	code?: string

	constructor(message: string, code?: string) {
		super(message)
		this.name = "MarketoError"
		this.code = code
	}
}

/**
 * `fetch` rejects with a bare "fetch failed" for DNS, TLS and connection
 * errors, which tells an editor staring at the modal nothing at all. Name the
 * host instead — a typo in the REST endpoint is the most likely cause, and it
 * is one they can pass straight to whoever configured the app.
 */
const request = async (url: URL, init?: RequestInit): Promise<Response> => {
	try {
		return await fetch(url, init)
	} catch (error) {
		const detail = error instanceof Error && error.cause instanceof Error ? error.cause.message : ""
		throw new MarketoError(`Could not reach ${url.host}${detail ? ` (${detail})` : ""}.`)
	}
}

interface CachedToken {
	token: string
	/** Epoch ms after which the token is treated as dead. */
	expiresAt: number
}

/**
 * Tokens live an hour and Marketo bills every request against a daily quota, so
 * re-authenticating per keystroke would be rude. This cache is per server
 * instance and evaporates on redeploy, which is the right trade: no shared
 * store to secure, and the cost of a cold start is one extra request.
 */
const tokenCache = new Map<string, CachedToken>()

/** A minute of slack, so a token cannot expire in flight. */
const EXPIRY_MARGIN_MS = 60_000

/**
 * A token is cached for the exact credentials that earned it, secret included,
 * so a cached token is only ever handed to a request that could have fetched
 * it. The secret goes in as a hash so the key is safe to keep around.
 */
const cacheKey = (credentials: MarketoCredentials) => {
	const secret = createHash("sha256").update(credentials.clientSecret).digest("hex")
	return `${credentials.host}|${credentials.clientId}|${secret}`
}

const getAccessToken = async (credentials: MarketoCredentials, forceRefresh = false): Promise<string> => {
	const key = cacheKey(credentials)
	const cached = tokenCache.get(key)

	if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.token

	const url = new URL(identityTokenUrl(credentials.host))
	url.searchParams.set("grant_type", "client_credentials")
	url.searchParams.set("client_id", credentials.clientId)
	url.searchParams.set("client_secret", credentials.clientSecret)

	const response = await request(url, { method: "GET", cache: "no-store" })
	const body = await response.json().catch(() => null)

	if (!response.ok || !body?.access_token) {
		// The identity endpoint, unlike the REST API, does use HTTP status codes
		// and returns OAuth-shaped errors.
		const detail = body?.error_description || body?.error || `HTTP ${response.status}`
		throw new MarketoError(`Marketo rejected the credentials: ${detail}`)
	}

	const expiresInMs = (Number(body.expires_in) || 3600) * 1000
	tokenCache.set(key, { token: body.access_token, expiresAt: Date.now() + expiresInMs - EXPIRY_MARGIN_MS })

	return body.access_token
}

interface MarketoEnvelope<T> {
	success: boolean
	result?: T[]
	errors?: { code: string; message: string }[]
}

/**
 * Marketo answers 200 OK even when the call failed, putting the real outcome in
 * `success` and `errors`. Checking `response.ok` alone silently treats a quota
 * breach or a permissions problem as an empty account, so every read goes
 * through here.
 */
const unwrap = <T>(body: MarketoEnvelope<T>): T[] => {
	if (body?.success) return body.result ?? []

	const first = body?.errors?.[0]
	throw new MarketoError(first?.message || "Marketo returned an unspecified error", first?.code)
}

/** Token invalid / token expired. Both are cured by getting a new one. */
const TOKEN_ERROR_CODES = new Set(["601", "602"])

/** Marketo caps a page at 200, and an enterprise account can hold thousands. */
const PAGE_SIZE = 200

/** A ceiling so a misconfigured account cannot spin this for thousands of calls. */
const MAX_FORMS = 2000

export interface FetchFormsResult {
	forms: MarketoForm[]
	truncated: boolean
}

export const fetchForms = async (credentials: MarketoCredentials): Promise<FetchFormsResult> => {
	const forms: MarketoForm[] = []
	let offset = 0
	let retriedAuth = false
	let token = await getAccessToken(credentials)

	while (forms.length < MAX_FORMS) {
		const url = new URL(formsUrl(credentials.host))
		url.searchParams.set("maxReturn", String(PAGE_SIZE))
		url.searchParams.set("offset", String(offset))

		const response = await request(url, {
			// Bearer header, not a query parameter: Marketo dropped access_token
			// as a query parameter on 31 August 2026.
			headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
			cache: "no-store"
		})

		if (!response.ok) {
			throw new MarketoError(`Marketo asset API returned HTTP ${response.status}`)
		}

		const body = (await response.json()) as MarketoEnvelope<Record<string, unknown>>

		let page: Record<string, unknown>[]
		try {
			page = unwrap(body)
		} catch (error) {
			// A token can be revoked mid-session, or the cached one can outlive a
			// credentials change in Settings. Refresh once, then give up.
			if (error instanceof MarketoError && error.code && TOKEN_ERROR_CODES.has(error.code) && !retriedAuth) {
				retriedAuth = true
				token = await getAccessToken(credentials, true)
				continue
			}
			throw error
		}

		for (const item of page) {
			forms.push({
				id: Number(item.id),
				name: String(item.name ?? `Form ${item.id}`),
				description: typeof item.description === "string" ? item.description : undefined,
				status: typeof item.status === "string" ? item.status : undefined,
				url: typeof item.url === "string" ? item.url : undefined,
				updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : undefined
			})
		}

		if (page.length < PAGE_SIZE) return { forms, truncated: false }
		offset += PAGE_SIZE
	}

	return { forms, truncated: true }
}
