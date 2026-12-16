import { NAV } from '../content/site'
import { Logo } from './Navbar'

export function Footer() {
  return (
    <footer className="px-gutter pt-10 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-foam/20 pt-8">
        <a href="#top" aria-label="Pellagic, back to the surface">
          <Logo />
        </a>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="link py-2">
              {item.label}
            </a>
          ))}
        </nav>
        <p className="text-sm text-mist">
          © {new Date().getFullYear()} Pellagic. All rights reserved.{' '}
          <a href="https://pellagic.com/privacy-policy/" className="link ml-3 py-2 text-foam">
            Privacy Policy
          </a>
        </p>
      </div>
    </footer>
  )
}
