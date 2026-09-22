"use client"

import { useEffect, useState } from "react"

/**
 * The app is monochrome on purpose (see globals.css), so none of these lean on
 * hue to say what they mean. Emphasis comes from fill, weight and a left rule
 * instead, which also happens to survive a colour-blind reader and a greyscale
 * print of a screenshot in a support ticket.
 */

export const Spinner = ({ className = "h-4 w-4" }: { className?: string }) => (
	<span
		className={`inline-block animate-spin rounded-full border-2 border-gray-300 border-t-gray-900 ${className}`}
		role="status"
		aria-label="Loading"
	/>
)

/**
 * What a surface says when it is opened directly rather than by Agility.
 *
 * Without an ?appID= the SDK never finishes initializing, so the alternative is
 * a permanently blank page — which looks like a broken deployment to whoever is
 * checking whether the app is up.
 */
export const StandaloneNotice = ({ title }: { title: string }) => (
	<div className="m-4 rounded-lg border border-gray-200 bg-gray-50 p-5 text-sm">
		<p className="font-semibold text-gray-900">{title}</p>
		<p className="mt-1.5 text-gray-600">
			This page is part of an Agility CMS app. It only works inside the Agility Manager App, which loads it
			in an iframe and passes an <code className="rounded bg-gray-200 px-1 py-0.5 text-xs">appID</code> on the
			URL.
		</p>
		<a className="mt-3 inline-block font-medium text-gray-900 underline" href="/">
			About this app
		</a>
	</div>
)

/** Renders children once the SDK handshake lands, and explains itself if it never does. */
export const FieldGate = ({
	initializing,
	title,
	children
}: {
	initializing: boolean
	title: string
	children: React.ReactNode
}) => {
	const [gaveUp, setGaveUp] = useState(false)

	useEffect(() => {
		if (!initializing) return
		const timer = setTimeout(() => setGaveUp(true), 1500)
		return () => clearTimeout(timer)
	}, [initializing])

	if (!initializing) return <>{children}</>
	if (gaveUp) return <StandaloneNotice title={title} />

	return (
		<div className="flex h-16 items-center justify-center">
			<Spinner />
		</div>
	)
}

/**
 * A form's approval state, which decides whether it renders for the public.
 *
 * Marketo will happily serve a draft form's ID from the API, and the embed then
 * renders nothing on the live page with no error anywhere. Flagging it where the
 * form is chosen is the only place an editor can act on it. Approved is the
 * filled badge because it is the one that means "this will work".
 */
export const StatusBadge = ({ status }: { status?: string }) => {
	if (!status) return null
	const approved = status.toLowerCase() === "approved"

	return (
		<span
			className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
				approved ? "bg-gray-900 text-white" : "border border-gray-400 bg-white text-gray-700"
			}`}
		>
			{approved ? "Approved" : status}
		</span>
	)
}

/** A block that needs to be read before the field can be used. */
export const Notice = ({ title, children }: { title: string; children: React.ReactNode }) => (
	<div className="rounded-lg border border-gray-300 border-l-4 border-l-gray-900 bg-gray-50 p-3 text-sm">
		<p className="font-semibold text-gray-900">{title}</p>
		<div className="mt-1 text-gray-700">{children}</div>
	</div>
)

/** The "an admin has not finished installing this" state, with what is missing. */
export const ConfigNotice = ({ missing }: { missing: string[] }) => (
	<Notice title="Marketo is not configured yet">
		An administrator needs to fill in {missing.length === 1 ? "this value" : "these values"} under Settings
		&gt; Apps &gt; Marketo Forms: <span className="font-medium text-gray-900">{missing.join(", ")}</span>.
	</Notice>
)
