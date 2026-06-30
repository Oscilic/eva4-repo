import './globals.css';

export const metadata = {
  title: 'Galería de fotos',
  description: 'Frontend simple para el backend de galerías'
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
