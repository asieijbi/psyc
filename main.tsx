import {createRoot} from 'react-dom/client';
import {createRouter, RouterProvider} from '@tanstack/react-router';
import {rootRoute, LanguageProvider} from './root';
import {Route as home} from './routes/home';
import {Route as section} from './routes/section';
import './styles.css';

const basepath = import.meta.env.MODE === "github-pages"
  ? new URL("../", import.meta.url).pathname
  : "/";

const router = createRouter({basepath, routeTree: rootRoute.addChildren([home, section]), scrollRestoration: true});

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

createRoot(document.getElementById('root')!).render(
  <LanguageProvider><RouterProvider router={router} /></LanguageProvider>
);
