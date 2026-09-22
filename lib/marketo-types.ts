/** One form as the Marketo Asset API returns it, trimmed to what the UI shows. */
export interface MarketoForm {
	id: number
	name: string
	description?: string
	status?: string
	url?: string
	updatedAt?: string
}

/**
 * What the custom field stores, JSON-encoded.
 *
 * It carries the embed settings as well as the ID on purpose. A front end that
 * only got `formId` would need the Munchkin ID and the forms host from its own
 * environment, which means every site consuming this field needs configuring
 * twice — once here and once in its own env. Denormalising three short strings
 * into the value keeps the front end a pure function of the content.
 *
 * The consequence: if Marketo moves to a different pod, or the account changes
 * its landing-page domain, existing values hold the old host. Re-saving the
 * field fixes one item; a bulk update through the Management API fixes the rest.
 */
export interface MarketoFormValue {
	formId: number
	name: string
	status?: string
	munchkinId: string
	formsBaseUrl: string
	/** ISO date, for spotting values saved before a config change. */
	selectedAt: string
}

/** What the browser modal hands back through closeModal. */
export interface FormBrowserResult {
	cancelled?: boolean
	cleared?: boolean
	form?: MarketoForm
}

/** What the field passes into the browser modal. */
export interface FormBrowserProps {
	selectedFormId?: number
}

export interface FormsApiSuccess {
	forms: MarketoForm[]
	/** True when the form list hit the safety cap and is not the whole account. */
	truncated: boolean
	/** True when fixtures were served instead of a real Marketo call. */
	mock?: boolean
}

export interface FormsApiFailure {
	error: string
	/** Marketo's own error code, when it gave one. Useful in a support ticket. */
	code?: string
}
