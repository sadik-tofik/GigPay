import './globals.css';

export const metadata = {
  title: 'GigPay — Instant Crypto Payroll for Freelancers',
  description: 'Post a task, lock USDC in escrow, get AI-verified work, pay instantly on Stellar. No middleman. No waiting.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
