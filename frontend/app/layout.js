import "./globals.css";

export const metadata = {
  title: "PMS Backpacker Kawah Ijen",
  description: "Property Management System - Backpacker Kawah Ijen Homestay & Dormitory",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-[Inter] antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
