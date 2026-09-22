import { NextResponse } from "next/server"

import { normalizeHost } from "@/lib/marketo-config"
import { fetchForms, MarketoError } from "@/lib/marketo-client"
import { isMockMode, MOCK_FORMS } from "@/lib/marketo-mock"
import type { FormsApiFailure, FormsApiSuccess } from "@/lib/marketo-types"

/**
 * The forms proxy.
 *
 * It exists for one reason: the Marketo REST API sends no CORS headers and the
 * token exchange needs the client secret, so the browser cannot call Marketo
 * directly. Credentials arrive in the POST body rather than the query string so
 * they stay out of access logs and out of the Referer header, and the access
 * token this mints is never returned to the caller.
 */

/** Token caching only pays off if the instance sticks around between calls. */
export const dynamic = "force-dynamic"

/**
 * This route will fetch whatever host it is handed, which makes it a request
 * forwarder — so the host is checked against Marketo's own domain before
 * anything is sent. Sandboxes and vanity hosts go in MARKETO_ALLOWED_HOSTS.
 */
const hostIsAllowed = (host: string): boolean => {
	let hostname: string
	try {
		hostname = new URL(host).hostname.toLowerCase()
	} catch {
		return false
	}

	if (hostname.endsWith(".mktorest.com")) return true

	const extra = (process.env.MARKETO_ALLOWED_HOSTS || "")
		.split(",")
		.map((entry) => entry.trim().toLowerCase())
		.filter(Boolean)

	return extra.includes(hostname)
}

const fail = (error: string, status: number, code?: string) =>
	NextResponse.json<FormsApiFailure>({ error, code }, { status })

export async function POST(request: Request) {
	if (isMockMode()) {
		return NextResponse.json<FormsApiSuccess>({ forms: MOCK_FORMS, truncated: false, mock: true })
	}

	let body: { restEndpoint?: string; clientId?: string; clientSecret?: string }
	try {
		body = await request.json()
	} catch {
		return fail("Expected a JSON body.", 400)
	}

	const host = normalizeHost(body.restEndpoint ?? "")
	const clientId = (body.clientId ?? "").trim()
	const clientSecret = (body.clientSecret ?? "").trim()

	if (!host || !clientId || !clientSecret) {
		return fail("The app is missing its Marketo REST endpoint, client ID or client secret.", 400)
	}

	if (!hostIsAllowed(host)) {
		return fail(
			`${host} is not a Marketo REST host. Expected something.mktorest.com, or add the host to MARKETO_ALLOWED_HOSTS on this deployment.`,
			400
		)
	}

	try {
		const { forms, truncated } = await fetchForms({ host, clientId, clientSecret })
		return NextResponse.json<FormsApiSuccess>({ forms, truncated })
	} catch (error) {
		if (error instanceof MarketoError) {
			// 606 is the per-second rate limit and 607 the daily quota. Both are
			// worth surfacing verbatim: the editor cannot fix either, but whoever
			// they forward the message to can.
			return fail(error.message, 502, error.code)
		}

		return fail(error instanceof Error ? error.message : "Could not reach Marketo.", 502)
	}
}
