import {createRootRoute, HeadContent, Link, Outlet} from '@tanstack/react-router';
import {LanguageProvider, useLanguage} from './lib/i18n';
import {Toaster} from 'sonner';

function MissingPage() {
  const {lang} = useLanguage();
  return <main className="mx-auto max-w-6xl px-6 py-20">
    <h1 className="mb-4 text-3xl font-bold">{lang === 'kk' ? 'Бет табылмады' : 'Страница не найдена'}</h1>
    <Link to="/" className="underline">{lang === 'kk' ? 'Басты бетке' : 'На главную'}</Link>
  </main>;
}

export const rootRoute = createRootRoute({
  component: () => <><HeadContent /><Outlet /><Toaster /></>,
  notFoundComponent: MissingPage
});

export {LanguageProvider};
