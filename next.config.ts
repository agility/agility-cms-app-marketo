import type { NextConfig } from "next"

const nextConfig: NextConfig = {
	/**
	 * A custom field is a row in a content form, and the dev indicator floats
	 * over the bottom-left of every iframe — exactly where the field's own
	 * buttons are. It makes the local host unusable for judging layout.
	 */
	devIndicators: false,

	/**
	 * Agility loads this app as a cross-origin iframe inside the Manager App, so
	 * nothing here may send X-Frame-Options or a frame-ancestors CSP. Next sets
	 * neither by default — the note is here so it stays that way.
	 */
	async headers() {
		return [
			{
				// The manifest is what Agility reads to discover the app's fields.
				source: "/.well-known/agility-app.json",
				headers: [
					{ key: "Cache-Control", value: "public, max-age=300" },
					{ key: "Access-Control-Allow-Origin", value: "*" }
				]
			}
		]
	}
}

export default nextConfig
