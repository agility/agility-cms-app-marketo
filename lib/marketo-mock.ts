import type { MarketoForm } from "./marketo-types"

/**
 * Fixtures for `MARKETO_MOCK=1`.
 *
 * There is no free Marketo developer edition — a sandbox comes with a contract
 * or with Adobe's partner program — so the whole of this app except the token
 * exchange can be built and demoed against these. They deliberately include the
 * things that break a naive list: near-duplicate names, a draft alongside an
 * approved form, and enough rows to make search worth having.
 */
export const MOCK_FORMS: MarketoForm[] = [
	{ id: 1001, name: "Contact Us", status: "approved", description: "Main site contact form", updatedAt: "2026-09-02T14:21:00Z" },
	{ id: 1002, name: "Contact Us (EMEA)", status: "approved", description: "Localised contact form", updatedAt: "2026-08-19T09:02:00Z" },
	{ id: 1003, name: "Demo Request", status: "approved", description: "Primary MQL capture", updatedAt: "2026-09-15T11:45:00Z" },
	{ id: 1004, name: "Demo Request - Enterprise", status: "draft", description: "Routing to enterprise AEs", updatedAt: "2026-09-18T16:30:00Z" },
	{ id: 1005, name: "Newsletter Signup", status: "approved", updatedAt: "2026-05-30T08:00:00Z" },
	{ id: 1006, name: "Webinar Registration - Q4", status: "approved", description: "Q4 webinar series", updatedAt: "2026-09-10T13:15:00Z" },
	{ id: 1007, name: "Ebook Download - Spend Controls", status: "approved", updatedAt: "2026-07-22T17:40:00Z" },
	{ id: 1008, name: "Ebook Download - Travel Policy", status: "approved", updatedAt: "2026-07-22T17:42:00Z" },
	{ id: 1009, name: "Pricing Enquiry", status: "approved", updatedAt: "2026-06-11T10:05:00Z" },
	{ id: 1010, name: "Partner Application", status: "draft", updatedAt: "2026-09-20T12:00:00Z" },
	{ id: 1011, name: "Event Registration - Summit", status: "approved", updatedAt: "2026-08-01T09:30:00Z" },
	{ id: 1012, name: "Support Callback Request", status: "approved", updatedAt: "2026-04-14T15:20:00Z" }
]

export const isMockMode = () => process.env.MARKETO_MOCK === "1" || process.env.MARKETO_MOCK === "true"
