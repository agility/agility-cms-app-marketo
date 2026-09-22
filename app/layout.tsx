import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
	title: "Marketo Forms for Agility CMS",
	description: "Pick an Adobe Marketo Engage form from inside Agility.",
	robots: { index: false, follow: false }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<body>{children}</body>
		</html>
	)
}
