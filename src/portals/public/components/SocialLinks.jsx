/** Official CIC social channels with simple brand glyphs (lucide has no brand icons). */
const CHANNELS = [
  { id: 'facebook', label: 'Facebook', href: 'https://facebook.com/cicmyanmar', path: 'M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z' },
  { id: 'telegram', label: 'Telegram', href: 'https://t.me/cicmyanmar', path: 'M20.7 4.3 2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.8 5.4c.2.6.4.8.9.8.4 0 .6-.2.8-.4l2.2-2.1 4.6 3.4c.8.5 1.4.2 1.6-.8l3-14.1c.3-1.2-.5-1.8-1.5-1.3zM8.3 13.8l9.6-6.1c.5-.3.9-.1.5.2l-8 7.3-.3 3.3-1.8-4.7z' },
  { id: 'viber', label: 'Viber', href: 'viber://pa?chatURI=cicmyanmar', path: 'M12 2.5c-5.2 0-8.8 2.6-8.8 7.8 0 3 1.1 5 3 6.2v3.9c0 .5.6.8 1 .4l2.6-2.6c.7.1 1.4.2 2.2.2 5.2 0 8.8-2.6 8.8-8.1S17.2 2.5 12 2.5zm3.9 11.7c-.3.8-1.4 1.4-2.1 1.2-2.8-.8-5.6-3.4-6.6-6.4-.2-.7.4-1.8 1.2-2.1.3-.1.6 0 .8.2l1 1.4c.2.3.2.7-.1 1l-.4.4c.4 1.2 1.6 2.4 2.8 2.8l.4-.4c.3-.3.7-.3 1-.1l1.4 1c.3.4.4.7.6 1z' },
  { id: 'youtube', label: 'YouTube', href: 'https://youtube.com/@cicmyanmar', path: 'M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z' },
];

export default function SocialLinks({ className = '' }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label="CIC on social media">
      {CHANNELS.map((c) => (
        <li key={c.id}>
          <a
            href={c.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`CIC Myanmar on ${c.label} (opens in a new tab)`}
            title={c.label}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:bg-white/20"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true" focusable="false"><path d={c.path} /></svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
